/* ====================================================================
   trace-brand.mjs — traces the lettering of the SSCIM logo artwork into
   vector paths.

     node scripts/trace-brand.mjs

   The logo artwork is a raster image, brand/sscim-logo-artwork.png. Its
   mark is plain geometry (six nodes, their links and a chip), so
   src/ui/brand.js redraws it from coordinates measured on the artwork.
   The lettering is not geometry: the name "SSCIM" and the line under it
   are traced here, so they keep the artwork's own letterforms.

   The trace reads the image's alpha channel and follows its 50% contour
   with marching squares, interpolating between pixel centres. It then
   drops points that move the outline by less than a quarter of a pixel
   (Douglas-Peucker). Specks smaller than a few pixels are noise in the
   artwork and are dropped. The output, src/ui/brandArtwork.js, is
   committed, so this script runs by hand only when the artwork changes;
   src/ui/brand.test.js fails if the committed file and a fresh trace
   differ.
   ==================================================================== */
import { readFile, writeFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const APP = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = 'brand/sscim-logo-artwork.png';
const OUT = 'src/ui/brandArtwork.js';

/* Where the mark sits in the artwork, in its pixels: the centre of the six
   node centres, and the scale that maps the side nodes' mean horizontal
   offset (210.45 px) to 42.5 units of the 100-unit mark. src/ui/brand.js
   explains the measurements. */
const CENTRE = { x: 428.95, y: 372.0 };
const SCALE = 42.5 / 210.45;
/* Everything right of this column is lettering. */
const TEXT_FROM_X = 730;
const EPSILON = 0.25; // px
const MIN_AREA = 6; // px², smaller loops are specks

/* ---- a PNG decoder for 8-bit RGBA, non-interlaced ------------------- */

function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let at = 8;
  let width = 0, height = 0;
  const idat = [];
  while (at < buf.length) {
    const len = buf.readUInt32BE(at);
    const type = buf.toString('latin1', at + 4, at + 8);
    const data = buf.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      const [depth, colour, , , interlace] = data.subarray(8, 13);
      if (depth !== 8 || colour !== 6 || interlace !== 0) {
        throw new Error('expected 8-bit RGBA without interlacing');
      }
    }
    if (type === 'IDAT') idat.push(data);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const px = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? px[y * stride + x - 4] : 0;
      const b = y > 0 ? px[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? px[(y - 1) * stride + x - 4] : 0;
      let v = line[x];
      if (filter === 1) v += a;
      else if (filter === 2) v += b;
      else if (filter === 3) v += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      px[y * stride + x] = v & 255;
    }
  }
  return { width, height, px };
}

/* ---- marching squares on the alpha channel -------------------------- */

/* Closed outlines of the region where alpha >= 0.5, in image pixels
   (pixel k spans k..k+1), for the box x0..x1, y0..y1. */
function contours(img, x0, y0, x1, y1) {
  const alpha = (x, y) => (x < x0 || y < y0 || x >= x1 || y >= y1 ? 0 : img.px[(y * img.width + x) * 4 + 3] / 255);
  const points = new Map();
  const segs = [];
  const point = (key, ax, ay, va, bx, by, vb) => {
    if (!points.has(key)) {
      const t = (0.5 - va) / (vb - va);
      points.set(key, [ax + (bx - ax) * t + 0.5, ay + (by - ay) * t + 0.5]);
    }
    return key;
  };
  /* The grid points are pixel centres; cell (i, j) spans i..i+1, j..j+1.
     One pixel of transparent margin closes every outline. */
  for (let j = y0 - 1; j < y1; j++) {
    for (let i = x0 - 1; i < x1; i++) {
      const v = [alpha(i, j), alpha(i + 1, j), alpha(i + 1, j + 1), alpha(i, j + 1)];
      const b = v.map((x) => x >= 0.5);
      if (b.every((x) => x) || b.every((x) => !x)) continue;
      const e = [
        b[0] !== b[1] && point(`h${i},${j}`, i, j, v[0], i + 1, j, v[1]),
        b[1] !== b[2] && point(`v${i + 1},${j}`, i + 1, j, v[1], i + 1, j + 1, v[2]),
        b[3] !== b[2] && point(`h${i},${j + 1}`, i, j + 1, v[3], i + 1, j + 1, v[2]),
        b[0] !== b[3] && point(`v${i},${j}`, i, j, v[0], i, j + 1, v[3]),
      ];
      const crossed = e.filter(Boolean);
      if (crossed.length === 2) segs.push(crossed);
      else {
        /* A saddle: the cell's centre decides which corners join. */
        const centreIn = (v[0] + v[1] + v[2] + v[3]) / 4 >= 0.5;
        if (centreIn === b[0]) segs.push([e[0], e[1]], [e[2], e[3]]);
        else segs.push([e[3], e[0]], [e[1], e[2]]);
      }
    }
  }
  const byPoint = new Map();
  segs.forEach(([a, b], k) => {
    for (const p of [a, b]) {
      if (!byPoint.has(p)) byPoint.set(p, []);
      byPoint.get(p).push(k);
    }
  });
  const used = new Uint8Array(segs.length);
  const loops = [];
  for (let k = 0; k < segs.length; k++) {
    if (used[k]) continue;
    used[k] = 1;
    const loop = [segs[k][0]];
    let cur = segs[k][1];
    while (cur !== loop[0]) {
      loop.push(cur);
      const next = byPoint.get(cur).find((s) => !used[s]);
      if (next === undefined) throw new Error('open contour');
      used[next] = 1;
      cur = segs[next][0] === cur ? segs[next][1] : segs[next][0];
    }
    loops.push(loop.map((key) => points.get(key)));
  }
  return loops;
}

