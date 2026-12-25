import { useState, useEffect, useMemo, useRef } from 'react';
import { C } from './theme.js';
import { BASE_CSS, FOOT_CSS, FONT_SANS, FONT_MONO } from './ui/css.js';
import { t, setLangV } from './i18n/index.js';
import { VaultProvider, useVault } from './data/VaultContext.jsx';
import { WatchlistProvider } from './interaction/WatchlistContext.jsx';
import { buildModel, reviewDateISO } from './engine/buildModel.js';
import { InteractionProvider, useInteraction } from './interaction/InteractionContext.jsx';
import { encodeInteractionState, decodeInteractionState, encodeNetworkState, decodeNetworkState, encodeFacilityState, decodeFacilityState } from './interaction/urlState.js';
import { defaultEventSelection } from './engine/eventSelection.js';
import { deriveAnalysisGraph } from './engine/networkOps.js';
import { findCentreRoutes } from './engine/networkPaths.js';

import Header from './components/Header.jsx';
import LiveBar from './components/LiveBar.jsx';
import TimeMachine from './components/TimeMachine.jsx';
import LensBar from './components/LensBar.jsx';
import TabBar from './components/TabBar.jsx';
import Pane from './components/Pane.jsx';
import OsmMap from './components/OsmMap.jsx';
import FlowGraph from './components/FlowGraph.jsx';
import { buildBaseGraph } from './engine/network.js';
import Intel from './components/Intel.jsx';
import Guide from './components/Guide.jsx';
import Briefing from './components/Briefing.jsx';
import SiteMap from './components/SiteMap.jsx';
import FacilityPlayground from './components/FacilityPlayground.jsx';
import CountryList from './components/CountryList.jsx';
import Detail from './components/Detail.jsx';
import Icon from './ui/Icon.jsx';
import NavRail from './components/shell/NavRail.jsx';
import PageHeader from './components/shell/PageHeader.jsx';
import StatusBar from './components/shell/StatusBar.jsx';
import Inspector, { defaultInspectorWidth, clampInspector } from './components/shell/Inspector.jsx';
import { LensControl } from './components/LensBar.jsx';
import { SHELL_CSS } from './components/shell/shellCss.js';

/* The dashboard loads the SAME stylesheet as every other page (palette,
   type scale, controls, focus ring, scrollbars, footer), and adds only
   what is specific to an instrument: the map, the graphs, the tour
   highlight. The reset, the focus definition and the tabular-figures
   class used to be declared here as well as on four other pages, in four
   slightly different versions. */
