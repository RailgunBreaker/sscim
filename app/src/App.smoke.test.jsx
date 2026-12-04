// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act } from 'react-dom/test-utils';
import { createRoot } from 'react-dom/client';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

/* Runtime smoke test: mounts the whole dashboard against the static
   snapshot (Leaflet mocked, no network) to catch mount-time crashes in the
   interaction-controller wiring — lens bar, scenario sync, Layer-3 routing,
   OsmMap/FlowGraph/CountryList — that unit tests and the build don't
   exercise. Not a visual test; it asserts the tree renders and the lens
   control is present. */

/* Records what the map was asked to draw. vi.hoisted because vi.mock is
   hoisted above the imports, so a plain const would not exist yet. */
const calls = vi.hoisted(() => ({ divIcon: [], marker: [] }));

// Minimal chainable Leaflet stub — every method used by OsmMap is a no-op.
vi.mock('leaflet', () => {
  const chain = () => layer;
  const layer = {
    addTo: chain, on: chain, bindTooltip: chain, bindPopup: chain,
    openPopup: chain, setLatLng: chain, setContent: chain, remove: chain,
    addLayer: chain, clearLayers: chain, removeLayer: chain,
  };
  const map = {
    addTo: chain, on: chain, remove: () => {}, flyTo: () => {},
    getZoom: () => 2, removeLayer: () => {},
  };
  const L = {
    map: () => map,
    tileLayer: () => layer,
    layerGroup: () => layer,
    circleMarker: () => layer,
    circle: () => layer,
    /* divIcon was missing here for as long as the site layer existed, and the
       suite stayed green: markers were gated behind zoom 4, the mocked map
       reports zoom 2, so the facility-marker path never ran in a test. The
       gate is gone and this mount now genuinely exercises it. */
    divIcon: (opts) => { calls.divIcon.push(opts); return {}; },
    polyline: () => layer,
    tooltip: () => layer,
    marker: (...a) => { calls.marker.push(a); return layer; },
    control: { zoom: () => ({ addTo: () => {} }) },
  };
  return { default: L, ...L };
});
vi.mock('leaflet/dist/leaflet.css', () => ({}));

import App from './App.jsx';
import snapshotBundle from './data/vault-snapshot.json';

const snapshot = { FACILITIES: snapshotBundle.facilities || [] };

beforeEach(() => {
  // Force the VaultProvider fetch to fail so it falls back to the bundled
  // static snapshot (the GitHub Pages path).
  global.fetch = vi.fn(() => Promise.reject(new Error('offline')));
  calls.divIcon.length = 0;
  calls.marker.length = 0;
  // jsdom lacks matchMedia (used by the responsive layout effect).
  if (!window.matchMedia) {
    window.matchMedia = (q) => ({ matches: true, media: q, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {} });
  }
});

async function flush(ms = 0) {
  await act(async () => { await new Promise((r) => setTimeout(r, ms)); });
}

