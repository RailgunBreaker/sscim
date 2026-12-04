/* The logo has one source, src/ui/brand.js. These tests fail when a copy
   of it drifts, when a page loses its icon links, or when the geometry
   stops holding together. */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import {
  brandFiles, brandSvg, appIconSvg, STROKE, NODES, TRACE_PATH, WORDMARK, LOCKUP, BRAND_COLORS,
} from './brand.js';
import BrandLogo from './BrandLogo.jsx';

const APP = resolve(import.meta.dirname, '../..');
const read = (rel) => readFileSync(join(APP, rel));

describe('the committed logo files', () => {
  /* public/ is written by `npm run brand`. If brand.js changes and the
     script is not run, the favicon and the README show the old logo. */
  it('match what brand.js would write today', () => {
    for (const [name, svg] of Object.entries(brandFiles())) {
      expect(read(`public/${name}`).toString('utf8').trim(), name).toBe(svg);
    }
  });

  it('include the raster icons at the sizes the pages ask for', () => {
    const png = (rel) => {
      const b = read(rel);
      expect(b.subarray(1, 4).toString('latin1'), rel).toBe('PNG');
      return [b.readUInt32BE(16), b.readUInt32BE(20)];
    };
    expect(png('public/apple-touch-icon.png')).toEqual([180, 180]);
    expect(png('public/sscim-logo.png')).toEqual([960, 300]);

    const ico = read('public/favicon.ico');
    expect(ico.readUInt16LE(2)).toBe(1);
    const count = ico.readUInt16LE(4);
    const sizes = Array.from({ length: count }, (_, i) => ico.readUInt8(6 + 16 * i));
    expect(sizes).toEqual([16, 32, 48]);
  });

  /* The 404 page is a static file served before any bundle loads, so it
     carries the logo inline rather than importing it. */
  it('is inlined verbatim on the 404 page', () => {
    expect(read('public/404.html').toString('utf8')).toContain(brandSvg({ height: 26 }));
  });
});

describe('every page carries the icon links', () => {
  const pages = [
    ...readdirSync(APP).filter((f) => f.endsWith('.html')),
    'public/404.html',
  ];

  it('covers all six entry pages and the 404', () => {
    expect(pages.length).toBe(7);
  });

  it.each(pages)('%s links the favicon, its fallback and the home-screen icon', (page) => {
    const html = read(page).toString('utf8');
    expect(html).toContain('<link rel="icon" href="/favicon.svg" type="image/svg+xml" />');
    expect(html).toContain('<link rel="icon" href="/favicon.ico" sizes="32x32" />');
    expect(html).toContain('<link rel="apple-touch-icon" href="/apple-touch-icon.png" />');
  });

  it('is emitted by the documentation generator with a relative prefix', () => {
    const gen = read('scripts/build-doc-pages.mjs').toString('utf8');
    expect(gen).toMatch(/faviconLinks\(root\)/);
    expect(gen).toContain('brandSvg(');
  });

  /* The raster logo needed a CSS filter on every dark surface; nothing in
     the interface should go back to it. */
  it('draws the interface logo as vector, never from the PNG', () => {
    const files = [
      'src/components/Header.jsx', 'src/components/SiteHeader.jsx', 'src/components/SiteMap.jsx',
      'scripts/build-doc-pages.mjs', 'src/ui/css.js',
    ];
    for (const f of files) {
      const src = read(f).toString('utf8');
      expect(src, f).not.toContain('sscim-logo.png');
      expect(src, f).not.toMatch(/invert\(1\)/);
    }
  });
});

describe('the geometry', () => {
  /* The ring's inner edge is at radius 13 minus half the stroke. */
  const inner = 13 - STROKE / 2;

  it('keeps every node inside the wafer with clear space', () => {
    for (const n of NODES) {
      const reach = Math.hypot(n.x - 16, n.y - 16) + n.r;
      expect(inner - reach, n.role).toBeGreaterThan(1);
    }
  });

  it('keeps the trace inside the wafer', () => {
    /* Every absolute coordinate in the trace lies within the 32-unit box's
       inner square (x and y between 9 and 23), which sits inside the ring. */
    const nums = TRACE_PATH.match(/-?\d+(\.\d+)?/g).map(Number);
    for (const v of nums) expect(v > 9 - 1e-9 && v < 23 + 1e-9, String(v)).toBe(true);
    expect(Math.hypot(23 - 16, 23 - 16) + STROKE / 2).toBeLessThan(inner);
  });

  it('colours one node only, with the accent', () => {
    expect(NODES.filter((n) => n.role === 'reached')).toHaveLength(1);
    const svg = brandSvg();
    /* One accent, and no other colour: everything else is currentColor.
       The accent's own fallback is the only hex value allowed. */
    expect(svg.match(/var\(--accent, #7FA3D8\)/g)).toHaveLength(1);
    expect(svg.replace('var(--accent, #7FA3D8)', '')).not.toMatch(/#[0-9a-f]{3,6}\b/i);
  });

  it('sets the wordmark on the mark\'s centre line', () => {
    expect(WORDMARK.letters.map((l) => l.ch).join('')).toBe('SSCIM');
    expect(LOCKUP.wordY * 2 + WORDMARK.height).toBe(32);
    expect(LOCKUP.width).toBeCloseTo(LOCKUP.wordX + WORDMARK.width, 6);
  });

  it('uses only the palette\'s ink, accent and surface values in the favicon', () => {
    const { ink, accent, tile } = BRAND_COLORS.dark;
    const hexes = new Set(appIconSvg().match(/#[0-9A-F]{6}/gi));
    expect([...hexes].sort()).toEqual([ink, accent, tile].sort());
  });
});

describe('<BrandLogo>', () => {
  it('is decoration inside a named link, and an image on its own', () => {
    const hidden = renderToStaticMarkup(createElement(BrandLogo));
    expect(hidden).toContain('aria-hidden="true"');
    expect(hidden).not.toContain('role="img"');

    const named = renderToStaticMarkup(createElement(BrandLogo, { title: 'SSCIM' }));
    expect(named).toContain('role="img"');
    expect(named).toContain('aria-label="SSCIM"');
    expect(named).toContain('<title>SSCIM</title>');
  });

  it('draws the same paths as the string renderer', () => {
    const jsx = renderToStaticMarkup(createElement(BrandLogo));
    const paths = (s) => [...s.matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
    expect(paths(jsx)).toEqual(paths(brandSvg()));
    const mark = renderToStaticMarkup(createElement(BrandLogo, { variant: 'mark' }));
    expect(paths(mark)).toEqual(paths(brandSvg({ variant: 'mark' })));
  });
});
