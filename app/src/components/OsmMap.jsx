import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { C } from '../theme.js';
import { Disclosure } from '../ui/primitives.jsx';
import { useVault } from '../data/VaultContext.jsx';
import { useInteraction } from '../interaction/InteractionContext.jsx';
import { mapEncoding, fmtSigned, pct } from '../interaction/lensEncoding.js';
import { riskLabel } from '../utils/colors.js';
import { buildTooltipEl, buildCountryPopupEl, buildFacilityPopupEl } from '../utils/tooltip.js';
import { introForCountry, flagEmoji } from '../data/glossary.js';
import { quakeLabel } from '../engine/earthquake.js';
import { hazardFootprint, facilityImpact, siteWeight } from '../engine/facilities.js';
import { facilityConnectivity } from '../engine/facilityNetwork.js';
import { facilityIconHtml, clusterIconHtml, facilityLegendItems, IDLE_COLOR, FACILITY_KIND_LABEL as KIND_LABEL } from '../utils/facilityIcon.js';
 import { clusterFacilities, clusterLabel, clusterRadiusKm } from '../engine/facilityCluster.js';
import { useWatchlist } from '../interaction/WatchlistContext.jsx';
import CountryList from './CountryList.jsx';
import { EarthquakeForm } from './Earthquake.jsx';
import HazardPanel, { facilityImpactLine } from './HazardPanel.jsx';
import Icon from '../ui/Icon.jsx';
import { textWidth } from '../ui/useElementWidth.js';

/* Sites are drawn at EVERY zoom. They used to be hidden below zoom 4, on the
   theory that a few hundred plant markers at world zoom would be a smear —
   which was wrong twice over. It made the layer invisible on load, so the
   honest reading of the map was "there are no facilities"; and it made the
   one question the site layer exists to answer — where in the WORLD is this
   industry — the one question you could not ask, because you can only see a
   region at a time from zoom 4.

   What actually needed solving was legibility, not visibility: markers shrink
   with the zoom so the world view reads as a distribution and the regional
   view reads as individual plants. The SITES toggle turns the layer off for
   anyone who wants the country markers alone. */
const siteZoomScale = (zoom) => Math.max(0.45, Math.min(1, (Number(zoom ?? 2) - 1) / 4));

/* The opening view is FITTED to where the industry is, not a fixed centre
   and zoom. The old view (32°N 70°E, zoom 2) was chosen on a wide screen
   and cut the Americas off at the left edge of anything narrower — which
   hid the US plants, a third of the register, from the first view. These
   bounds hold every modeled plant from the US west coast to Japan. */
const WORLD_BOUNDS = [[-14, -126], [58, 148]];
function fitWorld(map, animate = false) {
  if (!map) return;
  if (typeof map.fitBounds === 'function') map.fitBounds(WORLD_BOUNDS, { padding: [10, 10], animate });
  else if (typeof map.setView === 'function') map.setView([28, 12], 2);
}

/* A country-to-country link drawn as a gentle arc rather than a straight
   dashed rule: thirty straight lines between a handful of hubs stack into
   one bright bar across the Atlantic, while arcs bowing away from each
   other stay separable. Quadratic Bézier in lat/lng, bowed poleward. */
function arcPoints(a, b, steps = 28) {
  const [la1, ln1] = a, [la2, ln2] = b;
  const dx = ln2 - ln1, dy = la2 - la1;
  const dist = Math.hypot(dx, dy) || 1;
  let nx = -dy / dist, ny = dx / dist;
  if (ny < 0) { nx = -nx; ny = -ny; }
  const k = Math.min(18, dist * 0.16);
  const cx = (ln1 + ln2) / 2 + nx * k;
  const cy = Math.min(78, (la1 + la2) / 2 + ny * k);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    pts.push([u * u * la1 + 2 * u * t * cy + t * t * la2, u * u * ln1 + 2 * u * t * cx + t * t * ln2]);
  }
  return pts;
}

/* Country markers: the outer halo's size is the lens's participation
   factor; the dot inside is the colour, ringed in the page colour so it
   separates from links and from neighbouring halos. */
const countryRadius = (e) => 6 + 14 * (e.sizeFactor ?? 0.3);
const coreRadius = (r) => Math.max(4, r * 0.42);

/* ================= OpenStreetMap layer =================
   Country markers are encoded by the ACTIVE LENS (structural / operational
   / scenario Δ / selected-share), not always structural — see §4/§5 and
   interaction/lensEncoding.js. Rich hover tooltips and permanent labels
   are kept on SEPARATE Leaflet layers (a single layer supports only one
   bound tooltip; the old code bound a permanent label on top of the rich
   tooltip on the same layer, silently hiding the hover detail for the
   highest-weight countries). Links are the sample's modeled
   supplier-revenue relationship between company HQ countries — not
   measured bilateral trade. */
function legendFor(lens, legend) {
  if (lens === 'operational' || lens === 'delta') {
    return {
      items: [['adverse', C.red], ['moderate', C.amber], ['mitigating', C.green], ['~neutral', C.faint]],
      note: legend.note,
    };
  }
  if (lens === 'share') {
    return {
      items: [['higher share', C.copper], ['lower share', C.copperDim], ['none', C.faint]],
      note: legend.encoding + ' · ' + legend.note,
    };
  }
  return {
    items: [['Moderate < 5.5', C.green], ['Elevated 5.5–7.5', C.amber], ['High ≥ 7.5', C.red]],
    note: legend.encoding + ' · ' + legend.note,
  };
}

/* The account key CARTO issues for its public basemap tiles. Public by
   design: it ships inside the client, it is scoped to basemap delivery, and
   it authorises nothing else. Kept as a named constant rather than buried
   in a URL so that it is findable, and overridable via VITE_CARTO_KEY. */
export const CARTO_BASEMAP_KEY = 'cb1_2vhf_1_f6c57da41931c07c5a4f8628';

