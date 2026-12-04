/* ====================================================================
   brand.js — the SSCIM mark and wordmark, as geometry.

   WHY IT CHANGED. The old logo was a raster PNG: a chip outline with pins,
   a globe inside it, and five network nodes in teal and orange. Three
   things were wrong with it.
   - Teal and orange are this palette's `green` and `amber` hues, so the
     logo carried the risk-state colours in exactly the place the palette
     rule in theme.js keeps them out of: "the only saturated colours on
     screen are risk".
   - It was a fixed bitmap. Every dark surface had to run it through
     `filter: grayscale(1) brightness(0) invert(1)`, and at favicon size the
     pins, globe and nodes merged into a blot. No page had a favicon at all.
   - Its canvas was about two-thirds white space, so every placement sized
     it by guesswork (84px wide to get a 23px-tall glyph).

   WHAT IT IS NOW. One construction, drawn with one stroke weight:
   - The mark is a wafer: a ring with the orientation notch at the bottom,
     which is what a silicon wafer looks like and nothing else does.
   - Across the wafer runs a routed trace in 45-degree steps, the way a
     package or board routes a signal. It bends into an S, for supply.
   - The trace runs between two nodes: a supplier where it starts and the
     company it reaches. Only the second is coloured, in the interface
     accent: the logo shows a chain traced to the point where a shock
     lands. (A third node at the S's midpoint was tried and dropped: at
     any size it read as a bulge in the trace, not as a node.)
   - The wordmark is built from the same strokes and the same chamfered
     corners, so mark and name read as one object at any size.

   Everything except the end node is `currentColor`, so the logo takes the
   text colour of wherever it sits, in either theme, with no filter. The
   path data below is the single source: the React component
   (BrandLogo.jsx), the static documentation generator and the files in
   public/ (written by scripts/build-brand.mjs) all draw from it, and a
   test fails if a public file drifts from what this module would write.
   ==================================================================== */

/* The one stroke weight, in mark units (the mark is a 32-unit square). */
export const STROKE = 2.4;

/* The accent the end node takes on each surface. The values are theme.js's
   accent (dark surfaces) and the light theme's accent in ui/css.js. */
export const BRAND_COLORS = {
  dark: { ink: '#E8EAEC', accent: '#7FA3D8', tile: '#15181B' },
  light: { ink: '#1C1F23', accent: '#2C5B96', tile: '#FFFFFF' },
};

/* ---- the mark, in a 32 x 32 box ---------------------------------- */

/* The wafer: a ring of radius 13 about (16,16), opened at the bottom for
   the notch, a V 3.2 units wide and about 2.1 deep. The notch's end points are
   where x = 16 +/- 1.6 meets the circle: y = 16 + sqrt(13^2 - 1.6^2). */
const R = 13;
const NOTCH_HALF = 1.6;
const NOTCH_Y = +(16 + Math.sqrt(R * R - NOTCH_HALF * NOTCH_HALF)).toFixed(2);
export const WAFER_PATH = `M${16 - NOTCH_HALF} ${NOTCH_Y}A${R} ${R} 0 1 1 ${16 + NOTCH_HALF} ${NOTCH_Y}L16 26.8Z`;

/* The trace: an S with chamfered corners, 9 units wide and 13 tall,
   centred half a unit above the ring's centre so it sits optically
   centred over the notch. Each node clears the ring's inner edge (radius
   13 - 1.2 = 11.8) by more than a unit; a test checks that. */
export const NODES = [
  { x: 20.5, y: 9, r: 2.2, role: 'supplier' },
  { x: 11.5, y: 22, r: 2.8, role: 'reached' },
];
export const TRACE_PATH = 'M20.5 9H14L11.5 11.5V13L14 15.5H18L20.5 18V19.5L18 22H11.5';

/* ---- the wordmark, cap height 16 ---------------------------------- */

/* Each letter is drawn with its left edge at x = 0 and its stroke centred
   1.2 units (half the stroke) inside its outline, so terminals sit flush
   with the cap height and the baseline. Widths are the outline widths. */
const S = 'M11 1.2H3.4L1.2 3.4V5.8L3.4 8H7.6L9.8 10.2V12.6L7.6 14.8H0';
const LETTERS = {
  S: { d: S, width: 11 },
  C: { d: 'M11 1.2H3.4L1.2 3.4V12.6L3.4 14.8H11', width: 11 },
  I: { d: 'M1.2 0V16', width: 2.4 },
  M: { d: 'M1.2 0V16M12.4 0V16M1.2 1.2L6.8 6.8L12.4 1.2', width: 13.6 },
};
/* Spacing set by eye for each pair, not one tracking value: the open side
   of the C needs less space after it, and two straight stems (I then M)
   need more between them than two S curves do. */
