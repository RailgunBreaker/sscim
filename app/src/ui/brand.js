/* ====================================================================
   brand.js — the SSCIM logo, as geometry.

   THE ARTWORK. The logo is brand/sscim-logo-artwork.png (2172 x 724 px):
   a chip at the centre of a ring of six company nodes. Every node links
   to its two neighbours on the ring and to one pin of the chip. Two nodes
   and the chip's core are blue. To its right is the name "SSCIM" with
   "SEMICONDUCTOR SUPPLY CHAIN INTELLIGENCE MAP" set under it.

   WHY IT IS REDRAWN. A bitmap cannot take the text colour of the page it
   sits on, so a dark surface would need a second image or a CSS filter.
   It also blurs when scaled. So the mark is redrawn here from coordinates
   measured on the artwork, and the lettering is traced from it by
   scripts/trace-brand.mjs into brandArtwork.js. The measurements:
   - Node centres, from the artwork's six filled circles: the side nodes
     sit 209-212 px either side of the centre line and 98 px above or
     below the centre; the top and bottom nodes 207-209 px above and below
     it. The radius is 37.5 px. One unit here is 210.45 / 42.5 px, so the
     mark fills a 100-unit square: side nodes at x = 7.5 and 92.5, y = 30
     and 70; top and bottom at y = 8 and 92; radius 7.5.
   - Links are 18 px wide in the artwork: 3.6 units.
   - The chip body is 176 px square with 25 px corners (36 units, 5); the
     window in it 107 px (22 units, 3); the core 74 px (15 units, 1.8).
     Each side has three pins, 20 px wide, 29 px long and 44 px apart (4,
     6 and 9 units). The chip sits 1 unit low and right of the ring's
     centre in the artwork; it is centred here.
   - The artwork is not consistent about where links meet nodes: some
     touch, some stop short by up to 13 px. Here every link stops 1.2
     units short of the node it reaches, with an end that follows the
     node's curve. Links to the chip end flush with the tip of a pin.

   Colours, sampled from the artwork's flat interiors: ink #1A2023, links
   #5C6980, blue #345883. In the interface the ink is `currentColor`, so
   the logo takes the text colour of wherever it sits, and the blue is
   the interface accent, so it follows the theme. The links keep the
   artwork's slate, which reads on light and dark surfaces alike.

   The path data below is the single source: the React component
   (BrandLogo.jsx), the static documentation generator and the files in
   public/ (written by scripts/build-brand.mjs) all draw from it, and a
   test fails if a public file drifts from what this module would write.
   ==================================================================== */
import { NAME, TAGLINE } from './brandArtwork.js';

export { NAME, TAGLINE };

/* The colours each surface uses. `light` is the artwork's own; `dark`
   swaps the ink for theme.js's text colour and the blue for its accent. */
export const BRAND_COLORS = {
  light: { ink: '#1A2023', link: '#5C6980', accent: '#345883', tile: '#FFFFFF' },
  dark: { ink: '#E8EAEC', link: '#5C6980', accent: '#7FA3D8', tile: '#15181B' },
};

/* ---- the mark, in a 100 x 100 box ---------------------------------- */

/* The artwork's proportions, as measured above. */
export const MARK_SPEC = {
  nodeR: 7.5,
  linkWidth: 3.6,
  linkGap: 1.2,
  spread: 1,
  chip: {
    size: 36, radius: 5,
    window: 22, windowRadius: 3,
    core: 15, coreRadius: 1.8,
    pins: { width: 4, length: 6 }, pitch: 9,
  },
};

/* The favicon's. At 16 px a unit of the mark is a sixth of a pixel, so the
   pins, the window and the gaps would blur into grey. The icon keeps the
   six nodes, the ring, the spokes and the blue core, and drops the rest:
   bigger nodes pulled slightly in, links twice as thick, a solid chip. */
export const ICON_SPEC = {
  nodeR: 10,
  linkWidth: 7,
  linkGap: 0,
  spread: 0.94,
  chip: {
    size: 40, radius: 6,
    window: 0, windowRadius: 0,
    core: 18, coreRadius: 2.5,
    pins: null, pitch: 10,
  },
};

const C = 50;

/* The six nodes at the artwork's spread. `side` and `slot` name the pin a
   node links to: the middle pin for the top and bottom nodes, the outer
   pin on the near side for the others. */
