/* ====================================================================
   icons.js — the one icon set the site draws from.

   Simple 24×24 stroke glyphs, drawn for this project. They exist so that a
   control can be recognised before its label is read — a map is a map, a
   search is a magnifier — which is most of what makes an interface feel
   easy rather than merely correct.

   ONE SOURCE, TWO RENDERERS. The React pages use <Icon> (ui/Icon.jsx); the
   static documentation generator, which emits plain HTML from Node, calls
   iconSvg() below. Both read the same path data, so a glyph cannot drift
   between the application and the documents.

   Icons never carry meaning alone. Every one sits beside a word or inside a
   control that has an accessible name, and every one is aria-hidden.
   ==================================================================== */

export const ICON_PATHS = {
  map: 'M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4Z M9 4v13.5 M15 6.5V20',
  network: 'M6 7a2 2 0 1 0 0-.01 M18 7a2 2 0 1 0 0-.01 M12 18a2 2 0 1 0 0-.01 M7.6 8.4l3.2 7.8 M16.4 8.4l-3.2 7.8 M8 7h8',
  search: 'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14Z M20 20l-4-4',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5Z M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5 M8 7h8 M8 11h6',
  compass: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M15.5 8.5l-2 5-5 2 2-5 5-2Z',
  spark: 'M12 3v4 M12 17v4 M3 12h4 M17 12h4 M6 6l2.5 2.5 M15.5 15.5 18 18 M6 18l2.5-2.5 M15.5 8.5 18 6',
  arrowRight: 'M5 12h14 M13 6l6 6-6 6',
  arrowLeft: 'M19 12H5 M11 6l-6 6 6 6',
  arrowUp: 'M12 19V5 M6 11l6-6 6 6',
  external: 'M14 4h6v6 M20 4l-9 9 M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5',
  chevronRight: 'M9 6l6 6-6 6',
  chevronDown: 'M6 9l6 6 6-6',
  x: 'M6 6l12 12 M18 6 6 18',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  sun: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8Z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M12 11v5 M12 7.5v.5',
  help: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6 M12 17v.5',
  file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z M14 3v5h5 M9 13h6 M9 17h4',
  layers: 'M12 3 3 8l9 5 9-5-9-5Z M3 13l9 5 9-5 M3 17.5l9 5 9-5',
  globe: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M3 12h18 M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z',
  factory: 'M3 21V10l5 3V10l5 3V6l8 4v11Z M7 17h2 M12 17h2 M17 17h1',
  activity: 'M3 12h4l3-7 4 14 3-7h4',
  clock: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M12 7v5l3 2',
  alert: 'M12 4 2.5 20h19L12 4Z M12 10v4.5 M12 17.5v.5',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  checkCircle: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M8 12.5l2.8 2.8L16.5 9.5',
  shield: 'M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z M9 12l2 2 4-4',
  target: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18Z M12 7.5a4.5 4.5 0 1 0 0 9a4.5 4.5 0 1 0 0-9Z M12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2Z',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  pin: 'M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21Z M12 7.5a2.3 2.3 0 1 0 0 4.6a2.3 2.3 0 1 0 0-4.6Z',
  maximize: 'M4 9V4h5 M20 9V4h-5 M4 15v5h5 M20 15v5h-5',
  minimize: 'M9 4v5H4 M15 4v5h5 M9 20v-5H4 M15 20v-5h5',
  sliders: 'M4 6h10 M18 6h2 M4 12h4 M12 12h8 M4 18h12 M20 18h0 M16 4v4 M10 10v4 M18 16v4',
  undo: 'M4 9h11a5 5 0 0 1 0 10h-3 M8 5 4 9l4 4',
  calendar: 'M5 5h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z M4 10h16 M8 3v4 M16 3v4',
  database: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3Z M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6 M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
  sigma: 'M18 5H6l6 7-6 7h12',
  flow: 'M3 6h5v4H3Z M16 4h5v4h-5Z M16 16h5v4h-5Z M8 8h3c1.7 0 2.5.8 2.5 2.5V16c0 1.2.8 2 2 2H16 M11 8c1.6 0 2.5-.6 2.5-2H16',
  building: 'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16 M15 9h4a1 1 0 0 1 1 1v11 M3 21h18 M8 8h3 M8 12h3 M8 16h3',
  bolt: 'M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z',
  list: 'M9 6h11 M9 12h11 M9 18h11 M4.5 6h.5 M4.5 12h.5 M4.5 18h.5',
  grid: 'M4 4h7v7H4Z M13 4h7v7h-7Z M4 13h7v7H4Z M13 13h7v7h-7Z',
  copy: 'M9 9h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1Z M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
  tag: 'M3 12V4h8l10 10-8 8L3 12Z M7.5 7.5h.5',
  languages: 'M4 5h9 M8.5 3v2 M6 5c.8 3.4 3 6 6 7.5 M11 5c-.8 3.6-3.4 6.6-7 8 M13 21l4-9 4 9 M14.4 18h5.2',
  play: 'M7 4.5v15l12-7.5L7 4.5Z',
  eye: 'M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7Z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6Z',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9L12 3.5Z',
  trend: 'M3 17l6-6 4 4 8-8 M15 7h6v6',
  pie: 'M12 3v9h9 M20.4 15.5A9 9 0 1 1 8.5 3.7',
  panelRight: 'M4 4h16a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Z M15 4v16',
  chevronLeft: 'M15 6l-6 6 6 6',
  home: 'M3 11l9-7 9 7 M5 9.5V20h5v-6h4v6h5V9.5',
};

/* The static renderer. Returns an inline SVG string, aria-hidden, sized in
   CSS pixels; it inherits colour from the text it sits in. */
export function iconSvg(name, size = 16, extraClass = '') {
  const d = ICON_PATHS[name];
  if (!d) return '';
  const cls = `ico${extraClass ? ` ${extraClass}` : ''}`;
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
}

export default { ICON_PATHS, iconSvg };