const WORD = [['S', 0], ['S', 3.2], ['C', 3.2], ['I', 2.6], ['M', 3.6]];

export const WORDMARK = (() => {
  let x = 0;
  const letters = WORD.map(([ch, gap], i) => {
    if (i > 0) x += gap;
    const at = { ch, x: +x.toFixed(2), d: LETTERS[ch].d };
    x += LETTERS[ch].width;
    return at;
  });
  return { letters, width: +x.toFixed(2), height: 16 };
})();

/* ---- the lockup ---------------------------------------------------- */

/* Mark, a gap of 9, then the wordmark centred on the mark's height. */
export const LOCKUP = {
  gap: 9,
  wordX: 32 + 9,
  wordY: (32 - WORDMARK.height) / 2,
  width: +(32 + 9 + WORDMARK.width).toFixed(2),
  height: 32,
};

/* ---- markup --------------------------------------------------------- */

const fmt = (n) => +n.toFixed(3);

/* The mark's elements, for an SVG already set up with stroke attributes. */
function markBody({ accent, ink = 'currentColor', stroke = STROKE }) {
  const nodes = NODES.map((n) =>
    `<circle cx="${n.x}" cy="${n.y}" r="${n.r}" fill="${n.role === 'reached' ? accent : ink}" stroke="none"/>`).join('');
  return `<path d="${WAFER_PATH}" stroke-width="${stroke}"/><path d="${TRACE_PATH}" stroke-width="${stroke}"/>${nodes}`;
}

function wordBody(dx, dy) {
  return WORDMARK.letters
    .map((l) => `<path transform="translate(${fmt(dx + l.x)} ${fmt(dy)})" d="${l.d}"/>`)
    .join('');
}

/* An SVG string. `variant` is 'lockup' (mark and name) or 'mark'.
   `title` makes it a labelled image; without one it is decoration, for
   use inside a link or control that carries its own accessible name. */
export function brandSvg({
  variant = 'lockup', height = 32, ink = 'currentColor', accent = 'var(--accent, #7FA3D8)',
  title = null, className = 'brand-logo', standalone = false,
} = {}) {
  const w = variant === 'mark' ? 32 : LOCKUP.width;
  const width = fmt((height * w) / 32);
  const a11y = title ? `role="img" aria-label="${title}"` : 'aria-hidden="true" focusable="false"';
  const ns = standalone ? ' xmlns="http://www.w3.org/2000/svg"' : '';
  const cls = className ? ` class="${className}"` : '';
  const body = markBody({ accent, ink }) + (variant === 'mark' ? '' : wordBody(LOCKUP.wordX, LOCKUP.wordY));
  return `<svg${ns}${cls} viewBox="0 0 ${w} 32" width="${width}" height="${height}" ${a11y}`
    + ` fill="none" stroke="${ink}" stroke-width="${STROKE}" stroke-linejoin="miter" stroke-linecap="butt">`
    + `${title ? `<title>${title}</title>` : ''}${body}</svg>`;
}

/* The favicon and app icon: the mark on a rounded graphite tile, so it
   holds up on a light tab strip and a dark one alike. `inset` is the
   share of the tile the mark's 32-unit box occupies; the app icon uses
   a smaller one because the platform rounds and crops its corners. */
export function appIconSvg({ inset = 0.86, radius = 7.5, stroke = 2.8 } = {}) {
  const { ink, accent, tile } = BRAND_COLORS.dark;
  const s = fmt(inset);
  const t = fmt(16 - 16 * inset);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">`
    + `<rect width="32" height="32" rx="${radius}" fill="${tile}"/>`
    + `<g transform="translate(${t} ${t}) scale(${s})" fill="none" stroke="${ink}" stroke-linejoin="miter" stroke-linecap="butt">`
    + `${markBody({ accent, ink, stroke })}</g></svg>`;
}

/* The files scripts/build-brand.mjs writes into public/, keyed by name.
   Standalone files cannot inherit a text colour, so each names its ink. */
export function brandFiles() {
  const { dark, light } = BRAND_COLORS;
  return {
    'favicon.svg': appIconSvg(),
    'sscim-mark.svg': brandSvg({ variant: 'mark', ink: light.ink, accent: light.accent, title: 'SSCIM', className: null, standalone: true }),
    'sscim-logo.svg': brandSvg({ ink: light.ink, accent: light.accent, title: 'SSCIM', className: null, standalone: true, height: 64 }),
    'sscim-logo-dark.svg': brandSvg({ ink: dark.ink, accent: dark.accent, title: 'SSCIM', className: null, standalone: true, height: 64 }),
  };
}
