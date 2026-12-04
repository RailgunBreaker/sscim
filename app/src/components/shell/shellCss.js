import { C } from '../../theme.js';

/* ====================================================================
   The application frame, desktop widths (≥1080px).

   The dashboard used to be a document: a header, a row of cards, a
   timeline, a toolbar, the map, the flow graph, and then a long split of
   detail and feed, about 4,800px of it at 1440px wide. Everything scrolled
   together, so reading a company profile scrolled the map away and the
   header went with it unless it was pinned.

   It is an application now, laid out the way analysts' tools are:

     ┌──────────────────────── top bar ────────────────────────┐
     │ rail │ main view (scrolls by itself)   │ details panel  │
     │      │                                 │ (scrolls)      │
     └──────────────────────── status bar ─────────────────────┘

   The frame itself never scrolls. The rail chooses the view, the main
   area shows it, and the details panel on the right always holds the
   current selection, so choosing an event in the feed or a country on the
   map never moves what you were looking at.

   Same palette as everywhere else, not one value changed: the frame is the
   page colour, cards are the sunken surface, and the details panel is the
   sunken surface too so it reads as a separate column.
   ==================================================================== */

export const SHELL_CSS = `
  .app-frame {
    position: relative;
    display: grid;
    grid-template-columns: 76px minmax(0, 1fr) auto;
    grid-template-rows: auto minmax(0, 1fr) auto;
    height: 100vh; height: 100dvh;
    overflow: hidden;
    background: ${C.bg};
  }
  .app-frame > .dash-head { grid-column: 1 / -1; grid-row: 1; position: relative !important; background: ${C.bg} !important; backdrop-filter: none !important; -webkit-backdrop-filter: none !important; min-height: 56px !important; padding: 0 16px 0 20px !important; }
  .shell-main { position: relative; grid-column: 2; grid-row: 2; overflow-y: auto; overflow-x: hidden; min-width: 0; min-height: 0; container: main / inline-size; scroll-padding-top: 16px; }
  .app-frame > footer { grid-column: 1 / -1; grid-row: 3; }

  /* ---- navigation rail ---- */
  .shell-rail {
    grid-column: 1; grid-row: 2; min-height: 0; overflow-y: auto;
    display: flex; flex-direction: column; justify-content: space-between; gap: 8px;
    padding: 10px 0; border-right: 1px solid ${C.line}; background: ${C.bg};
  }
  .rail-group { display: flex; flex-direction: column; align-items: center; gap: 4px; }
  .rail-item {
    position: relative; width: 64px; min-height: 58px; padding: 6px 2px;
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 5px;
    border: 0; border-radius: 10px; background: transparent; color: ${C.dim};
    font-family: inherit; font-size: 12px; font-weight: 500; line-height: 1.1; letter-spacing: -.01em; text-align: center;
    cursor: pointer; text-decoration: none !important;
    transition: background-color .15s, color .15s;
  }
  .rail-item:hover { background: rgba(255,255,255,.05); color: ${C.text}; }
  .rail-item[aria-current="page"] { background: rgba(127,163,216,.14); color: ${C.text}; font-weight: 600; }
  .rail-item[aria-current="page"] .ico { color: ${C.copper}; }
  .rail-item[aria-current="page"]::before {
    content: ''; position: absolute; left: -6px; top: 14px; bottom: 14px; width: 3px;
    border-radius: 0 3px 3px 0; background: ${C.copper};
  }
  .rail-sep { width: 32px; height: 1px; background: ${C.line}; margin: 6px 0; }

  /* ---- a page inside the main area ---- */
  .page { min-height: 100%; display: flex; flex-direction: column; }
  .page-fill { height: 100%; }
  .page-head {
    display: flex; align-items: center; justify-content: space-between; gap: 12px 24px; flex-wrap: wrap;
    padding: 18px 24px 14px;
  }
  .page-title { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .page-ico {
    display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; flex-shrink: 0;
    border-radius: 10px; background: rgba(127,163,216,.12); color: ${C.copper}; border: 1px solid rgba(127,163,216,.22);
  }
  .page-head h1 { margin: 0; font-size: 20px; line-height: 1.2; font-weight: 650; letter-spacing: -.015em; color: ${C.text}; }
  .page-head p { margin: 3px 0 0; font-size: 13px; line-height: 1.4; color: ${C.dim}; }
  .page-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; min-width: 0; }
  .page-body { padding: 0 24px 24px; display: grid; gap: 16px; align-content: start; min-width: 0; }
  .page-body-fill { flex: 1; min-height: 0; display: flex; flex-direction: column; }

  /* ---- the context row: index, what changed, timeline ---- */
  .ctx { display: grid; gap: 12px; grid-template-columns: minmax(250px, 300px) minmax(0, 1fr); }
  .ctx > .ctx-time { grid-column: 1 / -1; }
  @container main (min-width: 900px) {
    .ctx { grid-template-columns: minmax(230px, 270px) minmax(0, 1fr) minmax(340px, 1fr); }
    .ctx > .ctx-time { grid-column: auto; }
  }
  @container main (min-width: 1400px) {
    .ctx { grid-template-columns: 290px minmax(0, 1fr) minmax(480px, 1.2fr); }
  }
  .ctx-card {
    min-width: 0; background: ${C.panel2}; border: 1px solid ${C.line}; border-radius: 12px; padding: 12px 16px;
  }
  .ctx-label { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: ${C.faint}; font-weight: 500; }

  /* Map and flow stack; side by side only when the main area is wide
     enough to give the flow graph the 860px it is drawn for. */
  .ov-grid { display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); align-items: start; }
  @container main (min-width: 1800px) { .ov-grid { grid-template-columns: minmax(0, 1fr) minmax(880px, 1fr); } }

  .card-plain { background: ${C.bg}; border: 1px solid ${C.line}; border-radius: 12px; padding: 14px 16px; min-width: 0; }

  /* ---- details panel ---- */
  .shell-insp {
    grid-column: 3; grid-row: 2; position: relative; min-height: 0; min-width: 0;
    width: var(--insp-w, 460px); display: flex; flex-direction: column;
    background: ${C.panel2}; border-left: 1px solid ${C.line};
  }
  .insp-head {
    display: flex; align-items: center; gap: 10px; min-height: 52px; padding: 8px 10px 8px 16px;
    border-bottom: 1px solid ${C.line}; flex-shrink: 0;
  }
  .insp-kind {
    display: inline-flex; align-items: center; gap: 6px; flex-shrink: 0;
    font-size: 12px; font-weight: 600; letter-spacing: .05em; text-transform: uppercase; color: ${C.copper};
    padding: 3px 8px; border-radius: 6px; background: rgba(127,163,216,.12);
  }
  .insp-name { flex: 1; min-width: 0; font-size: 13px; font-weight: 600; color: ${C.text}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .insp-actions { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
  .insp-btn {
    display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; padding: 0;
    border: 0; border-radius: 8px; background: transparent; color: ${C.dim}; cursor: pointer;
  }
  .insp-btn:hover:not(:disabled) { background: rgba(255,255,255,.06); color: ${C.text}; }
  .insp-btn:disabled { opacity: .35; cursor: default; }
  .insp-btn[aria-pressed="true"] { color: ${C.copper}; background: rgba(127,163,216,.12); }
  .insp-body { flex: 1; min-height: 0; overflow-y: auto; overflow-x: hidden; padding: 16px 18px 24px; }
  .insp-empty { display: grid; place-items: center; text-align: center; gap: 8px; padding: 48px 24px; color: ${C.faint}; font-size: 13px; }
  .insp-resize {
    position: absolute; left: -4px; top: 0; bottom: 0; width: 8px; z-index: 20;
    cursor: col-resize; background: transparent; border: 0; padding: 0;
  }
  .insp-resize::after { content: ''; position: absolute; left: 3px; top: 0; bottom: 0; width: 2px; background: transparent; transition: background-color .15s; }
  .insp-resize:hover::after, .insp-resize:focus-visible::after, body.is-resizing .insp-resize::after { background: ${C.copper}; }
  body.is-resizing { cursor: col-resize !important; user-select: none; }
  body.is-resizing .sscim-map { pointer-events: none; }

  /* ---- status bar ---- */
  .statusbar {
    display: flex; align-items: center; gap: 16px; min-height: 30px; padding: 0 14px;
    border-top: 1px solid ${C.line}; background: ${C.bg};
    font-size: 12px; color: ${C.faint}; white-space: nowrap; overflow: hidden;
  }
  .statusbar > * { flex-shrink: 0; display: inline-flex; align-items: center; gap: 6px; }
  .statusbar .sb-grow { flex: 1 1 auto; min-width: 0; }
  .statusbar .sb-brand { color: ${C.dim}; font-weight: 600; letter-spacing: .02em; }
  .statusbar .sb-warn { color: ${C.amber}; }
  .statusbar .sb-bad { color: ${C.red}; }
  .statusbar .sb-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
  .statusbar a { color: ${C.dim}; text-decoration: none; }
  .statusbar a:hover { color: ${C.copper}; }
  .statusbar .sb-trunc { min-width: 0; flex-shrink: 1; overflow: hidden; text-overflow: ellipsis; display: block; }
  @media (max-width: 1360px) { .statusbar .sb-opt { display: none; } }

  /* ---- tables inside the intelligence lists ---- */
  .dtable { width: 100%; border-collapse: separate; border-spacing: 0; font-size: 13px; font-variant-numeric: tabular-nums; }
  .dtable th {
    position: sticky; top: 0; z-index: 1; background: ${C.panel2};
    text-align: left; font-size: 12px; font-weight: 600; color: ${C.faint};
    padding: 8px 10px; border-bottom: 1px solid ${C.line}; white-space: nowrap;
  }
  .dtable td { padding: 9px 10px; border-bottom: 1px solid rgba(42,48,54,.7); vertical-align: middle; color: ${C.text}; }
  .dtable th.num, .dtable td.num { text-align: right; }
  .dtable tbody tr[role="button"] { cursor: pointer; }
  .dtable tbody tr[role="button"]:hover td { background: rgba(255,255,255,.035); }
  .dtable tbody tr[aria-current="true"] td { background: rgba(127,163,216,.10); }
  .dtable tbody tr[aria-current="true"] td:first-child { box-shadow: inset 3px 0 0 ${C.copper}; }
  .dtable .muted { color: ${C.faint}; }
  .bar { position: relative; height: 6px; border-radius: 3px; background: ${C.line}; overflow: hidden; min-width: 60px; }
  .bar > span { position: absolute; left: 0; top: 0; bottom: 0; border-radius: 3px; }

  /* ---- event rows: one line each when the list is wide ---- */
  .ev-row {
    display: grid; grid-template-columns: auto auto 1fr; gap: 6px 10px; align-items: center;
    border: 1px solid ${C.line}; background: ${C.panel}; border-radius: 10px; padding: 9px 12px; margin-bottom: 6px; cursor: pointer;
    transition: border-color .15s, background-color .15s;
  }
  .ev-row:hover { border-color: ${C.copperDim}; }
  .ev-row[aria-current="true"] { border-color: ${C.copper}; background: #21262B; box-shadow: inset 3px 0 0 ${C.copper}; }
  .ev-row .ev-title { grid-column: 1 / -1; grid-row: 2; font-size: 13px; font-weight: 600; line-height: 1.4; color: ${C.text}; }
  .ev-row .ev-score { grid-column: 3; grid-row: 1; justify-self: end; }
  @container feed (min-width: 760px) {
    .ev-row { grid-template-columns: 150px 96px minmax(0, 1fr) 170px; padding: 10px 14px; margin-bottom: 4px; }
    .ev-row .ev-title { grid-column: 3; grid-row: 1; }
    .ev-row .ev-score { grid-column: 4; grid-row: 1; }
  }

/* Time-machine event marks: a 12px hit area around a 2px bar. */
.tm-mark:hover > span, .tm-mark:focus-visible > span { background: #E8EAEC !important; opacity: 1 !important; }
.tm-mark:focus-visible { outline: 2px solid #7FA3D8; outline-offset: 1px; border-radius: 3px; }
`;