function area(loop) {
  let s = 0;
  for (let i = 0; i < loop.length; i++) {
    const [ax, ay] = loop[i], [bx, by] = loop[(i + 1) % loop.length];
    s += ax * by - bx * ay;
  }
  return s / 2;
}

function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const [ax, ay] = pts[0], [bx, by] = pts[pts.length - 1];
  const len = Math.hypot(bx - ax, by - ay) || 1e-9;
  let far = 0, at = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i];
    const d = Math.abs((bx - ax) * (ay - py) - (ax - px) * (by - ay)) / len;
    if (d > far) { far = d; at = i; }
  }
  if (far <= eps) return [pts[0], pts[pts.length - 1]];
  return [...simplify(pts.slice(0, at + 1), eps).slice(0, -1), ...simplify(pts.slice(at), eps)];
}

/* A closed loop is split at the point farthest from its first point, and
   each half simplified on its own. */
function simplifyLoop(loop, eps) {
  let at = 0, far = 0;
  for (let i = 1; i < loop.length; i++) {
    const d = Math.hypot(loop[i][0] - loop[0][0], loop[i][1] - loop[0][1]);
    if (d > far) { far = d; at = i; }
  }
  const a = simplify(loop.slice(0, at + 1), eps);
  const b = simplify([...loop.slice(at), loop[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

/* ---- the lettering -------------------------------------------------- */

/* Rows of the lettering column that hold any ink, split where a blank
   band separates them: the name, then the line under it. */
function bands(img) {
  const out = [];
  let start = -1;
  for (let y = 0; y <= img.height; y++) {
    let ink = false;
    if (y < img.height) {
      for (let x = TEXT_FROM_X; x < img.width; x++) {
        if (img.px[(y * img.width + x) * 4 + 3] >= 128) { ink = true; break; }
      }
    }
    if (ink && start < 0) start = y;
    if (!ink && start >= 0) { out.push([start, y]); start = -1; }
  }
  return out;
}

const unit = (n) => +n.toFixed(2);
const toUnits = ([x, y]) => [(x - CENTRE.x) * SCALE + 50, (y - CENTRE.y) * SCALE + 50];

function trace(img, [y0, y1]) {
  const loops = contours(img, TEXT_FROM_X, y0, img.width, y1)
    .filter((l) => Math.abs(area(l)) >= MIN_AREA)
    .map((l) => simplifyLoop(l, EPSILON).map(toUnits));
  const xs = loops.flat().map((p) => p[0]);
  const ys = loops.flat().map((p) => p[1]);
  const box = { x: unit(Math.min(...xs)), y: unit(Math.min(...ys)) };
  box.width = unit(Math.max(...xs) - box.x);
  box.height = unit(Math.max(...ys) - box.y);
  /* Paths are relative to the box's top-left corner. */
  const d = loops
    .map((l) => `M${l.map(([x, y]) => `${unit(x - box.x)} ${unit(y - box.y)}`).join(' ')}Z`)
    .join('');
  return { box, d, loops: loops.length, points: loops.reduce((s, l) => s + l.length, 0) };
}

/* The text of src/ui/brandArtwork.js, traced from the artwork. */
export async function traceArtwork({ log = () => {} } = {}) {
  const img = decodePng(await readFile(path.join(APP, SOURCE)));
  const found = bands(img).filter(([a, b]) => b - a >= 8);
  if (found.length !== 2) throw new Error(`expected two lines of lettering, found ${found.length}`);
  const name = trace(img, found[0]);
  const line = trace(img, found[1]);
  for (const [label, t] of [['name', name], ['line', line]]) {
    log(`  ${label}: ${t.loops} outlines, ${t.points} points, box ${JSON.stringify(t.box)}`);
  }
  return `/* Generated by scripts/trace-brand.mjs from ${SOURCE}. Do not edit:
   change the artwork and run \`node scripts/trace-brand.mjs\`.

   The lettering of the SSCIM logo, traced. Units are the mark's: the
   100-unit square that src/ui/brand.js draws the mark in. \`box\` is where
   the lettering sits in the artwork, relative to that square; each path
   is drawn from the box's top-left corner and filled with the even-odd
   rule, which cuts the counters out of letters such as O and A. */

export const ARTWORK = ${JSON.stringify({ file: SOURCE, width: img.width, height: img.height, centre: CENTRE, scale: +SCALE.toFixed(6) })};

/* "SSCIM". */
export const NAME = ${JSON.stringify({ box: name.box, d: name.d })};

/* "SEMICONDUCTOR SUPPLY CHAIN INTELLIGENCE MAP". */
export const TAGLINE = ${JSON.stringify({ box: line.box, d: line.d })};
`;
}

export const ARTWORK_MODULE = OUT;

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const text = await traceArtwork({ log: console.log });
  await writeFile(path.join(APP, OUT), text);
  console.log(`  ${OUT} (${(text.length / 1024).toFixed(1)} KiB)`);
}