const GLOBAL_STYLE = BASE_CSS + FOOT_CSS + SHELL_CSS + `
  .node { cursor: pointer; transition: opacity .25s; }
  .evcard { cursor: pointer; transition: border-color .2s; }
  .evcard:hover { border-color: ${C.copper} !important; }
  /* The shared stylesheet covers everything focusable through :is(); an
     SVG graph node is not in that list, because it is a <g>. */
  .node:focus-visible { outline: 2px solid ${C.copper}; outline-offset: 2px; }
  /* Interactive things respond to a pointer; non-interactive rows do not.
     Every row looking hoverable was a large part of why the dashboard read
     as a wall of buttons. */
  /* Hover feedback that works whatever a control's inline background is:
     a translucent inset wash, which an inline \`background\` cannot hide. */
  .ui-button { transition: box-shadow .15s, filter .15s, background-color .15s, color .15s, border-color .15s; }
  .ui-button:hover:not(:disabled) { box-shadow: inset 0 0 0 100px rgba(255,255,255,.055) !important; }
  .ui-button[aria-checked="true"]:hover, .ui-button[aria-selected="true"]:hover { filter: brightness(1.06); }
  .ui-button:disabled { cursor: not-allowed; opacity: .45; }
  .row-interactive { cursor: pointer; }
  .row-interactive:hover { background: rgba(255,255,255,.045); }
  .row-static { cursor: default; }
  .pulse { animation: pulse 1.4s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) { .pulse { animation: none !important; } }
  @keyframes pulse { 0%,100% { opacity:.4 } 50% { opacity:1 } }
  /* --- dashboard chrome (December 2026) -------------------------------- */
  .dash-head { background: ${C.bg}; z-index: 1100; }
  @media (min-width: 1080px) {
    .dash-head { position: sticky; top: 0; background: rgba(16,18,20,.82); backdrop-filter: saturate(1.4) blur(14px); -webkit-backdrop-filter: saturate(1.4) blur(14px); }
  }
  .flow-rail { position: sticky; top: var(--dash-head-h, 61px); max-height: calc(100vh - var(--dash-head-h, 61px) - 16px); overflow-y: auto; overflow-x: hidden; border-radius: 14px; }
  .dash-actions { flex-wrap: nowrap; }
  @media (max-width: 1200px) { .dash-hide-sm { display: none; } }
  .dash-break { display: none; }
  @media (max-width: 1080px) { .dash-actions { flex-wrap: wrap; } }
  @media (max-width: 640px) {
    .dash-head { gap: 8px !important; padding: 10px 12px !important; }
    .dash-logo { width: auto !important; height: 26px !important; }
    .dash-actions { flex-basis: 100%; margin-left: 0 !important; gap: 6px !important; }
    .dash-search-wrap { flex: 1 1 140px !important; min-width: 0 !important; }
    .dash-break { display: block; flex-basis: 100%; height: 0; }
    .dash-hide-xs { display: none; }
    .search-kbd { display: none !important; }
  }
  @media (min-width: 700px) and (max-width: 1079px) {
    .dash-actions { flex-basis: 100%; flex-wrap: nowrap; }
    .dash-search-wrap { flex: 1 1 160px !important; }
    .kpi-strip { grid-template-columns: minmax(0, 1fr) auto !important; gap: 8px !important; }
    .kpi-strip > :nth-child(2) { grid-area: 2 / 1 / 3 / 3; }
    .map-tools { gap: 6px !important; }
    .map-tools h3 { flex-basis: 100%; }
  }
  @media (max-width: 699px) { .kpi-strip { grid-template-columns: minmax(0, 1fr) !important; } }
  .dash-search:focus { border-color: ${C.copper} !important; box-shadow: 0 0 0 4px rgba(127,163,216,.14); }
  .dash-search::placeholder { color: ${C.faint}; }
  .pane-card > div:first-child h2 { letter-spacing: -.01em; }

  /* Map controls: glass, rounded, out of the data's way. */
  .sscim-map { background: ${C.panel2}; }
  .sscim-map .leaflet-control-zoom { border: 1px solid ${C.line} !important; border-radius: 10px !important; overflow: hidden; box-shadow: 0 6px 20px rgba(0,0,0,.35) !important; }
  .sscim-map .leaflet-control-zoom a { background: rgba(26,30,34,.88) !important; color: ${C.text} !important; border-bottom: 1px solid ${C.line} !important; width: 32px !important; height: 32px !important; line-height: 30px !important; font-size: 17px !important; }
  .sscim-map .leaflet-control-zoom a:last-child { border-bottom: 0 !important; }
  .sscim-map .leaflet-control-zoom a:hover { background: ${C.panel} !important; color: ${C.copper} !important; }
  .map-float { position: absolute; z-index: 500; background: rgba(21,24,27,.86); border: 1px solid ${C.line}; border-radius: 10px; box-shadow: 0 6px 20px rgba(0,0,0,.35); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
  @media (pointer: coarse) {
    .map-tools button, .hazard-panel button, .quake-form button, .quake-form input,
    .financials button, .financials select { min-height: 44px !important; }
    .map-tools button { min-width: 44px; }
    .sscim-map .leaflet-control-zoom a { width: 42px !important; height: 42px !important; line-height: 42px !important; }
    .map-shell .map-float { backdrop-filter: none; -webkit-backdrop-filter: none; }
    .financials select, .quake-form select, .hazard-panel select, .hazard-panel input[type="number"] { min-height: 44px; font-size: 16px !important; }
    .financials summary, .hazard-panel summary { min-height: 44px; padding-block: 10px; }
  }
  .map-shell.full { position: fixed !important; inset: 12px; z-index: 1250; background: ${C.bg}; border-radius: 14px; padding: 10px; box-shadow: 0 0 0 100vmax rgba(0,0,0,.6); }
  .map-shell.full .sscim-map { height: calc(100vh - 44px) !important; }
  .sscim-map .osm-soft { filter: brightness(.78) invert(1) contrast(1.06) hue-rotate(185deg) saturate(.22); }
  .sscim-map .leaflet-control-attribution { background: rgba(16,18,20,.82); color: ${C.faint}; font-size: 11px; }
  .sscim-map .leaflet-control-attribution a { color: ${C.copperDim}; }
  .sscim-tip { background: ${C.panel} !important; color: ${C.text} !important; border: 1px solid ${C.line} !important; border-radius: 10px; font-family: ${FONT_SANS}; font-size: 13px; line-height: 1.45; padding: 8px 11px; max-width: 320px; white-space: normal; box-shadow: 0 10px 28px rgba(0,0,0,.5) !important; }
  .sscim-tip::before { display: none; }
  .sscim-tip.leaflet-popup .leaflet-popup-content-wrapper { background: ${C.panel}; color: ${C.text}; border: 1px solid ${C.line}; border-radius: 12px; box-shadow: 0 18px 48px rgba(0,0,0,.5); }
  .sscim-tip.leaflet-popup .leaflet-popup-content { margin: 10px 12px; font-family: ${FONT_SANS}; }
  .sscim-tip.leaflet-popup .leaflet-popup-tip { background: ${C.panel}; box-shadow: none; }
  .sscim-tip.leaflet-popup .leaflet-popup-close-button { color: ${C.faint} !important; }
  .sscim-tip.leaflet-popup .leaflet-popup-close-button:hover { color: ${C.copper} !important; }
  /* Country labels are small glass pills placed clear of each other
     (see the label layer in OsmMap.jsx), not white text with a black
     halo hanging off every dot. */
  .sscim-label { background: rgba(16,18,20,.82) !important; border: 1px solid rgba(255,255,255,.08) !important; border-radius: 6px !important; box-shadow: 0 2px 8px rgba(0,0,0,.35) !important; color: ${C.text}; font-family: ${FONT_SANS}; font-size: 12px; font-weight: 600; line-height: 18px; padding: 1px 6px !important; white-space: nowrap; }
  .sscim-label .sscim-label-in { display: inline-flex; gap: 6px; align-items: baseline; }
  .sscim-label::before { display: none !important; }
  .sscim-label.is-selected { border-color: ${C.text} !important; }
  .sscim-label .sscim-label-val { font-family: ${FONT_MONO}; font-weight: 500; color: ${C.dim}; }
  .sscim-map .leaflet-tooltip-pane .sscim-label { pointer-events: none; }
  /* Facility markers are divIcons carrying an SVG glyph (utils/facilityIcon.js).
     Leaflet's default .leaflet-div-icon paints a white box behind them, which
     would put a paper square under every one of the 244 plants. */
  .sscim-site { background: transparent !important; border: none !important; }
  .sscim-site-tracked svg { filter: drop-shadow(0 0 3px rgba(223,168,61,.95)); }
  /* Deliberately a LOW z-index — just enough to lift the glow above its
     own siblings (e.g. the map/flow grid cells) without it ever
     out-stacking the floating tour card (zIndex 1400) or any modal
     (zIndex 1200): a target and the card sitting at the same z-index
     tier was exactly what made the "Next" card disappear behind a
     highlighted pane whenever the two visually overlapped. */
  .tour-target { position: relative; z-index: 2; scroll-margin: 90px; border-radius: 14px; outline: 3px solid ${C.copper}; outline-offset: 2px; box-shadow: 0 0 0 6px rgba(127,163,216,.18), 0 0 28px rgba(127,163,216,.35); animation: tourPulse 1.7s ease-in-out infinite; }
  @keyframes tourPulse { 0%,100% { outline-color: ${C.copper}; } 50% { outline-color: ${C.amber}; } }
  @media (prefers-reduced-motion: reduce) { .tour-target { animation: none !important; } }
  /* --- Small-screen (≈375–560px) refinements (task §12 mobile) ---
     The three tiers already collapse to one-at-a-time tabs below 1080px
     (TabBar). Here we make the many HTML control buttons tap-friendly and
     let the dense control bars breathe without forcing page-level
     horizontal scroll. SVG nodes are <g>/<rect>, not <button>, so the
     min-height never distorts the flow graph. */
  @media (max-width: 560px) {
    body { overflow-x: hidden; }
    /* 44px is the touch-target floor, not 34. Applies to every control
       that is not an SVG graph node. */
    button:not(.node), a.ui-button { min-height: 44px; }
    .cbar { padding: 8px 12px !important; gap: 8px !important; }
  }
`;