export const NODES = [
  { id: 'top', x: 50, y: 8, tone: 'ink', side: 'top', slot: 0 },
  { id: 'upper-left', x: 7.5, y: 30, tone: 'ink', side: 'left', slot: -1 },
  { id: 'upper-right', x: 92.5, y: 30, tone: 'ink', side: 'right', slot: -1 },
  { id: 'lower-left', x: 7.5, y: 70, tone: 'accent', side: 'left', slot: 1 },
  { id: 'lower-right', x: 92.5, y: 70, tone: 'accent', side: 'right', slot: 1 },
  { id: 'bottom', x: 50, y: 92, tone: 'ink', side: 'bottom', slot: 0 },
];

/* The ring: each node to its neighbours. */
export const RING = [
  ['top', 'upper-left'], ['top', 'upper-right'],
  ['upper-left', 'lower-left'], ['upper-right', 'lower-right'],
  ['lower-left', 'bottom'], ['lower-right', 'bottom'],
];

const f = (n) => +n.toFixed(3);
const pt = (p) => `${f(p.x)} ${f(p.y)}`;

function circle(x, y, r) {
  return `M${f(x - r)} ${f(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}

const rect = (x, y, w, h) => `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}Z`;

/* A rounded rectangle, clockwise; `ccw` reverses it, to cut a hole. */
function roundRect(x, y, w, h, r, ccw = false) {
  if (!ccw) {
    return `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${r} ${r} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h - r)}`
      + `A${r} ${r} 0 0 1 ${f(x + w - r)} ${f(y + h)}H${f(x + r)}A${r} ${r} 0 0 1 ${f(x)} ${f(y + h - r)}`
      + `V${f(y + r)}A${r} ${r} 0 0 1 ${f(x + r)} ${f(y)}Z`;
  }
  return `M${f(x + r)} ${f(y)}A${r} ${r} 0 0 0 ${f(x)} ${f(y + r)}V${f(y + h - r)}`
    + `A${r} ${r} 0 0 0 ${f(x + r)} ${f(y + h)}H${f(x + w - r)}A${r} ${r} 0 0 0 ${f(x + w)} ${f(y + h - r)}`
    + `V${f(y + r)}A${r} ${r} 0 0 0 ${f(x + w - r)} ${f(y)}Z`;
}

/* One link as a filled outline, from node `a` to `b`. Where `b` is a node,
   the link stops `gap` short of each node's edge, with an end that follows
   the node's curve. Where `b` is a line on the chip (`b.axis` is the
   coordinate it fixes), the link is cut flush along it. */
function link(a, b, { width, gap, nodeR }) {
  const to = b.axis ? b.toward : b;
  const len = Math.hypot(to.x - a.x, to.y - a.y);
  const u = { x: (to.x - a.x) / len, y: (to.y - a.y) / len };
  const n = { x: -u.y, y: u.x };
  const h = width / 2;
  const R = nodeR + gap;
  const t = Math.sqrt(R * R - h * h);
  const edge = (s) => ({ x: n.x * h * s, y: n.y * h * s });
  const atNode = (c, s, dir) => ({ x: c.x + edge(s).x + u.x * t * dir, y: c.y + edge(s).y + u.y * t * dir });
  const atLine = (s) => {
    const o = edge(s);
    const k = b.axis;
    const along = (b.at - a[k] - o[k]) / u[k];
    return { x: a.x + o.x + u.x * along, y: a.y + o.y + u.y * along };
  };
  const arc = (c, p, q) => {
    const cross = (p.x - c.x) * (q.y - c.y) - (p.y - c.y) * (q.x - c.x);
    return `A${f(R)} ${f(R)} 0 0 ${cross > 0 ? 1 : 0} ${pt(q)}`;
  };
  const p1 = atNode(a, 1, 1);
  const p4 = atNode(a, -1, 1);
  const p2 = b.axis ? atLine(1) : atNode(b, 1, -1);
  const p3 = b.axis ? atLine(-1) : atNode(b, -1, -1);
  return `M${pt(p1)}L${pt(p2)}${b.axis ? `L${pt(p3)}` : arc(b, p2, p3)}L${pt(p4)}${arc(a, p4, p1)}Z`;
}

/* The mark's three filled paths, one per colour role, for a spec:
   `link` (the ring and the spokes), `ink` (the chip and the ink nodes) and
   `accent` (the blue nodes and the chip's core). */
export function markPaths(spec = MARK_SPEC) {
  const { chip } = spec;
  const body = chip.size / 2;
  const reach = body + (chip.pins ? chip.pins.length : 0);
  const nodes = NODES.map((nd) => ({ ...nd, x: C + (nd.x - C) * spec.spread, y: C + (nd.y - C) * spec.spread }));
  const byId = Object.fromEntries(nodes.map((nd) => [nd.id, nd]));
  const opts = { width: spec.linkWidth, gap: spec.linkGap, nodeR: spec.nodeR };

  /* A spoke runs from its node to the tip of its pin, or, on a chip with
     no pins, half a unit into the body, which is drawn over it. */
  const spoke = (nd) => {
    const stop = chip.pins ? reach : body - 0.5;
    const o = nd.slot * chip.pitch;
    if (nd.side === 'top') return { axis: 'y', at: C - stop, toward: { x: C, y: C - stop } };
    if (nd.side === 'bottom') return { axis: 'y', at: C + stop, toward: { x: C, y: C + stop } };
    const x = nd.side === 'left' ? C - stop : C + stop;
    return { axis: 'x', at: x, toward: { x, y: C + o } };
  };

  const linkPath = [
    ...RING.map(([a, b]) => link(byId[a], byId[b], opts)),
    ...nodes.map((nd) => link(nd, spoke(nd), opts)),
  ].join('');

  /* The pins reach 1 unit into the body so they join it without a seam.
     The path is filled with the nonzero rule, which keeps that overlap
     solid while the window, drawn the other way round, stays open. */
  const pins = !chip.pins ? [] : [-chip.pitch, 0, chip.pitch].flatMap((o) => {
    const w = chip.pins.width, l = chip.pins.length + 1;
    return [
      rect(C + o - w / 2, C - reach, w, l),
      rect(C + o - w / 2, C + body - 1, w, l),
      rect(C - reach, C + o - w / 2, l, w),
      rect(C + body - 1, C + o - w / 2, l, w),
    ];
  });
  const inkPath = [
    roundRect(C - body, C - body, chip.size, chip.size, chip.radius),
    ...(chip.window ? [roundRect(C - chip.window / 2, C - chip.window / 2, chip.window, chip.window, chip.windowRadius, true)] : []),
    ...pins,
    ...nodes.filter((nd) => nd.tone === 'ink').map((nd) => circle(nd.x, nd.y, spec.nodeR)),
  ].join('');

  const accentPath = [
    roundRect(C - chip.core / 2, C - chip.core / 2, chip.core, chip.core, chip.coreRadius),
    ...nodes.filter((nd) => nd.tone === 'accent').map((nd) => circle(nd.x, nd.y, spec.nodeR)),
  ].join('');

  return { link: linkPath, ink: inkPath, accent: accentPath };
}

export const MARK = markPaths(MARK_SPEC);
export const ICON_MARK = markPaths(ICON_SPEC);

/* ---- the lockups ---------------------------------------------------- */

/* `lockup`: the mark and the name, centred on the mark's middle. This is
   the one the interface uses; at header size the line under the name
   would be under 2 px tall.
   `full`: mark, name and the line under it, placed as in the artwork.
   `mark`: the mark alone.
   `icon`: the favicon's bolder mark alone, for anything under 24 px. */
export const LAYOUTS = {
  mark: { width: 100, height: 100, name: null, tagline: null },
  icon: { width: 100, height: 100, name: null, tagline: null },
  lockup: {
    width: f(NAME.box.x + NAME.box.width),
    height: 100,
    name: { x: NAME.box.x, y: f(50 - NAME.box.height / 2) },
    tagline: null,
  },
  full: {
    width: f(Math.max(NAME.box.x + NAME.box.width, TAGLINE.box.x + TAGLINE.box.width)),
    height: 100,
    name: { x: NAME.box.x, y: NAME.box.y },
    tagline: { x: TAGLINE.box.x, y: TAGLINE.box.y },
  },
};

/* The shapes of one variant, in drawing order, with the colour role each
   takes. Both renderers (brandSvg below and BrandLogo.jsx) draw these. */
export function brandShapes(variant = 'lockup') {
  const layout = LAYOUTS[variant];
  if (!layout) throw new Error(`unknown logo variant: ${variant}`);
  const mark = variant === 'icon' ? ICON_MARK : MARK;
  const shapes = [
    { role: 'link', d: mark.link },
    { role: 'ink', d: mark.ink },
    { role: 'accent', d: mark.accent },
  ];
  if (layout.name) shapes.push({ role: 'ink', d: NAME.d, at: layout.name, evenOdd: true });
  if (layout.tagline) shapes.push({ role: 'ink', d: TAGLINE.d, at: layout.tagline, evenOdd: true });
  return shapes;
}

/* The defaults the interface uses: ink from the surrounding text, the
   blue from the theme's accent. */
export const DEFAULT_TONES = {
  ink: 'currentColor',
  link: BRAND_COLORS.light.link,
  accent: 'var(--accent, #7FA3D8)',
};

/* ---- markup --------------------------------------------------------- */

function shapesMarkup(variant, tones) {
  return brandShapes(variant).map((s) => {
    const move = s.at ? ` transform="translate(${s.at.x} ${s.at.y})"` : '';
    const rule = s.evenOdd ? ' fill-rule="evenodd"' : '';
    return `<path${move}${rule} fill="${tones[s.role]}" d="${s.d}"/>`;
  }).join('');
}

/* An SVG string. `variant` is 'lockup', 'full', 'mark' or 'icon'. `title` makes it
   a labelled image; without one it is decoration, for use inside a link or
   control that carries its own accessible name. */
export function brandSvg({
  variant = 'lockup', height = 32, ink = DEFAULT_TONES.ink, link: linkTone = DEFAULT_TONES.link,
  accent = DEFAULT_TONES.accent, title = null, className = 'brand-logo', standalone = false,
} = {}) {
  const { width: w, height: h } = LAYOUTS[variant];
  const width = f((height * w) / h);
  const a11y = title ? `role="img" aria-label="${title}"` : 'aria-hidden="true" focusable="false"';
  const ns = standalone ? ' xmlns="http://www.w3.org/2000/svg"' : '';
  const cls = className ? ` class="${className}"` : '';
  return `<svg${ns}${cls} viewBox="0 0 ${w} ${h}" width="${width}" height="${height}" ${a11y}>`
    + `${title ? `<title>${title}</title>` : ''}${shapesMarkup(variant, { ink, link: linkTone, accent })}</svg>`;
}

/* The favicon and app icon: the mark on a white rounded tile, in the
   artwork's own colours, so it reads on a light tab strip and a dark one
   alike. `inset` is the share of the tile the mark's square occupies.
   The favicon (`small`) draws the bolder ICON_SPEC mark; the home-screen
   icon, shown at 60 px and up, draws the full one, with a smaller inset
   and square corners because the platform rounds and crops them itself. */
export function appIconSvg({ small = true, inset = small ? 0.92 : 0.8, radius = small ? 20 : 0 } = {}) {
  const { ink, link: linkTone, accent, tile } = BRAND_COLORS.light;
  const t = f(50 - 50 * inset);
  const tileShape = radius ? `<rect width="100" height="100" rx="${radius}" fill="${tile}"/>` : `<rect width="100" height="100" fill="${tile}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${tileShape}`
    + `<g transform="translate(${t} ${t}) scale(${f(inset)})">`
    + `${shapesMarkup(small ? 'icon' : 'mark', { ink, link: linkTone, accent })}</g></svg>`;
}

/* The files scripts/build-brand.mjs writes into public/, keyed by name.
   Standalone files cannot inherit a text colour, so each names its ink. */
export function brandFiles() {
  const { dark, light } = BRAND_COLORS;
  const file = { title: 'SSCIM', className: null, standalone: true };
  return {
    'favicon.svg': appIconSvg(),
    'sscim-mark.svg': brandSvg({ ...file, variant: 'mark', ...light, height: 100 }),
    'sscim-logo.svg': brandSvg({ ...file, variant: 'full', ...light, height: 120 }),
    'sscim-logo-dark.svg': brandSvg({ ...file, variant: 'full', ...dark, height: 120 }),
  };
}
