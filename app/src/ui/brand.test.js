/* The logo has one source, src/ui/brand.js, which redraws the artwork in
   brand/ and draws its lettering from the trace in brandArtwork.js. These
   tests fail when a copy of it drifts, when a page loses its icon links,
   or when the geometry stops holding together. */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import {
  brandFiles, brandSvg, appIconSvg, NODES, MARK, MARK_SPEC, ICON_SPEC, LAYOUTS, NAME, TAGLINE, BRAND_COLORS,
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
    expect(read('public/404.html').toString('utf8')).toContain(brandSvg({ height: 32 }));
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
  const node = (spec, nd) => ({ x: 50 + (nd.x - 50) * spec.spread, y: 50 + (nd.y - 50) * spec.spread, r: spec.nodeR });

  it.each([['mark', MARK_SPEC], ['icon', ICON_SPEC]])('keeps every %s node inside the 100-unit square', (_, spec) => {
    for (const nd of NODES.map((n) => node(spec, n))) {
      expect(nd.x - nd.r).toBeGreaterThanOrEqual(-1e-9);
      expect(nd.x + nd.r).toBeLessThanOrEqual(100 + 1e-9);
      expect(nd.y - nd.r).toBeGreaterThanOrEqual(-1e-9);
      expect(nd.y + nd.r).toBeLessThanOrEqual(100 + 1e-9);
    }
  });

  it.each([['mark', MARK_SPEC], ['icon', ICON_SPEC]])('keeps the %s chip, pins included, clear of every node', (_, spec) => {
    const reach = spec.chip.size / 2 + (spec.chip.pins ? spec.chip.pins.length : 0);
    for (const nd of NODES.map((n) => node(spec, n))) {
      /* Distance from the node's centre to the square the pins reach. */
      const dx = Math.max(Math.abs(nd.x - 50) - reach, 0);
      const dy = Math.max(Math.abs(nd.y - 50) - reach, 0);
      expect(Math.hypot(dx, dy) - nd.r).toBeGreaterThan(spec.linkGap + 1);
    }
  });

  it("ends each spoke on the tip of a pin, within the pin's width", () => {
    /* The six spokes are the last six outlines of the link path. Their
       chip ends are the two corners on the tip line. */
    const outlines = MARK.link.split('M').filter(Boolean).slice(-6);
    const { pins, size, pitch } = MARK_SPEC.chip;
    const tip = size / 2 + pins.length;
    outlines.forEach((o, i) => {
      const nd = NODES[i];
      const nums = o.match(/-?\d+(\.\d+)?/g).map(Number);
      const corners = [[nums[2], nums[3]], [nums[4], nums[5]]];
      const vertical = nd.side === 'top' || nd.side === 'bottom';
      const centre = vertical ? 50 : 50 + nd.slot * pitch;
      for (const [x, y] of corners) {
        expect(vertical ? Math.abs(y - 50) : Math.abs(x - 50), nd.id).toBeCloseTo(tip, 3);
        expect(Math.abs((vertical ? x : y) - centre), nd.id).toBeLessThanOrEqual(pins.width / 2 + 0.1);
      }
    });
  });

  it('colours the two lower nodes and the core, with the accent, and nothing else', () => {
    expect(NODES.filter((n) => n.tone === 'accent').map((n) => n.id)).toEqual(['lower-left', 'lower-right']);
    const svg = brandSvg();
    /* Ink is currentColor; the only colours named are the accent's
       fallback and the links' slate. */
    expect(svg.match(/fill="var\(--accent, #7FA3D8\)"/g)).toHaveLength(1);
    const hexes = new Set(svg.match(/#[0-9A-F]{6}/gi));
    expect([...hexes].sort()).toEqual(['#5C6980', '#7FA3D8']);
  });

  it("sets the name on the mark's centre line, and the full logo as in the artwork", () => {
    expect(LAYOUTS.lockup.name.y * 2 + NAME.box.height).toBeCloseTo(100, 2);
    expect(LAYOUTS.full.name).toEqual({ x: NAME.box.x, y: NAME.box.y });
    expect(LAYOUTS.full.tagline).toEqual({ x: TAGLINE.box.x, y: TAGLINE.box.y });
    expect(TAGLINE.box.y + TAGLINE.box.height).toBeLessThan(100);
    expect(NAME.box.x).toBeGreaterThan(100);
  });

  it("uses only the artwork's colours in the favicon and the home-screen icon", () => {
    const { ink, link, accent, tile } = BRAND_COLORS.light;
    for (const svg of [appIconSvg(), appIconSvg({ small: false })]) {
      const hexes = new Set(svg.match(/#[0-9A-F]{6}/gi));
      expect([...hexes].sort()).toEqual([ink, link, accent, tile].sort());
    }
  });
});

describe('the traced lettering', () => {
  /* brandArtwork.js is written by scripts/trace-brand.mjs from the
     artwork; if either changes without the other, this fails. */
  it('matches a fresh trace of the artwork', async () => {
    const { traceArtwork, ARTWORK_MODULE } = await import('../../scripts/trace-brand.mjs');
    /* A Windows checkout may turn the committed file's line ends to CRLF. */
    const committed = read(ARTWORK_MODULE).toString('utf8').replace(/\r\n/g, '\n');
    expect(committed).toBe(await traceArtwork());
  }, 20000);

  it('has every letter: five in the name, 39 letters and nine counters under it', () => {
    const outlines = (d) => d.split('M').filter(Boolean).length;
    expect(outlines(NAME.d)).toBe(5);
    expect(outlines(TAGLINE.d)).toBe(48);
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
    for (const variant of ['mark', 'icon', 'full']) {
      const jsx2 = renderToStaticMarkup(createElement(BrandLogo, { variant }));
      expect(paths(jsx2), variant).toEqual(paths(brandSvg({ variant })));
    }
  });
});