export default function App() {
  return (
    <VaultProvider>
      <VaultGate />
    </VaultProvider>
  );
}

/* Renders a loading/error state until the vault (live API or static
   snapshot fallback) is ready, then mounts the real dashboard — all
   vault-dependent hooks live inside Dashboard so they only ever run
   once data actually exists. */
function VaultGate() {
  const { status, error } = useVault();
  if (status === 'error') {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, color: C.text, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS, padding: 24, textAlign: "center" }}>
        <style>{GLOBAL_STYLE}</style>
        <div>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Can't load the SSCIM vault</div>
          <div className="mono" style={{ fontSize: 12, color: C.dim, maxWidth: 480 }}>{String(error?.message || error)}</div>
        </div>
      </div>
    );
  }
  if (status !== 'ready') {
    return (
      <div style={{ minHeight: "100vh", background: C.bg, color: C.dim, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: FONT_SANS }}>
        <style>{GLOBAL_STYLE}</style>
        <div className="mono">Loading SSCIM vault…</div>
      </div>
    );
  }
  return <Dashboard />;
}

/* Provides the shared interaction controller, then renders the real
   dashboard body. Splitting these means DashboardBody can consume
   useInteraction() while the provider still lives above it. */
function Dashboard() {
  const { data, engine } = useVault();
  /* The opening selection is the NEWEST event, derived from validated
     `daysAgo` rather than from `EVENTS[0]`. The bundle's array order is
     not chronological, so the old expression opened the dashboard on a
     July 3 record while the newest reviewed event was from August 19 —
     the one thing a live-reading dashboard must not get wrong. Ties among
     equally-recent events are broken by the same "furthest from neutral"
     ranking the status bar uses, so the answer is deterministic; an empty
     or entirely undated event list yields no selection at all rather than
     an arbitrary one. See engine/eventSelection.js. */
  const defaultSelected = useMemo(
    () => defaultEventSelection(data.EVENTS, {
      rank: (e) => Math.abs(engine.toDisplayIndex(engine.operationalIndex(engine.eventField(e).field)) - 5),
    }),
    [data.EVENTS, engine],
  );
  return (
    <InteractionProvider defaultSelected={defaultSelected}>
      <WatchlistProvider>
        <DashboardBody />
      </WatchlistProvider>
    </InteractionProvider>
  );
}