describe('App smoke (static snapshot, Leaflet mocked)', () => {
  it('mounts the dashboard without throwing and shows the lens control', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => { root.render(<App />); });
    // let the snapshot fallback resolve and effects run
    await flush(0);
    await flush(0);

    const text = container.textContent || '';
    // The workspace bar and research-language footer should render once the
    // vault is ready (snapshot fallback). The lens group used to be labelled
    // "LENS" in 9px caps; it is now "Shading", subordinate to the workspace
    // control rather than a peer of it.
    expect(text).toContain('Shading');
    expect(text).toContain('Map');
    expect(text).toContain('Facilities');
    /* The Network workspace is gone: the documented supplier network is
       a section of the company profile now, so there is no page-level
       control for it to compete with Map and Facilities. */
    expect(text).not.toContain('Side by side');
    expect(text.toUpperCase()).toContain('SSCIM INTELLIGENCE');

    /* The header carried a hand-written build label reading
       "v4 · OSM MAP · COMPANY SPREAD" — two model versions and one
       application version out of date. It must not come back. */
    expect(text).not.toContain('OSM MAP · COMPANY SPREAD');
    expect(text).not.toContain('v4 ·');

    /* Primary actions are named, not decorated. */
    expect(text).not.toContain('GP Briefing');
    expect(text).not.toContain('? Guide');
    expect(text).toContain('Generate briefing');
    expect(text).toContain('Help');

    /* Internal architecture stays in the developer documentation. */
    expect(text).not.toContain('LAYER 1');
    expect(text).not.toContain('LAYER 2');
    expect(text).not.toContain('LAYER 3');

    await act(async () => { root.unmount(); });
    container.remove();
  });

  /* The site layer was invisible on load for its whole first life: markers
     were gated behind zoom 4 and the map opens at zoom 2, so the honest
     reading of the default view was "this project models no facilities". The
     mocked map still reports zoom 2 — so if this ever draws nothing, the gate
     is back.

     Deliberately NOT one marker per facility any more: overlapping plants are
     grouped into count markers at low zoom (engine/facilityCluster.js), and
     the guarantee that grouping loses nothing is asserted there, against the
     clustering itself, rather than inferred from a render count here. */
  it('draws the site layer at the default world zoom, grouped rather than hidden', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => { root.render(<App />); });
    await flush(0);
    await flush(0);

    const { FACILITIES } = snapshot;
    expect(FACILITIES.length).toBeGreaterThan(200);

    // Something is drawn...
    expect(calls.marker.length).toBeGreaterThan(0);
    expect(calls.divIcon.length).toBe(calls.marker.length);
    // ...and at world zoom it is grouped, not one glyph per plant.
    expect(calls.marker.length).toBeLessThan(FACILITIES.length);

    // Every icon carries real geometry rather than being an empty box.
    calls.divIcon.forEach((opts) => {
      expect(opts.html).toContain('<svg');
      expect(opts.iconSize[0]).toBeGreaterThan(3);
    });

    // At least one is a count marker standing in for a group.
    expect(calls.divIcon.some((o) => o.className.includes('sscim-cluster'))).toBe(true);

    await act(async () => { root.unmount(); });
    container.remove();
  });

  it('renders the decade history panel with per-event index attribution', async () => {
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => { root.render(<App />); });
    await flush(0);
    await flush(0);

    // Switch the Layer-3 feed to the HISTORY tab. It replays a decade of the
    // index and attributes every event, so a mount-time crash or a divide-by-
    // zero in the analysis would only ever show up here.
    //
    // On a desktop width the feed is a view of its own, opened from the
    // navigation rail, so the reader's first step is the rail.
    const intelView = [...container.querySelectorAll('nav[aria-label="Dashboard views"] button')]
      .find((b) => (b.textContent || '').trim() === 'Intelligence');
    expect(intelView).toBeTruthy();
    await act(async () => { intelView.click(); });
    await flush(0);
    expect(intelView.getAttribute('aria-current')).toBe('page');

    const historyTab = [...container.querySelectorAll('button')].find((b) => (b.textContent || '').trim() === 'History');
    expect(historyTab).toBeTruthy();
    /* A tab is a tab, not a styled div: the roving-tabindex contract has to
       survive the restyling. */
    expect(historyTab.getAttribute('role')).toBe('tab');
    await act(async () => { historyTab.click(); });
    await flush(0);

    const text = container.textContent || '';
    expect(text).toContain('Ten-year replay');
    expect(text).toContain('Events by impact');
    // The year table should cover more than a single year of history.
    expect(text).toContain('By year');
    expect(text).toMatch(/20(1[6-9]|2[0-6])/);

    await act(async () => { root.unmount(); });
    container.remove();
  });

  it('opens the map for an old network link, and gives a company its own URL', async () => {
    /* Two things at once, because they are the same change. A link from
       before the merge asked for a workspace that no longer exists; it
       must land somewhere honest rather than on a network for a company
       the link never named. And a link that DOES name a company must
       open that company — which is what makes a company trackable by
       its own address. */
    window.location.hash = '#view=topology&sel=company:tsmc';
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => { root.render(<App />); });
    await flush(0);
    await flush(0);

    const text = container.textContent || '';
    // The workspace fell back to the map, not to a stale network page.
    expect(text).toContain('World map');
    expect(text.toUpperCase()).not.toContain('PUBLIC SUPPLIER NETWORK');
    expect(text.toUpperCase()).not.toContain('FUNCTIONAL-CENTRE NETWORK');
    // The named company opened, with the link that addresses it stated.
    expect(text).toContain('TSMC');
    expect(text).toContain('#sel=company:tsmc');
    /* Its documented network and its plants are sections of that
       profile, and the network heading counts BOTH directions: a
       profile that reported only suppliers was the thing being fixed. */
    expect(text).toMatch(/Network — \d+ documented suppliers?, \d+ documented customers?/);
    expect(text).toMatch(/Facilities — this company/);
    // The modeled chain is ONE row through the company, not two trees.
    expect(text).toContain('MODELED CHAIN · TWO LAYERS EACH SIDE');
    expect(text).not.toContain('UPSTREAM ORIGINS');
    expect(text).not.toContain('CUSTOMER-GRAPH SPREAD');

    await act(async () => { root.unmount(); });
    container.remove();
    window.location.hash = '';
  });

  it('gives Renesas a network with customers in it, not only suppliers', async () => {
    /* The company this pass was built for. Its documented network used
       to be 74 firms upstream and one downstream — an artefact of a
       dataset assembled out of buyer-published supplier lists, where
       every firm arrives as somebody's supplier. Renesas sells MCUs and
       SoCs; the customer side is the half that matters on its page.

       Asserted through the whole app rather than against the dataset,
       because the dataset test next door already checks the edges: what
       this one checks is that the PROFILE puts them on screen. */
    window.location.hash = '#sel=company:renesas';
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => { root.render(<App />); });
    await flush(0);
    await flush(0);

    const text = container.textContent || '';
    expect(text).toContain('Renesas');
    const heading = text.match(/Network — (\d+) documented suppliers?, (\d+) documented customers?/);
    expect(heading).not.toBeNull();
    const [, suppliers, customers] = heading.map(Number);
    expect(suppliers).toBeGreaterThanOrEqual(10);
    // The point of the pass: more customers than suppliers, not one.
    expect(customers).toBeGreaterThanOrEqual(27);
    expect(customers).toBeGreaterThan(suppliers);
    /* And the profile states how much of its own network it can
       classify at all — the measurement of the lens, not the chain. */
    expect(text).toMatch(/say nothing either way/);
    // And the named ones are on the page, in both directions and from
    // all three passes: partnerships, design wins, and the rest.
    for (const firm of ['Wolfspeed', 'GlobalFoundries', 'Honda', 'VinFast', 'Nidec',
      'Bosch', 'Nissan', 'Samsung', 'Avnet']) {
      expect(text).toContain(firm);
    }

    await act(async () => { root.unmount(); });
    container.remove();
    window.location.hash = '';
  });
});