export default function OsmMap({ model, hl, lensOverride, screen, severity, setSeverity, onScreenChange, onApplyHazard, countries = true, shell = false }) {
  const { data, engine } = useVault();
  const { COUNTRY_NAMES, COUNTRY_POS, COMPANIES, COMPANY_BY_ID, FACILITY_LAYER, FACILITY_NETWORK } = data;
  const { COUNTRY_LINKS, STAGE_BY_ID } = engine;
  const { state, select, hover, clearHover, subscribeFlyTo } = useInteraction();
  const { selected, scenarioActive } = state;
  const { items: watched, toggle: toggleWatch } = useWatchlist();
  // The comparison toggle (§12) can override the global lens for this panel.
  const lens = lensOverride ?? state.lens;
  const sel = selected || { type: null, id: null };

  const divRef = useRef(null), mapRef = useRef(null), layerRef = useRef(null);
  const siteLayerRef = useRef(null), siteNetLayerRef = useRef(null), hazardLayerRef = useRef(null);
  const coreByCountry = useRef({});
  const labelLayerRef = useRef(null);
  /* True while the view is still the fitted world view. A drag, a zoom or
     a fly-to by anyone but the fit itself hands the view to the reader. */
  const autoViewRef = useRef(true);
  const fittingRef = useRef(false);
  const refitWorld = (animate = false) => {
    const map = mapRef.current;
    fittingRef.current = true;
    autoViewRef.current = true;
    if (animate && map && typeof map.once === 'function') {
      // An animated fit starts its zoom a frame later; hold the flag until
      // it has finished, so the fit is not mistaken for the reader's move.
      let done = false;
      const release = () => { if (!done) { done = true; fittingRef.current = false; } };
      map.once('moveend', release);
      setTimeout(release, 1500);
      fitWorld(map, true);
      return;
    }
    try { fitWorld(map, false); } finally { fittingRef.current = false; }
  };
  const [tileStatus, setTileStatus] = useState('loading');
  /* In the desktop frame the map is the centre of the view, so its sizes
     run larger; the reader still chooses. */
  const HEIGHTS = shell ? [['S', 340, 'Compact'], ['M', 440, 'Standard'], ['L', 620, 'Tall']] : [['S', 300, 'Compact'], ['M', 420, 'Standard'], ['L', 580, 'Tall']];
  const [mapHeight, setMapHeight] = useState(shell ? 440 : 420);
  /* The map's box changes width whenever the details panel opens, closes
     or is dragged; Leaflet has to be told, or it draws tiles for the old
     size and leaves a grey strip. */
  useEffect(() => {
    const el = divRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    let raf = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const m = mapRef.current;
        if (m && typeof m.invalidateSize === 'function') m.invalidateSize();
        // Until the reader has moved the map, the world view follows the
        // box: opening or closing the details panel refits it.
        if (m && autoViewRef.current) refitWorld();
      });
    });
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  /* Full screen: the map lifts out of the page into a fixed overlay, for
     reading a dense region without the panels around it. Escape returns. */
  const [full, setFull] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => { const m = mapRef.current; if (m && typeof m.invalidateSize === 'function') m.invalidateSize(); }, 60);
    if (!full) return () => clearTimeout(id);
    const onKey = (e) => { if (e.key === 'Escape') setFull(false); };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(id); document.removeEventListener('keydown', onKey); };
  }, [full]);

  /* ---- site layer + hazard tool (§ facility scale) ---------------------- */
  const [zoom, setZoom] = useState(2);
  const [viewTick, setViewTick] = useState(0);
  const [sitesOn, setSitesOn] = useState(true);
  const [linksOn, setLinksOn] = useState(false);
  const [hazardMode, setHazardMode] = useState(false);
  const [quakeOpen, setQuakeOpen] = useState(Boolean(screen?.earthquake));
  const hazardModeRef = useRef(hazardMode); hazardModeRef.current = hazardMode;
  const footprint = useMemo(() => screen ? hazardFootprint(screen, FACILITY_LAYER) : null,
    [screen, FACILITY_LAYER]);
  const runQuake = ({ lat, lng, ...earthquake }) => {
    onScreenChange({ lat, lng, earthquake });
    setHazardMode(false);
    setSitesOn(true);
  };
  const insideIds = useMemo(
    () => new Set((footprint?.hits || []).map((h) => h.facility.id)),
    [footprint],
  );
  const sitesVisible = sitesOn;

  /* Group plants that overlap at this zoom. Recomputed on zoom because the
     grouping is a screen-space question — see engine/facilityCluster.js. */
  const clusters = useMemo(
    () => (sitesVisible
      ? clusterFacilities(FACILITY_LAYER.FACILITIES, {
        zoom,
        stateOf: (f) => facilityImpact(f, model.activeField || {}),
      })
      : []),
    [sitesVisible, zoom, FACILITY_LAYER, model.activeField],
  );
  const groupedCount = clusters.filter((c) => c.kind === 'cluster').length;

  // Stable handler refs so the flyTo subscription and marker callbacks always
  // see the latest select/hover/watchlist state without re-subscribing or
  // forcing the heavy marker effect to rebuild on every change.
  const selectRef = useRef(select); selectRef.current = select;
  const hoverRef = useRef(hover); hoverRef.current = hover;
  const clearHoverRef = useRef(clearHover); clearHoverRef.current = clearHover;
  const toggleWatchRef = useRef(toggleWatch); toggleWatchRef.current = toggleWatch;

  useEffect(() => {
    if (!divRef.current || mapRef.current) return;
    /* maxZoom was 7, which is roughly "a country fills the panel" — far too
       coarse for a site layer. Eight plants inside the Hsinchu Science Park
       are a few kilometres apart, so at zoom 7 they are one pile of glyphs
       and no amount of panning separates them. Both basemaps serve tiles to
       z18+, so the ceiling was ours, not theirs. */
    const map = L.map(divRef.current, {
      center: [28, 12], zoom: 2, minZoom: 1, maxZoom: 18, zoomSnap: 0.5,
      worldCopyJump: true, zoomControl: false, attributionControl: true,
    });
    let fellBack = false, loaded = false;
    /* CARTO now watermarks unkeyed basemap tiles with "API KEY REQUIRED"
       across the image. They still return HTTP 200, so Leaflet reports a
       successful tileload and the OSM fallback below never fires — the map
       renders, and every tile carries the notice. It has to be a key, not a
       fallback.

       The parameter is `key`. `api_key` and `apikey` are both accepted by
       the CDN and both ignored, returning the watermarked tile with a 200,
       which is how this was missed.

       This is a PUBLIC basemap key, not a credential. It identifies the
       account to CARTO for rate limiting and is visible in any built
       client, exactly like a Mapbox public token; it grants no access to
       anything of ours. VITE_CARTO_KEY overrides it at build time so a
       deployment can use its own. See THIRD_PARTY_NOTICES.md §3. */
    const cartoKey = import.meta.env?.VITE_CARTO_KEY || CARTO_BASEMAP_KEY;
    const cartoUrl = `https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png${cartoKey ? `?key=${encodeURIComponent(cartoKey)}` : ''}`;
    const carto = L.tileLayer(cartoUrl, {
      attribution: '© OpenStreetMap contributors © CARTO', subdomains: 'abcd', maxZoom: 20,
    }).addTo(map);
    carto.on('tileload', () => { loaded = true; setTileStatus('ok'); });
    carto.on('tileerror', () => {
      if (fellBack) return; fellBack = true;
      map.removeLayer(carto);
      const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors', className: 'osm-soft', maxZoom: 19,
      }).addTo(map);
      osm.on('tileload', () => { loaded = true; setTileStatus('ok'); });
    });
    const tileTimer = setTimeout(() => { if (!loaded) setTileStatus('failed'); }, 6000);
    L.control.zoom({ position: 'bottomright' }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    // Added after the country group, so plant markers draw above it: once you
    // are zoomed in far enough to see sites, a click near a country centroid
    // means the plant, not the country.
    siteNetLayerRef.current = L.layerGroup().addTo(map);
    siteLayerRef.current = L.layerGroup().addTo(map);
    hazardLayerRef.current = L.layerGroup().addTo(map);
    labelLayerRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;
    refitWorld();
    map.on('zoomstart dragstart', () => { if (!fittingRef.current) autoViewRef.current = false; });
    // Zoom drives how large the plant markers are drawn (siteZoomScale).
    setZoom(map.getZoom());
    map.on('zoomend', () => setZoom(map.getZoom()));
    // Labels are placed in screen space, so they are re-placed after a pan.
    map.on('moveend resize', () => setViewTick((t) => t + 1));

    // In hazard mode a click on the basemap places the epicentre. Read the
    // mode from a ref so this handler is bound once and never restaged.
    map.on('click', (ev) => {
      if (!hazardModeRef.current) return;
      const lat = +ev.latlng.lat.toFixed(5), lng = +ev.latlng.wrap().lng.toFixed(5);
      if (typeof hazardModeRef.current === 'object') {
        if (Math.abs(lat) <= 85) runQuake({ ...hazardModeRef.current, lat, lng });
        return;
      }
      onScreenChange({ lat, lng, radiusKm: 200 });
      setHazardMode(false);
    });

    mapRef.current = map;
    return () => { clearTimeout(tileTimer); map.remove(); mapRef.current = null; };
  }, []);

  // The crosshair cursor is the only signal that the next click means
  // something different, so keep it tied to the mode rather than to a button.
  useEffect(() => {
    const el = divRef.current;
    if (el) el.style.cursor = hazardMode ? 'crosshair' : '';
  }, [hazardMode]);

  // Cross-panel selection → fly the map to the country and open its popup (§5).
  useEffect(() => {
    return subscribeFlyTo((cid) => {
      const map = mapRef.current;
      if (!map || !COUNTRY_POS[cid]) return;
      map.flyTo(COUNTRY_POS[cid], Math.max(map.getZoom(), 3), { duration: 0.6 });
      const core = coreByCountry.current[cid];
      if (core) setTimeout(() => core.openPopup(), 640);
    });
  }, [subscribeFlyTo, COUNTRY_POS]);

  // Rebuild markers/links when the model, lens, or pinned selection changes.
  // Deliberately NOT keyed on `hovered` — hover only lights the industry
  // graph, so the map does not tear down and rebuild every layer on
  // pointer move (see §7 performance).
  useEffect(() => {
    if (!mapRef.current || !layerRef.current) return;
    const g = layerRef.current;
    g.clearLayers();
    coreByCountry.current = {};
    const dimAll = hl.c.size > 0;
    const countries = model.countriesActive;
    const countriesBase = model.countriesBase;
    const { enc, legend } = mapEncoding({ lens, model, engine, data, selected: sel });

    COUNTRY_LINKS.slice(0, 30).forEach((l) => {
      const involved = hl.c.has(l.a) || hl.c.has(l.b);
      const lit = (hl.c.has(l.a) && hl.c.has(l.b)) || (sel.type === 'country' && (sel.id === l.a || sel.id === l.b));
      const line = L.polyline(arcPoints(COUNTRY_POS[l.a], COUNTRY_POS[l.b]), {
        color: lit ? C.copper : C.copperDim,
        weight: 1 + 2 * Math.min(1, l.w / 1.2),
        opacity: lit ? 0.95 : dimAll ? (involved ? 0.55 : 0.07) : 0.38,
        lineCap: 'round', smoothFactor: 1.5,
      });
      line.bindTooltip(
        () => buildTooltipEl([
          { text: `${COUNTRY_NAMES[l.a]} (HQ) → ${COUNTRY_NAMES[l.b]} (HQ)`, bold: true },
          { text: l.top.join(' · '), size: '12px' },
          { text: l.ex.join(' · '), color: C.faint, size: '11.5px' },
          { text: 'modeled supplier-revenue relationship weight — sample coverage only, not measured bilateral trade', color: C.faint, size: '11px' },
        ]),
        { className: 'sscim-tip', sticky: true }
      );
      line.addTo(g);
    });

    Object.entries(countries).forEach(([id, c]) => {
      const e = enc[id] || {};
      const col = e.color || C.faint;
      const active = hl.c.has(id);
      const isSel = sel.type === 'country' && sel.id === id;
      const r = countryRadius(e);
      const rc = coreRadius(r);
      const opDelta = c.operational - (countriesBase[id]?.operational ?? c.operational);

      const halo = L.circleMarker(COUNTRY_POS[id], {
        radius: r, color: col, weight: active ? 1.5 : 1, fillColor: col,
        fillOpacity: dimAll && !active ? 0.05 : 0.14, opacity: active ? 0.9 : dimAll ? 0.12 : 0.35,
      }).addTo(g);
      const core = L.circleMarker(COUNTRY_POS[id], {
        radius: rc, color: '#101214', weight: 2, fillColor: col,
        fillOpacity: dimAll && !active ? 0.35 : 1, opacity: dimAll && !active ? 0.5 : 1,
      }).addTo(g);
      coreByCountry.current[id] = core;

      // Selected-country outline — independent of the marker color (§5).
      if (isSel) {
        L.circleMarker(COUNTRY_POS[id], {
          radius: r + 4, color: C.text, weight: 2, fill: false, opacity: 0.95,
        }).addTo(g);
      }

      // Rich hover tooltip (kept on the core layer).
      const tipLines = [
        { text: COUNTRY_NAMES[id], bold: true },
        { text: `structural vulnerability ${c.structural.toFixed(1)} ${riskLabel(c.structural)}`, color: C.dim, size: '12px' },
        { text: `operational impact ${fmtSigned(c.operational)}`, color: C.faint, size: '12px' },
      ];
      if (lens === 'share' && sel.type === 'stage') {
        const share = STAGE_BY_ID[sel.id]?.shares?.[id] ?? 0;
        tipLines.push({ text: `share of ${STAGE_BY_ID[sel.id]?.name}: ${pct(share)}`, color: C.dim, size: '12px' });
      }
      if (scenarioActive && Math.abs(opDelta) > 0.02) {
        tipLines.push({ text: `scenario Δ ${fmtSigned(opDelta)} vs baseline`, color: C.dim, size: '12px' });
      }
      core.bindTooltip(() => buildTooltipEl(tipLines), { className: 'sscim-tip', direction: 'top', offset: [0, -rc - 4] });

      const hqCompanies = COMPANIES.filter((co) => co.country === id);
      core.bindPopup(() => buildCountryPopupEl({
        flag: flagEmoji(id), name: COUNTRY_NAMES[id],
        intro: introForCountry(id, { COUNTRY_NAMES, STAGE_BY_ID, COMPANIES }, model),
        companies: hqCompanies, colors: C,
        onSelectCompany: (cid) => selectRef.current({ type: 'company', id: cid }),
      }), { className: 'sscim-tip', maxWidth: 280 });

      // A click inspects the country and opens its popup. (Shift-click used to
      // mark a scenario shock source; scenario authoring is gone — the map is
      // a live read, and hypotheses come from the hazard tool alone.)
      const go = () => {
        selectRef.current({ type: 'country', id }, { fly: false });
        core.openPopup();
      };
      halo.on('click', go); core.on('click', go);
      // Hovering a country lights its related industry stages (§5) via shared state.
      const onOver = () => hoverRef.current({ type: 'country', id });
      const onOut = () => clearHoverRef.current();
      halo.on('mouseover', onOver); core.on('mouseover', onOver);
      halo.on('mouseout', onOut); core.on('mouseout', onOut);
    });
  }, [model, lens, sel.type, sel.id, hl, scenarioActive]);

  /* ---- country labels ---------------------------------------------------
     Labels are placed, not stamped. Every label used to hang below its dot,
     so the four countries that matter most to this industry — China, South
     Korea, Japan and Taiwan, all within a few hundred pixels — printed on
     top of each other at world zoom. Now each label tries below, right,
     left and above its dot, in order of importance, and takes the first
     place that does not cover another label, another country's dot or a
     group marker; a label with nowhere to go is left off, and the country
     is still named in its hover tooltip and in the list under the map.

     Its own layer and its own effect, keyed on zoom: placement is a
     screen-space question, and the country markers should not be torn
     down (closing an open popup) every time the reader zooms. */
  useEffect(() => {
    const g = labelLayerRef.current;
    const map = mapRef.current;
    if (!g || !map) return;
    g.clearLayers();
    const { enc } = mapEncoding({ lens, model, engine, data, selected: sel });
    const ids = Object.keys(model.countriesActive).filter((id) => COUNTRY_POS[id]);
    // Container pixels, so a label can also be kept inside the map's edges.
    const project = typeof map.latLngToContainerPoint === 'function' ? (ll) => map.latLngToContainerPoint(ll) : null;
    const size = project && typeof map.getSize === 'function' ? map.getSize() : null;
    const outside = (b) => Boolean(size) && (b.x0 < 4 || b.y0 < 4 || b.x1 > size.x - 4 || b.y1 > size.y - 4);
    /* Two kinds of obstacle. HARD: another label, or a group marker's
       count — covering either loses information. SOFT: a country's dot,
       which a label may sit over when there is nowhere better, because
       the dot is still named in its tooltip and in the list. */
    const hard = [], soft = [];
    const hits = (list, b) => list.reduce((n, p) => n + (b.x0 < p.x1 && b.x1 > p.x0 && b.y0 < p.y1 && b.y1 > p.y0 ? 1 : 0), 0);
    if (project) {
      ids.forEach((id) => {
        const p = project(COUNTRY_POS[id]);
        const rc = coreRadius(countryRadius(enc[id] || {})) + 1;
        soft.push({ x0: p.x - rc, x1: p.x + rc, y0: p.y - rc, y1: p.y + rc });
      });
      clusters.filter((c) => c.kind === 'cluster').forEach((c) => {
        const p = project([c.lat, c.lng]);
        const h = Math.round(19 + Math.min(9, Math.log2(c.count) * 3)) / 2;
        hard.push({ x0: p.x - h, x1: p.x + h, y0: p.y - h, y1: p.y + h });
      });
    }
    const isSelCountry = (id) => sel.type === 'country' && sel.id === id;
    ids
      .map((id) => ({ id, e: enc[id] || {} }))
      .filter(({ id, e }) => isSelCountry(id) || (e.sizeFactor ?? 0) > 0.35 || (e.badge && lens === 'share' && e.value > 0.25))
      .sort((a, b) => Number(isSelCountry(b.id)) - Number(isSelCountry(a.id)) || (b.e.sizeFactor ?? 0) - (a.e.sizeFactor ?? 0))
      .forEach(({ id, e }) => {
        const name = COUNTRY_NAMES[id];
        const h = 22;
        const gap = coreRadius(countryRadius(e)) + 5;
        const d = gap * 0.75;
        /* Two versions of the label — with its value, then the name alone
           (the value is in the tooltip) — each tried at eight places:
           below, right, left, above, then the diagonals. The first version
           that has a place wins. */
        const variants = e.badge ? [e.badge, ''] : [''];
        let at = null, value = variants[0];
        for (const v of variants) {
          const w = Math.ceil(textWidth(name, 12, 600) + (v ? textWidth(v, 12) * 1.15 + 6 : 0) + 14);
          const spots = [
            [0, gap + h / 2], [gap + w / 2, 0], [-(gap + w / 2), 0], [0, -(gap + h / 2)],
            [d + w / 2, d + h / 2], [d + w / 2, -(d + h / 2)], [-(d + w / 2), d + h / 2], [-(d + w / 2), -(d + h / 2)],
          ];
          if (!project) { at = spots[0]; value = v; break; }
          const p = project(COUNTRY_POS[id]);
          const boxOf = ([ox, oy]) => ({ x0: p.x + ox - w / 2, x1: p.x + ox + w / 2, y0: p.y + oy - h / 2, y1: p.y + oy + h / 2 });
          // Clear of every label, group marker and map edge, covering the
          // fewest country dots; ties go to the earlier place.
          const best = spots.map((o, i) => ({ o, i, h: hits(hard, boxOf(o)) + (outside(boxOf(o)) ? 1 : 0), s: hits(soft, boxOf(o)) }))
            .filter((c) => c.h === 0)
            .sort((x, y) => x.s - y.s || x.i - y.i)[0];
          if (best) { at = best.o; value = v; hard.push(boxOf(at)); break; }
          if (isSelCountry(id) && v === variants[variants.length - 1]) { at = spots[0]; value = v; hard.push(boxOf(at)); }
        }
        if (!at) return;
        const el = document.createElement('span');
        el.className = 'sscim-label-in';
        const n = document.createElement('span');
        n.textContent = name;
        el.appendChild(n);
        if (value) {
          const v = document.createElement('span');
          v.className = 'sscim-label-val';
          v.textContent = value;
          el.appendChild(v);
        }
        g.addLayer(L.tooltip({
          permanent: true, direction: 'center', offset: at, interactive: false,
          className: isSelCountry(id) ? 'sscim-label is-selected' : 'sscim-label',
        }).setLatLng(COUNTRY_POS[id]).setContent(el));
      });
  }, [model, lens, sel.type, sel.id, zoom, viewTick, clusters, COUNTRY_POS, COUNTRY_NAMES]);

  /* ---- site layer -------------------------------------------------------
     One marker per modeled plant — or, where plants overlap at this zoom, one
     COUNT marker standing for the group (engine/facilityCluster.js). Real
     semiconductor geography is extremely clustered: eight sites inside the
     Hsinchu Science Park land on the same pixels at country zoom, and a pile
     of overlapping glyphs hides seven of them while looking like one. A count
     you can click open is the honest version of that.

     On its OWN overlay group so zooming or moving the hazard never rebuilds
     the country markers above. Colour is the current operational field at the
     stages the site feeds — the same signed field the country markers use —
     so a recovery reads green here exactly as it does there. */
  useEffect(() => {
    const g = siteLayerRef.current;
    if (!g) return;
    g.clearLayers();
    if (!sitesVisible) return;

    const field = model.activeField || {};
    const watchedSites = new Set(watched.filter((w) => w.type === 'facility').map((w) => w.id));

    /* Draw the groups first, then fall through to the per-plant renderer for
       anything that stayed a singleton. */
    clusters.filter((c) => c.kind === 'cluster').forEach((c) => {
      const size = Math.round(19 + Math.min(9, Math.log2(c.count) * 3));
      const anyInside = c.members.some((m) => insideIds.has(m.id));
      const anyPinned = sel.type === 'facility' && c.members.some((m) => m.id === sel.id);

      const marker = L.marker([c.lat, c.lng], {
        icon: L.divIcon({
          className: 'sscim-site sscim-cluster',
          html: clusterIconHtml({ count: c.count, impact: c.state, size, selected: anyPinned, inHazard: anyInside }),
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        }),
        keyboard: false,
        zIndexOffset: 300,
      }).addTo(g);

      const byKind = c.members.reduce((acc, m) => { acc[m.kind] = (acc[m.kind] || 0) + 1; return acc; }, {});
      marker.bindTooltip(
        () => buildTooltipEl([
          { text: clusterLabel(c, { COMPANY_BY_ID }), bold: true },
          { text: Object.entries(byKind).map(([k, n]) => `${n} ${KIND_LABEL[k] || k}`).join(' · '), color: C.dim, size: '12px' },
          { text: c.members.slice(0, 4).map((m) => m.name).join(' · ') + (c.count > 4 ? ` · +${c.count - 4} more` : ''), color: C.dim, size: '12px' },
          { text: `grouped because they are within ${Math.round(clusterRadiusKm(c.lat, zoom))} km at this zoom — click to open`, color: C.faint, size: '11px' },
        ]),
        { className: 'sscim-tip', direction: 'top', offset: [0, -size / 2 - 2] },
      );

      /* Clicking opens the group rather than selecting it: zoom to the bounds
         that contain every member, which is the only action that can actually
         reveal what the count is standing in for. */
      marker.on('click', () => {
        const map = mapRef.current;
        if (!map) return;
        const [[lat0, lng0], [lat1, lng1]] = c.bounds;
        const centre = [(lat0 + lat1) / 2, (lng0 + lng1) / 2];

        /* Every click must make progress. fitBounds alone does not: a group
           whose members already fit the current viewport resolves to the zoom
           you are on, so the map does not move and the marker looks broken —
           which is exactly what "click one to open it" promises it will not
           do. Take the tighter of "what the bounds need" and "two levels in",
           and never less than one level. */
        const fitZoom = (lat0 === lat1 && lng0 === lng1)
          ? map.getMaxZoom()
          : map.getBoundsZoom(c.bounds, false, [40, 40]);
        const target = Math.min(map.getMaxZoom(), Math.max(map.getZoom() + 2, fitZoom));
        map.setView(centre, target, { animate: true });
      });
    });

    clusters.filter((c) => c.kind === 'site').map((c) => c.facility).forEach((f) => {
      const impact = facilityImpact(f, field);
      const live = siteWeight(f) > 0;
      const inside = insideIds.has(f.id);
      const pinned = sel.type === 'facility' && sel.id === f.id;
      const tracked = watchedSites.has(f.id);
      /* Size carries significance gently — the ordinal is a judgement, and a
         5 at three times the area of a 2 would read as a measurement — and is
         then scaled by zoom so the same layer works as a world distribution
         and as a regional plant map. Shape carries function, colour carries
         state; see utils/facilityIcon.js for why those two were split. */
      const size = Math.round((11 + 1.8 * (f.scale ?? 1)) * siteZoomScale(zoom));

      const marker = L.marker([f.lat, f.lng], {
        icon: L.divIcon({
          className: tracked ? 'sscim-site sscim-site-tracked' : 'sscim-site',
          html: facilityIconHtml({ kind: f.kind, impact, live, size, selected: pinned, inHazard: inside }),
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
        }),
        keyboard: false,
        zIndexOffset: pinned ? 600 : inside ? 400 : tracked ? 200 : 0,
      }).addTo(g);

      const stageNames = (f.stages || []).map((sid) => STAGE_BY_ID[sid]?.name || sid);
      marker.bindTooltip(
        () => buildTooltipEl([
          { text: f.name, bold: true },
          { text: `${KIND_LABEL[f.kind] || f.kind} · ${COMPANY_BY_ID[f.company]?.name || f.company}`, color: C.dim, size: '12px' },
          { text: f.output || '', color: C.dim, size: '12px' },
          { text: stageNames.join(' · '), color: C.faint, size: '11.5px' },
          tracked ? { text: '★ on your watchlist', color: C.amber, size: '11.5px' } : null,
        ].filter(Boolean)),
        { className: 'sscim-tip', direction: 'top', offset: [0, -size / 2 - 2] },
      );

      const conn = facilityConnectivity(FACILITY_NETWORK, f.id);
      marker.bindPopup(() => buildFacilityPopupEl({
        facility: f,
        operatorName: COMPANY_BY_ID[f.company]?.name || f.company,
        stageNames,
        impactLine: facilityImpactLine(impact),
        shareLines: [
          ...(f.stages || []).map((sid) => {
            const share = FACILITY_LAYER.shareOfStage(f, sid);
            return `${Math.round(share * 100)}% of modeled ${STAGE_BY_ID[sid]?.name || sid} sites`;
          }),
          conn.degree ? `${conn.degree} modeled site-to-site link${conn.degree === 1 ? '' : 's'}` : null,
        ].filter(Boolean),
        colors: C,
        tracked,
        onSelectCompany: (cid) => selectRef.current({ type: 'company', id: cid }),
        onOpenProfile: (site) => selectRef.current({ type: 'facility', id: site.id }, { fly: false }),
        onToggleTrack: (site) => toggleWatchRef.current({ type: 'facility', id: site.id }),
      }), { className: 'sscim-tip', maxWidth: 300 });

      // Clicking a plant pins it everywhere, which is what opens its profile
      // panel; the popup stays as the on-map summary.
      marker.on('click', () => {
        selectRef.current({ type: 'facility', id: f.id }, { fly: false });
        marker.openPopup();
      });
    });
  }, [clusters, sitesVisible, zoom, model.activeField, insideIds, sel.type, sel.id, watched, FACILITY_LAYER, FACILITY_NETWORK, STAGE_BY_ID, COMPANY_BY_ID]);

  /* ---- site-to-site network --------------------------------------------
     Modeled links, not shipment routes (engine/facilityNetwork.js). Drawn on
     their own group beneath the markers, and only when the site layer is
     showing — links between markers you cannot see are noise. When a site is
     pinned, only its own links are drawn, which is the difference between a
     hairball and an answer. */
  useEffect(() => {
    const g = siteNetLayerRef.current;
    if (!g) return;
    g.clearLayers();
    if (!linksOn || !sitesVisible || !FACILITY_NETWORK) return;

    const pinned = sel.type === 'facility' ? sel.id : null;
    // Pinned: every link that touches this site. Unpinned: the capped set,
    // because 800 lines over a world map is a texture, not a network.
    const links = pinned
      ? [...(FACILITY_NETWORK.linksByFacility[pinned]?.outbound || []),
         ...(FACILITY_NETWORK.linksByFacility[pinned]?.inbound || [])]
      : FACILITY_NETWORK.displayLinks;
    const maxW = links.reduce((m, l) => Math.max(m, l.weight), 1e-9);

    links.forEach((l) => {
      const a = FACILITY_LAYER.FACILITY_BY_ID[l.from];
      const b = FACILITY_LAYER.FACILITY_BY_ID[l.to];
      if (!a || !b) return;
      const rel = l.weight / maxW;
      const line = L.polyline([[a.lat, a.lng], [b.lat, b.lng]], {
        color: pinned ? C.copper : C.copperDim,
        weight: 0.4 + 2.2 * rel,
        opacity: pinned ? 0.85 : 0.16 + 0.5 * rel,
        // A service relationship (the invoice and the die move opposite ways,
        // as with an OSAT packaging a fabless firm's silicon) is dashed, so
        // the two kinds of link are never read as the same thing.
        dashArray: l.flow === 'service' ? '3 5' : null,
        interactive: true,
      }).addTo(g);
      line.bindTooltip(
        () => buildTooltipEl([
          { text: `${a.name} → ${b.name}`, bold: true },
          { text: l.flow === 'service'
            ? `${STAGE_BY_ID[l.toStage]?.name || l.toStage} → ${STAGE_BY_ID[l.fromStage]?.name || l.fromStage} (service relationship: the die flows toward the supplier and back)`
            : `${STAGE_BY_ID[l.fromStage]?.name || l.fromStage} → ${STAGE_BY_ID[l.toStage]?.name || l.toStage}`, color: C.dim, size: '12px' },
          { text: `${COMPANY_BY_ID[l.fromCompany]?.name || l.fromCompany} → ${COMPANY_BY_ID[l.toCompany]?.name || l.toCompany} · supplier-revenue share ${Math.round(l.companyShare * 100)}%`, color: C.dim, size: '12px' },
          { text: `modeled link weight ${l.weight.toFixed(4)}`, color: C.faint, size: '11.5px' },
          { text: 'modeled site-to-site link — company revenue share × site shares × input-dependence prior. Not a shipment route.', color: C.faint, size: '11px' },
        ]),
        { className: 'sscim-tip', sticky: true },
      );
    });
  }, [linksOn, sitesVisible, FACILITY_NETWORK, FACILITY_LAYER, sel.type, sel.id, STAGE_BY_ID, COMPANY_BY_ID]);

  const previousGeometry = useRef(null);
  useEffect(() => {
    const g = hazardLayerRef.current;
    if (!g) return;
    const { center, bands, radiusKm, earthquake } = footprint || {};
    const geometry = JSON.stringify([center, radiusKm, earthquake?.mw, earthquake?.depth, earthquake?.record?.id]);
    if (previousGeometry.current === geometry) return;
    previousGeometry.current = geometry;
    g.clearLayers();
    if (!footprint) return;
    const point = [center.lat, center.lng];
    if (earthquake?.map) {
      for (const line of earthquake.map.lines) {
        const band = bands.find(b => b.min === line.properties.value);
        L.geoJSON(line, { interactive: false, style: { weight: 2, color: band.color, className: 'shaking-contour' } }).addTo(g);
      }
    }
    const rings = earthquake?.map ? [] : bands || [{ radiusKm, color: C.amber }];
    for (const ring of [...rings].reverse()) {
      L.circle(point, {
        radius: ring.radiusKm * 1000, color: ring.color, weight: 2,
        dashArray: ring.capped || !bands ? '5 6' : undefined, fillOpacity: 0.09,
        interactive: false, className: 'hazard-ring',
      }).addTo(g);
    }
    L.circleMarker(point, {
      radius: 5, color: C.amber, weight: 2, fillOpacity: 0.9, interactive: false,
    }).addTo(g);
    if (earthquake) {
      autoViewRef.current = false;
      mapRef.current.fitBounds(L.latLng(point).toBounds(Math.max(10, radiusKm) * 2000),
        { padding: [20, 20], maxZoom: 11, animate: false });
    }
  }, [footprint]);

  const { legend } = mapEncoding({ lens, model, engine, data, selected: sel });
  const lg = legendFor(lens, legend);

  /* One toggle style for the three layer controls: a pill with an icon and
     a word, filled when on. Hazard keeps amber, because placing one is the
     only hypothetical this map will state. */
  const toggle = (on, tone = C.copper) => ({
    display: 'inline-flex', alignItems: 'center', gap: 6,
    fontSize: 13, padding: '0 12px', minHeight: 32, borderRadius: 8, fontFamily: 'inherit', cursor: 'pointer',
    background: on ? tone : 'transparent', color: on ? '#101214' : C.dim,
    border: 'none', fontWeight: on ? 650 : 500,
    boxShadow: on ? '0 1px 2px rgba(0,0,0,.3), inset 0 1px 0 rgba(255,255,255,.2)' : 'none',
  });
  const resize = (h) => { setMapHeight(h); setTimeout(() => { const m = mapRef.current; if (m && typeof m.invalidateSize === 'function') m.invalidateSize(); }, 0); };
  const status = hazardMode ? null
    : footprint?.earthquake ? `${quakeLabel(footprint.earthquake)} · ${footprint.hits.length} sites in screen`
    : sitesVisible ? `${FACILITY_LAYER.FACILITIES.length} plants${
      groupedCount ? ` · ${groupedCount} group${groupedCount === 1 ? '' : 's'} within ~${Math.round(clusterRadiusKm(24, zoom))} km — click one to open it` : ''
    }${linksOn
      ? sel.type === 'facility'
        ? ' · showing every link of the pinned plant'
        : ` · drawing the strongest ${FACILITY_NETWORK?.stats.shown ?? 0} of ${FACILITY_NETWORK?.stats.built ?? 0} modeled links — pin a plant for all of its own`
      : ''}` : '';

  return (
    <div style={{ padding: 14 }}>
      <div className="map-tools" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
        {/* In the desktop frame this row is the card's header: the map's
            name, then what it is shaded by. */}
        {shell ? (
          <h2 style={{ fontSize: 14, fontWeight: 650, color: C.text, margin: 0, marginRight: 4, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 8, background: 'rgba(127,163,216,.14)', color: C.copper }}>
              <Icon name="map" size={15} />
            </span>
            World map
            <span style={{ fontSize: 12, fontWeight: 500, color: C.faint }}>· {legend.title}</span>
          </h2>
        ) : (
          <h3 style={{ fontSize: 14, fontWeight: 650, color: C.text, margin: 0, marginRight: 4 }}>
            {legend.title}
          </h3>
        )}
        <div role="group" aria-label="Map layers" style={{ display: 'inline-flex', gap: 2, padding: 3, background: C.panel2, border: `1px solid ${C.line}`, borderRadius: 10 }}>
          <button type="button" onClick={() => setSitesOn((v) => !v)} aria-pressed={sitesOn}
            title={`Show the ${FACILITY_LAYER.FACILITIES.length} modeled plants. Drawn at every zoom; markers grow as you zoom in.`}
            className="ui-button" style={toggle(sitesOn)}>
            <Icon name="pin" size={14} />Sites
          </button>
          <button type="button" onClick={() => setLinksOn((v) => !v)} aria-pressed={linksOn}
            title="Draw the modeled site-to-site links. Pin a plant to see only its own links."
            className="ui-button" style={toggle(linksOn, C.copperDim)}>
            <Icon name="link" size={14} />Links
          </button>
          <button type="button" onClick={() => { setQuakeOpen(false); setHazardMode((v) => v !== true); }} aria-pressed={hazardMode === true}
            title="Click the map to place a hazard epicentre and see which plants fall inside the radius"
            className="ui-button" style={toggle(hazardMode === true, C.amber)}>
            <Icon name="target" size={14} />Hazard
          </button>
        </div>

        <button type="button" className="ui-button" aria-pressed={quakeOpen}
          style={{ ...toggle(quakeOpen, C.amber), border: '1px solid ' + C.amber }}
          onClick={() => { setHazardMode(false); setQuakeOpen(v => !v); }}>
          Earthquake
        </button>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, color: C.faint }}>Map height</span>
          <div role="radiogroup" aria-label="Map height" style={{ display: 'inline-flex', gap: 2, padding: 3, background: C.panel2, border: `1px solid ${C.line}`, borderRadius: 10 }}>
            {HEIGHTS.map(([k, h, name]) => (
              <button key={k} type="button" role="radio" aria-checked={mapHeight === h} aria-label={`${name} map, ${h} pixels`} title={`${name} · ${h}px`}
                onClick={() => resize(h)} className="ui-button"
                style={{ ...toggle(mapHeight === h), padding: '0 10px', minHeight: 28 }}>{k}</button>
            ))}
          </div>
          <button type="button" onClick={() => setFull((v) => !v)} aria-pressed={full} className="ui-button"
            aria-label={full ? 'Exit full screen map' : 'Show the map full screen'} title={full ? 'Exit full screen (Esc)' : 'Full screen'}
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 34, height: 34, borderRadius: 8, background: C.panel, border: `1px solid ${C.line}`, color: C.dim, cursor: 'pointer' }}>
            <Icon name={full ? 'minimize' : 'maximize'} size={15} />
          </button>
        </div>
      </div>

      {quakeOpen && <EarthquakeForm screen={screen} onRun={runQuake}
        onPick={setHazardMode} onClose={() => { setQuakeOpen(false); setHazardMode(false); }} />}
      <div className={`map-shell${full ? ' full' : ''}`} style={{ position: 'relative' }}>
        <div ref={divRef} className="sscim-map" style={{ height: mapHeight, borderRadius: 12, border: `1px solid ${C.line}`, transition: 'height .2s ease' }} />

        {/* What the map is showing, on the map, where the eye already is. */}
        {status && (
          <div className="map-float" style={{ top: 10, left: 10, maxWidth: 'calc(100% - 80px)', padding: '5px 10px', fontSize: 12, color: C.dim, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Icon name="info" size={13} />
            <span>{status}</span>
          </div>
        )}
        {hazardMode && (
          <div className="map-float" role="status" style={{ top: 10, left: '50%', transform: 'translateX(-50%)', padding: '7px 12px', fontSize: 13, color: C.amber, borderColor: C.amber, display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <Icon name="target" size={15} />
            Tap the map to place the epicentre
            <button type="button" onClick={() => setHazardMode(false)} className="ui-button" aria-label="Cancel placing a hazard"
              style={{ display: 'inline-flex', background: 'transparent', border: 'none', color: C.amber, cursor: 'pointer', padding: 2, borderRadius: 6 }}>
              <Icon name="x" size={14} />
            </button>
          </div>
        )}
        {full && (
          <button type="button" className="map-float ui-button" onClick={() => setFull(false)}
            aria-label="Exit full screen map" title="Exit full screen (Esc)"
            style={{ top: 10, right: 50, height: 32, display: 'flex', alignItems: 'center', gap: 6, color: C.text, cursor: 'pointer', padding: '0 10px', fontSize: 12, fontFamily: 'inherit' }}>
            <Icon name="minimize" size={14} />Exit full screen
          </button>
        )}
        <button type="button" className="map-float ui-button" onClick={() => refitWorld(true)}
          aria-label="Reset the map to the world view" title="Reset view"
          style={{ top: 10, right: 10, width: 32, height: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', color: C.text, cursor: 'pointer', padding: 0 }}>
          <Icon name="globe" size={16} />
        </button>
        {/* The colour scale stays on the map, because it is needed to read
            the map at all. */}
        <div className="map-float" style={{ left: 10, bottom: 10, padding: '6px 10px', display: 'flex', gap: 10, flexWrap: 'wrap', fontSize: 12, color: C.dim, maxWidth: 'calc(100% - 95px)' }}>
          {(footprint?.bands ? footprint.bands.map(b => ['MMI ' + b.label, b.color]) : lg.items).map(([label, col]) => (
            <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 4, background: col, display: 'inline-block' }} />{label}
            </span>
          ))}
        </div>
        {tileStatus === 'failed' && (
          <div className="mono map-float" style={{ top: 48, left: 10, borderColor: C.amber, color: C.amber, padding: '6px 10px', fontSize: 12, maxWidth: 280, lineHeight: 1.5 }}>
            Map tiles blocked in this preview. Nodes & links remain interactive — deploy the HTML to any host to see the full basemap.
          </div>
        )}
      </div>
      <p style={{ margin: '8px 2px 0', fontSize: 12, color: C.faint, lineHeight: 1.55 }}>{footprint?.earthquake?.map ? 'USGS ShakeMap contours show estimated MMI. ' : footprint?.bands && 'Rings show estimated shaking. A dashed edge marks the distance limit. '}{lg.note}</p>

      {/* THE WALL OF SMALL PRINT, NOW OPT-IN. Three lines of 8.5-9.5px text
          sat permanently under every map: a shouted shape-key heading, seven
          glyph definitions, four colour definitions, and three ring rules —
          more characters than the map had labels, none of it readable at a
          glance, and all of it demanded before a reader had asked a
          question. It is the same content, disclosed on request, at a size
          that can actually be read. The colour scale above stays visible,
          because that one is needed to read the map at all. */}
      {sitesVisible && (
        <Disclosure summary="What the plant symbols mean" style={{ marginTop: 8 }}>
          <p style={{ margin: '0 0 8px', fontSize: 13, color: C.dim }}>
            A plant's <b style={{ color: C.text }}>shape</b> is its function in the chain.
            Its <b style={{ color: C.text }}>colour</b> is the live effect currently modelled on it.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 8 }}>
            {facilityLegendItems(14).map((it) => (
              <span key={it.kind} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, color: C.dim }}>
                <span aria-hidden style={{ display: 'inline-flex' }} dangerouslySetInnerHTML={{ __html: it.html }} />
                {it.label}
              </span>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 13, color: C.dim, marginBottom: 8 }}>
            <span style={{ color: IDLE_COLOR }}>● Quiet</span>
            <span style={{ color: C.amber }}>● Moderate</span>
            <span style={{ color: C.red }}>● Adverse</span>
            <span style={{ color: C.green }}>● Mitigating</span>
          </div>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: C.faint, lineHeight: 1.6 }}>
            <li>A hollow marker has no output to lose — under construction, or idle.</li>
            <li>A white ring means the plant is pinned.</li>
            <li>An amber ring means it falls inside the hazard radius.</li>
          </ul>
        </Disclosure>
      )}

      {footprint && (
        <HazardPanel footprint={footprint} severity={severity} setSeverity={setSeverity} radiusKm={footprint.radiusKm} onApplyHazard={onApplyHazard}
          onQuakeChange={patch => onScreenChange({ ...screen, earthquake: { ...screen.earthquake, ...patch } })}
          onRadiusChange={radiusKm => onScreenChange({ ...screen, radiusKm })}
          onClear={() => { onScreenChange(null); setHazardMode(false); setQuakeOpen(false); }} />
      )}
      {countries && <CountryList model={model} />}
    </div>
  );
}