function DashboardBody() {
  const { data, engine, source } = useVault();
  const { EVENTS, COMPANY_BY_ID } = data;
  const { STAGE_BY_ID, OUT, COMPANY_CRITICALITY, COMPANY_RANK } = engine;

  const { state, setSel, clear, setScenarioActive, setLens, setFocusedPath, setViewMode, setMetric, setRoute, pgSet, facSet } = useInteraction();
  /* Same rule as the provider's default, for the case where the
     selection has been explicitly cleared. Never EVENTS[0]. */
  const fallbackSel = useMemo(
    () => defaultEventSelection(EVENTS, {
      rank: (e) => Math.abs(engine.toDisplayIndex(engine.operationalIndex(engine.eventField(e).field)) - 5),
    }),
    [EVENTS, engine],
  );
  const sel = state.selected || fallbackSel || { type: 'none', id: null };

  const [tab, setTab] = useState("flow");
  /* Asking for a company's documented network used to switch the Layer-1
     workspace, because that is where the network lived. It lives in the
     company profile now, which on the narrow layout is the Intel tab. */
  useEffect(() => {
    if (state.publicNetworkRequest) setTab('intel');
  }, [state.publicNetworkRequest]);
  const [feedTab, setFeedTab] = useState("events");
  const [wide, setWide] = useState(() => window.matchMedia("(min-width: 1080px)").matches);
  const [showBriefing, setShowBriefing] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [lang, setLang] = useState("en");
  const [tourTarget, setTourTarget] = useState(null);
  const [guideKey, setGuideKey] = useState(0);
  setLangV(lang);

  /* THE TWO WAYS THE VIEW LEAVES "LIVE", and they are different in kind.

     asOfDaysAgo  history review — the chain as it actually stood on a past
                  date. A fact about the record.
     hazard       the one remaining hypothesis: a screening shock drawn on
                  the map. Everything else that used to author what-ifs
                  (preset scenarios, the draft composer, the builder modal,
                  propagation playback) is gone. The dashboard is a live
                  read of the vault; the only counterfactual it will state
                  is a bounded one you place yourself. */
  const [asOfDaysAgo, setAsOfDaysAgo] = useState(0);
  const [hazard, setHazard] = useState(null);
  // Preserve the screen across tab changes and tablet rotations.
  const [screen, setScreen] = useState(null);
  const [severity, setSeverity] = useState(6);
  const mapProps = {
    screen, severity, setSeverity, onApplyHazard: setHazard,
    onScreenChange: next => { setScreen(next); setHazard(null); },
  };
  useEffect(() => {
    if (state.selected?.type === 'company' || (state.selected?.type === 'facility' && state.viewMode !== 'playground')) setTab('intel');
  }, [state.selected?.type, state.selected?.id]);

  /* ---- the desktop frame's own state ----
     Which list view is open beside the workspaces, and the details panel:
     whether it is showing and how wide. The width is remembered between
     visits; a null width means "the default for this screen". */
  const [intelView, setIntelView] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorW, setInspectorWState] = useState(() => {
    try {
      const v = Number(window.localStorage.getItem('sscim-details-width'));
      if (Number.isFinite(v) && v > 0) return clampInspector(v);
    } catch { /* storage unavailable */ }
    return defaultInspectorWidth();
  });
  const setInspectorW = (w) => {
    const next = w == null ? defaultInspectorWidth() : clampInspector(w);
    setInspectorWState(next);
    try {
      if (w == null) window.localStorage.removeItem('sscim-details-width');
      else window.localStorage.setItem('sscim-details-width', String(next));
    } catch { /* storage unavailable */ }
  };

  /* The header's "? Guide" button must always land back on the full
     step list — including while the guide is already open in its small
     tour-card mode (showGuide never goes false in that case, so simply
     calling setShowGuide(true) again would be a no-op and the button
     would appear to do nothing). Bumping guideKey forces Guide to
     remount, resetting its internal tour state, and clearing tourTarget
     drops any lingering highlight. */
  const openGuide = () => { setShowGuide(true); setTourTarget(null); setGuideKey((k) => k + 1); };

  /* Guided tour: a step can target more than just a DOM id to glow —
     "drill into a company" and "company rank" only make sense once
     something is actually showing in the Intel panel's own COMPANIES
     tab, which defaults to "events" and doesn't automatically follow the
     tour. Guide.jsx passes either a plain DOM-id string or a small
     descriptor { id, feedTab, selectTopCompany }; this normalizes it and
     drives feedTab/sel so the highlighted pane shows the content the
     step is actually describing, not just an empty/unrelated view. */
  const handleHighlight = (target) => {
    if (!target) { setTourTarget(null); return; }
    let { id, feedTab: ft, selectTopCompany } = typeof target === "string" ? { id: target } : target;
    /* In the desktop frame the feed is a view of its own and the selection
       has its own panel, so a step about the feed opens that view and
       glows the list, and a step about a company opens the panel. */
    if (wide) {
      if (ft) setIntelView(true);
      if (ft && !selectTopCompany) id = 'pane-feed';
      if (id === 'pane-intel') setInspectorOpen(true);
      if (id === 'pane-map' || id === 'pane-flow') { setIntelView(false); if (viewModeRef.current === 'playground') setViewMode('geographic'); }
    }
    setTourTarget(id);
    if (ft) setFeedTab(ft);
    if (selectTopCompany && COMPANY_RANK[0]) setSel({ type: "company", id: COMPANY_RANK[0].id });
  };

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1080px)");
    const fn = () => setWide(mq.matches);
    fn(); mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);

  /* Makes sure the current tourTarget is actually visible — switching
     tabs on the narrow layout if needed — then scrolls it into view. The
     .tour-target CSS class (GLOBAL_STYLE) supplies the pulsing highlight
     ring itself. Waits two animation frames (not one) before measuring:
     a single rAF can still land before React has painted a tab/feedTab
     switch that was set in the same render pass, which is exactly what
     made the Layer-3 target for "drill into a company" / "company rank"
     feel like it was scrolling to the wrong (or no) place. */
  useEffect(() => {
    if (!tourTarget) return;
    const paneTab = { "pane-map": "map", "pane-flow": "flow", "pane-intel": "intel" }[tourTarget];
    if (paneTab && !wide) setTab(paneTab);
    let raf2;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        document.getElementById(tourTarget)?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });
    return () => { cancelAnimationFrame(raf1); if (raf2) cancelAnimationFrame(raf2); };
  }, [tourTarget, wide]);

  const scenario = hazard;
  const scenarioActive = Boolean(scenario?.event);

  /* One model for the whole dashboard, derived from the reviewed date and
     the hazard overlay together. Reviewing a past date with a hazard applied
     answers "what would this have done, then" — and the baseline in that
     case is the reviewed date, so the Δ stays meaningful. */
  const model = useMemo(
    () => buildModel({ data, engine, scenario, asOfDaysAgo }),
    [data, engine, scenario, asOfDaysAgo],
  );

  // Immutable frontend-derived multilayer graph (functional centres +
  // stage-mediated connections). Built once per vault; the topology view and
  // network-analysis tools derive from it without mutating it (§7).
  const baseGraph = useMemo(() => buildBaseGraph({ data, engine }), [data, engine]);
  const viewMode = state.viewMode;
  const viewModeRef = useRef(viewMode);
  viewModeRef.current = viewMode;

  /* A new selection opens the details panel if the reader had closed it:
     choosing something is asking to read it. The first render is not a
     choice, so it does not count. */
  const selKey = state.selected ? `${state.selected.type}:${state.selected.id}` : '';
  const firstSelRef = useRef(true);
  useEffect(() => {
    if (firstSelRef.current) { firstSelRef.current = false; return; }
    if (selKey) setInspectorOpen(true);
  }, [selKey]);

  const displayModel = model;

  const resetScenario = () => { setHazard(null); setScreen(null); };

  // URL state (§12): a lens the URL asked for can only be applied AFTER the
  // hazard-sync effect below has run (an active hazard forces the Δ lens);
  // this ref carries it across to that effect. urlRestoredRef gates the
  // write-back effect so we never clobber the incoming hash before it is
  // restored.
  const pendingLensRef = useRef(null);
  const urlRestoredRef = useRef(false);

  /* Keep the interaction controller in sync with the hazard overlay:
     applying one flips the lens to Δ and opens the synthetic
     { type:'scenario' } entity in Layer 3 (so the previously-pinned event's
     explanation cannot masquerade as the hazard's); clearing it drops that
     synthetic selection if it is still showing. */
  useEffect(() => {
    setScenarioActive(scenarioActive);
    if (scenarioActive) setSel({ type: 'scenario', id: 'active' });
    else if (state.selected?.type === 'scenario') clear();
    // Apply a lens the restored URL asked for, now that hazard activation
    // (which forces Δ) has been reconciled. setLens itself refuses an
    // unavailable lens, so a stale delta with no hazard is a safe no-op.
    if (pendingLensRef.current) { setLens(pendingLensRef.current); pendingLensRef.current = null; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenario]);

  /* Restore shareable state from the URL hash once, on mount (§12).

     A scenario id is no longer restored: the preset and custom scenarios it
     referred to are gone, and a hazard is a transient screening overlay
     rather than a view worth sharing. An old link carrying one simply opens
     on the live view, which is the correct fallback — it never silently
     shows a hypothesis the reader did not ask for. */
  useEffect(() => {
    const decoded = decodeInteractionState(window.location.hash);
    if (decoded.viewMode) setViewMode(decoded.viewMode);
    if (decoded.lens) pendingLensRef.current = decoded.lens;
    if (decoded.selected) setSel(decoded.selected);
    if (decoded.focusedPath) {
      const paths = engine.topPaths(decoded.focusedPath.sourceId, decoded.focusedPath.targetId, { k: 1 });
      if (paths[0]) setFocusedPath({ sourceId: decoded.focusedPath.sourceId, targetId: decoded.focusedPath.targetId, path: paths[0] });
    }
    if (Number.isFinite(decoded.asOfDaysAgo)) setAsOfDaysAgo(Math.max(0, decoded.asOfDaysAgo));

    // Network-playground state (§33): metric, temporary removals, pinned route.
    const net = decodeNetworkState(window.location.hash);
    if (net.analysisMetric) setMetric(net.analysisMetric);
    if (net.removedNodeIds || net.removedEdgeIds) pgSet({ removedNodeIds: net.removedNodeIds || [], removedEdgeIds: net.removedEdgeIds || [] });
    if (net.route) {
      const g = deriveAnalysisGraph(baseGraph, { removedNodeIds: net.removedNodeIds, removedEdgeIds: net.removedEdgeIds });
      const [r] = findCentreRoutes(g, net.route.origin, net.route.dest, { objective: net.route.objective, k: 1 });
      if (r) {
        setRoute(r);
        const edges = r.edges.map((e) => ({ from: e.sourceStage, to: e.targetStage, dir: 'downstream' }));
        const nodes = [r.edges[0]?.sourceStage, ...r.edges.map((e) => e.targetStage)].filter(Boolean);
        if (nodes.length) setFocusedPath({ sourceId: nodes[0], targetId: nodes.at(-1), path: { nodes, edges, attenuation: r.weightProduct, channel: 'downstream' } });
      }
    }
    /* Facility-playground state (focus, root, hop depth, direction,
       expanded/collapsed branches, filters, trail, selected connection).
       Restored last so it cannot be clobbered by anything above, and
       applied only when the link actually carries a focus — an existing
       SSCIM URL with no `fac` key opens exactly as it did before. */
    const facState = decodeFacilityState(window.location.hash);
    if (facState.focusId) facSet(facState);

    urlRestoredRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Write the shareable slice back to the URL hash (replaceState — no new
     history entry) whenever it changes, once the initial restore is done. */
  useEffect(() => {
    if (!urlRestoredRef.current) return;
    const core = encodeInteractionState({
      lens: state.lens, viewMode: state.viewMode, selected: state.selected,
      focusedPath: state.focusedPath, asOfDaysAgo,
    });
    const sr = state.selectedRoute;
    const net = encodeNetworkState({
      analysisMetric: state.analysisMetric,
      removedNodeIds: state.playground.removedNodeIds,
      removedEdgeIds: state.playground.removedEdgeIds,
      route: sr ? { origin: sr.centres[0], dest: sr.centres[sr.centres.length - 1], objective: sr.objective } : null,
    });
    const facq = encodeFacilityState(state.facility);
    const qs = [core, net, facq].filter(Boolean).join('&');
    const targetHash = qs ? `#${qs}` : '';
    if (window.location.hash !== targetHash) {
      window.history.replaceState(null, '', qs ? `#${qs}` : window.location.pathname + window.location.search);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.lens, state.viewMode, state.selected, asOfDaysAgo, state.focusedPath, state.analysisMetric, state.playground.removedNodeIds, state.playground.removedEdgeIds, state.selectedRoute, state.facility]);

  const hl = useMemo(() => {
    const s = new Set(), c = new Set();
    if (sel.type === "event") {
      const e = EVENTS.find((x) => x.id === sel.id);
      e?.stages.forEach((x) => { s.add(x); (OUT[x] || []).forEach((d) => s.add(d)); });
      e?.countries.forEach((x) => c.add(x));
    } else if (sel.type === "stage") {
      s.add(sel.id);
      Object.keys(STAGE_BY_ID[sel.id]?.shares || {}).forEach((x) => c.add(x));
    } else if (sel.type === "country") {
      c.add(sel.id);
      Object.values(STAGE_BY_ID).forEach((st) => st.shares[sel.id] >= 0.1 && s.add(st.id));
    } else if (sel.type === "company") {
      const co = COMPANY_BY_ID[sel.id];
      c.add(co.country);
      Object.entries(COMPANY_CRITICALITY[sel.id].field).forEach(([sid, v]) => Math.abs(v) > 0.15 && s.add(sid));
    } else if (sel.type === "scenario" && scenario?.event) {
      // Make the applied hazard visually obvious on both maps by lighting the
      // stages and countries it shocks (§16 acceptance criterion).
      (scenario.event.stages || []).forEach((x) => { s.add(x); (OUT[x] || []).forEach((d) => s.add(d)); });
      (scenario.event.countries || []).forEach((x) => c.add(x));
    }
    return { s, c };
  }, [sel, scenario]);

  /* The one-line "what am I looking at" for the status bar. Three states, in
     priority order: an applied hazard (a hypothesis), a reviewed past date (a
     fact about the record), or live (the newest reviewed event). */
  const whatChanged = useMemo(() => {
    const events = model.reviewing ? engine.eventsAsOf(asOfDaysAgo) : EVENTS;
    if (model.scenarioActive && scenario) {
      return `HAZARD APPLIED — ${scenario.desc} Figures below are recomputed through the same engine and ranked by their marginal delta against ${model.reviewing ? reviewDateISO(engine, asOfDaysAgo) : 'the live reading'}.`;
    }
    if (!events.length) {
      return model.reviewing
        ? `Nothing was inside the decay window on ${reviewDateISO(engine, asOfDaysAgo)} — the index sits at neutral for that date.`
        : 'No reviewed events are available in the current vault.';
    }
    const newestAge = Math.min(...events.map((event) => Number(event.daysAgo ?? Infinity)));
    const newest = events.filter((event) => Number(event.daysAgo ?? Infinity) === newestAge);
    const ranked = newest.map((event) => {
      const field = engine.eventField(event).field;
      const index = engine.toDisplayIndex(engine.operationalIndex(field));
      return { event, index };
    }).sort((a, b) => Math.abs(b.index - 5) - Math.abs(a.index - 5));
    const lead = ranked[0];
    /* The data source is stated as a badge in the same row, so naming it
       again here was the same fact twice. The review prefix stays, because
       it says WHEN the reading is from, which the badge does not. */
    const prefix = model.reviewing ? `As of ${reviewDateISO(engine, asOfDaysAgo)}, the newest was: ` : '';
    return `${prefix}${lead.event.title} (${lead.event.date}) — own-field index ${lead.index.toFixed(2)}.`;
  }, [model.scenarioActive, model.reviewing, asOfDaysAgo, scenario, EVENTS, engine, source]);

  const panes = { map: t("Map"), flow: t("Flow"), intel: t("Intel") };

  // Layer-1 content follows the view mode (§9): the world map, or the
  // full-width facility network.
  const mapPane = <OsmMap model={displayModel} hl={hl} {...mapProps} />;
  /* THE NETWORK PANE IS GONE FROM LAYER 1, and nothing replaced it.

     It held the public supplier network: firm-to-firm relationships, each
     named in a public document citing both parties. That dataset has not
     changed and is not reduced — but it was never a view of the world the
     way the map is. It is a view of ONE FIRM and its counterparties, which
     is why every visit to it began by choosing a firm, and why a reader
     who arrived from a company had to re-find the company they came from.

     It is a section of the company profile now — embedded there and rooted
     on that company — where the firm is named above it, its control and
     its modeled chain are on the same page, and the industry flow it
     should be read against is beside it rather than two scroll-lengths
     away. */
  /* The Facility Playground is the second workspace, beside the map —
     not a tab inside the Layer-3 sidebar. It takes the full pane width
     because a facility network past one hop has nowhere to go in a 360px
     column, and because its labels were being scaled down to roughly six
     pixels there. The compact explorer stays, in the Layer-3 Explore tab
     AND now in the Facilities section of every company profile; all three
     surfaces share this view's state, so a plant opened in one is the
     plant open in the others. */
  /* The map draws its own inset toolbar; the playground is prose and
     lists, so it gets the card's padding here. */
  const playgroundPane = <div style={{ padding: 16 }}><FacilityPlayground model={displayModel} /></div>;
  /* An old shared link can still carry `view=topology` or `view=split`.
     Both open the map: the honest fallback, because the network those
     links meant is a company's section now and the link does not name a
     company. */
  const workspace = viewMode === 'playground' ? 'playground' : 'geographic';
  const layer1 = workspace === 'playground' ? playgroundPane : mapPane;
  /* Descriptive names, sentence case. The hint is a separate line rather
     than a clause welded onto the title, and it keeps the modelled-not-
     measured qualification where a reader meets the graph. */
  const workspaceTitle = workspace === 'playground' ? 'Facility network' : 'World map';
  const workspaceHint = workspace === 'playground'
    ? 'Modeled plant-to-plant relationships, not confirmed shipments or contracts'
    : 'Facilities and country exposure';

  /* The desktop frame's three views. Overview and Facilities are the two
     workspaces (and keep their place in the URL as view=…); Intelligence
     is the feed and rankings, opened beside them. */
  const view = intelView ? 'intel' : (workspace === 'playground' ? 'facilities' : 'overview');
  const setView = (v) => {
    if (v === 'intel') { setIntelView(true); return; }
    setIntelView(false);
    setViewMode(v === 'facilities' ? 'playground' : 'geographic');
  };
  const reviewDate = model.reviewing ? reviewDateISO(engine, asOfDaysAgo) : null;

  if (wide) {
    return (
      <div className="app-frame" style={{ color: C.text, fontFamily: FONT_SANS, '--insp-w': `${inspectorW}px` }}>
        <style>{GLOBAL_STYLE}</style>

        <Header
          shell lang={lang} setLang={setLang} setSel={setSel}
          setShowGuide={openGuide} setShowBriefing={setShowBriefing}
          tourTarget={tourTarget}
          inspectorOpen={inspectorOpen} setInspectorOpen={setInspectorOpen}
          reviewDate={reviewDate} onReturnLive={() => setAsOfDaysAgo(0)}
        />

        <NavRail view={view} setView={setView} onHelp={openGuide} />

        <main className="shell-main" id="main">
          {view === 'overview' && (
            <div className="page">
              <PageHeader
                icon="grid"
                title="Overview"
                subtitle={`The semiconductor supply chain as the model reads it on ${model.reviewing ? reviewDate : model.datasetAsOf}`}
                actions={<LensControl />}
              />
              <div className="page-body">
                <div className="ctx">
                  <LiveBar variant="shell" model={model} whatChanged={whatChanged} hazard={scenario} onClearHazard={resetScenario} source={source} />
                  <TimeMachine variant="shell" asOfDaysAgo={asOfDaysAgo} setAsOfDaysAgo={setAsOfDaysAgo} setSel={setSel}
                    selectedId={sel.type === 'event' ? sel.id : null} />
                </div>
                <div className="ov-grid">
                  <Pane id="pane-map" highlight={tourTarget === "pane-map"} title="World map" headless>
                    <OsmMap model={displayModel} hl={hl} {...mapProps} countries={false} shell />
                  </Pane>
                  <Pane id="pane-flow" highlight={tourTarget === "pane-flow"} title="Industry flow" hint="Select a stage to open its subsection">
                    <FlowGraph sel={sel} setSel={setSel} hl={hl} model={displayModel} scenarioActive={model.scenarioActive} />
                  </Pane>
                </div>
                <section className="card-plain" aria-label="Countries by exposure">
                  <CountryList model={displayModel} />
                </section>
              </div>
            </div>
          )}

          {view === 'facilities' && (
            <div className="page">
              <PageHeader
                icon="network"
                title="Facilities"
                subtitle="Plant-level view of the chain: every named site, and the modeled links between them"
                actions={<LensControl />}
              />
              <div className="page-body">
                <Pane id="pane-map" highlight={tourTarget === "pane-map"} title="Facility network" hint="Modeled plant-to-plant relationships, not confirmed shipments or contracts">
                  {playgroundPane}
                </Pane>
              </div>
            </div>
          )}

          {view === 'intel' && (
            <div className="page page-fill">
              <PageHeader
                icon="activity"
                title="Intelligence"
                subtitle="The event feed, your watchlist, and rankings of companies, stages and owners. Select a row to open it in the details panel."
              />
              <div className="page-body page-body-fill">
                <Pane id="pane-feed" highlight={tourTarget === "pane-feed"} title="Intelligence" headless fill>
                  <Intel mode="sections" sel={sel} setSel={setSel} model={model} scenario={scenario} onResetScenario={resetScenario} scenarioActive={model.scenarioActive} feedTab={feedTab} setFeedTab={setFeedTab} baseGraph={baseGraph} />
                </Pane>
              </div>
            </div>
          )}
        </main>

        {inspectorOpen && (
          <Inspector
            id="pane-intel"
            width={inspectorW}
            setWidth={setInspectorW}
            onClose={() => setInspectorOpen(false)}
            highlight={tourTarget === "pane-intel"}
            scenarioName={scenario?.name}
          >
            <Detail sel={sel} setSel={setSel} model={model} scenario={scenario} onResetScenario={resetScenario} scenarioActive={model.scenarioActive} baseGraph={baseGraph} />
          </Inspector>
        )}

        <StatusBar model={model} source={source} gaps={data.LIVE_GAPS} />

        {showGuide && (
          <Guide
            key={guideKey}
            onClose={() => { setShowGuide(false); setTourTarget(null); }}
            tourTarget={tourTarget} onHighlight={handleHighlight}
          />
        )}
        {showBriefing && <Briefing onClose={() => setShowBriefing(false)} model={model} scenario={scenario} />}
      </div>
    );
  }

  /* Below 1080px: one column that scrolls like a page, with the three
     panes behind tabs. Unchanged in structure, because on a phone a page
     that scrolls is what readers expect. */
  return (
    <div style={{ minHeight: "100vh", background: C.bg, color: C.text, fontFamily: FONT_SANS }}>
      <style>{GLOBAL_STYLE}</style>

      <Header
        lang={lang} setLang={setLang} setSel={setSel}
        setShowGuide={openGuide} setShowBriefing={setShowBriefing}
        tourTarget={tourTarget}
      />

      <LiveBar model={model} whatChanged={whatChanged} hazard={scenario} onClearHazard={resetScenario} source={source} />
      <TimeMachine asOfDaysAgo={asOfDaysAgo} setAsOfDaysAgo={setAsOfDaysAgo} setSel={setSel}
        selectedId={sel.type === 'event' ? sel.id : null} />
      <LensBar scenarioName={scenario?.name} onWorkspace={() => setTab('map')} />

      <div style={{ padding: '0 16px 12px' }}><TabBar panes={panes} tab={tab} setTab={setTab} /></div>

      <div style={{ padding: '0 12px 12px' }}>
        {tab === "map" && <Pane id="pane-map" highlight={tourTarget === "pane-map"} title={workspaceTitle} hint={workspaceHint}>{layer1}</Pane>}
        {tab === "flow" && <Pane id="pane-flow" highlight={tourTarget === "pane-flow"} title="Industry flow"><FlowGraph sel={sel} setSel={setSel} hl={hl} model={displayModel} scenarioActive={model.scenarioActive} /></Pane>}
        {tab === "intel" && <Pane id="pane-intel" highlight={tourTarget === "pane-intel"} title="Intelligence"><Intel sel={sel} setSel={setSel} model={model} scenario={scenario} onResetScenario={resetScenario} scenarioActive={model.scenarioActive} feedTab={feedTab} setFeedTab={setFeedTab} baseGraph={baseGraph} /></Pane>}
      </div>

      {showGuide && (
        <Guide
          key={guideKey}
          onClose={() => { setShowGuide(false); setTourTarget(null); }}
          tourTarget={tourTarget} onHighlight={handleHighlight}
        />
      )}
      {showBriefing && <Briefing onClose={() => setShowBriefing(false)} model={model} scenario={scenario} />}

      {/* The status footer: what this is, where the figures came from, and
          anything wrong with them, as labelled pills rather than one run-on
          line. Every statement the old footer made is still made. */}
      <footer style={{ margin: '4px 16px 0', padding: '14px 16px', fontSize: 12, color: C.faint, border: `1px solid ${C.line}`, borderRadius: 14, background: C.panel2, lineHeight: 1.6, display: 'flex', flexWrap: 'wrap', gap: '8px 14px', alignItems: 'center' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: C.dim, fontWeight: 600 }}>
          <Icon name="shield" size={14} />
          SSCIM INTELLIGENCE
        </span>
        <span style={{ flex: '1 1 420px', minWidth: 0 }}>
          Supply-chain sensitivity and comparison analysis (data as of {model.datasetAsOf}) — not a calibrated, causal, or probabilistic forecast, and not investment advice.
          Map data © OpenStreetMap contributors · model <span className="mono">{model.modelVersion}</span>.
        </span>
        {source === 'static'
          ? <span style={{ color: C.amber, flexBasis: '100%' }}>STATIC SNAPSHOT — the vault API is not reachable from here, so this page is reading the dataset frozen into the build. Complete and real, but not continuously updated.</span>
          : <span style={{ color: C.dim, flexBasis: '100%' }}>LIVE VAULT — figures read from the vault API.</span>}
        {/* A live vault older than this build answers 200 with a section
            simply missing, which is how the map once drew 0 of 275 plants
            with nothing on screen to say why. Never silent again. */}
        {data.LIVE_GAPS?.stale && (
          <span style={{ color: C.amber, flexBasis: '100%' }}>STALE VAULT API — {data.LIVE_GAPS.message}</span>
        )}
        <a href="docs/reference/EVIDENCE-COVERAGE.md.html" style={{ color: C.copper, display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="checkCircle" size={13} />Evidence coverage</a>
        <a href="docs/reference/SOURCE-REGISTER.md.html" style={{ color: C.copper, display: 'inline-flex', alignItems: 'center', gap: 5 }}><Icon name="book" size={13} />Source register</a>
        {!model.graphValid && (
          <span style={{ color: C.red, flexBasis: '100%' }}>MODEL DIAGNOSTIC: the stage graph failed validation — see <a href="docs/METHODOLOGY.md.html" style={{ color: C.copper }}>Methodology</a>.</span>
        )}
      </footer>

      <SiteMap current="dashboard" />
    </div>
  );
}
