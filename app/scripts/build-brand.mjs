/* ====================================================================
   build-brand.mjs — writes the logo files in public/ from src/ui/brand.js.

     npm run brand

   The SVG files are written directly from brand.js, and src/ui/brand.test.js
   fails if a committed copy differs from what this script would write: the
   geometry has one source. (brand.js draws the lettering from
   src/ui/brandArtwork.js, which scripts/trace-brand.mjs traces from the
   artwork in brand/.) The raster files (favicon.ico, the home-screen icon
   and sscim-logo.png, kept so links to the old file show the new logo)
   need a browser to draw them. This script uses the same local
   Edge or Chrome the browser smoke test does, so it is run by hand when
   the logo changes, not on every build. The files it writes are committed.
   ==================================================================== */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { brandFiles, brandSvg, appIconSvg, BRAND_COLORS } from '../src/ui/brand.js';

const PUBLIC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');

for (const [name, svg] of Object.entries(brandFiles())) {
  await writeFile(path.join(PUBLIC, name), `${svg}\n`);
  console.log(`  ${name}`);
}

async function launch() {
  if (process.env.CHROME_PATH) return chromium.launch({ executablePath: process.env.CHROME_PATH });
  for (const channel of ['msedge', 'chrome', 'chromium']) {
    try { return await chromium.launch({ channel }); } catch { /* try the next one */ }
  }
  return chromium.launch();
}

const browser = await launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

/* One SVG drawn at an exact pixel size; transparent outside the tile. */
async function png(svg, width, height, background = 'transparent') {
  await page.setViewportSize({ width, height });
  await page.setContent(`<body style="margin:0;background:${background}">`
    + `<img src="data:image/svg+xml,${encodeURIComponent(svg)}" width="${width}" height="${height}" style="display:block"></body>`);
  return page.screenshot({ omitBackground: background === 'transparent', clip: { x: 0, y: 0, width, height } });
}

/* An .ico that wraps PNG images, which every browser since 2007 reads:
   a 6-byte header, a 16-byte entry per image, then the images. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, i) => {
    const at = 6 + 16 * i;
    head.writeUInt8(size >= 256 ? 0 : size, at);
    head.writeUInt8(size >= 256 ? 0 : size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((im) => im.data)]);
}

const icon = appIconSvg();
const sizes = [16, 32, 48];
const images = [];
for (const size of sizes) images.push({ size, data: await png(icon, size, size) });
await writeFile(path.join(PUBLIC, 'favicon.ico'), ico(images));
console.log(`  favicon.ico (${sizes.join(', ')} px)`);

/* The home-screen icon fills its square: the platform rounds the corners
   itself and shows black through anything transparent. It is shown at
   60 px and up, so it draws the full mark, not the favicon's bolder one. */
await writeFile(path.join(PUBLIC, 'apple-touch-icon.png'), await png(appIconSvg({ small: false }), 180, 180));
console.log('  apple-touch-icon.png (180 px)');

/* The old raster logo's name, redrawn: the full logo, with the line under
   the name, in the artwork's colours on white, 960 x 300. */
const { ink, link, accent } = BRAND_COLORS.light;
const lockup = brandSvg({ variant: 'full', ink, link, accent, height: 210, className: null, standalone: true });
await page.setViewportSize({ width: 960, height: 300 });
await page.setContent(`<body style="margin:0;width:960px;height:300px;display:grid;place-items:center;background:#FFFFFF">${lockup}</body>`);
await writeFile(path.join(PUBLIC, 'sscim-logo.png'), await page.screenshot());
console.log('  sscim-logo.png (960 x 300)');

await browser.close();
