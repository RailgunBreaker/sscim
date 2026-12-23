import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { buildEngine } from '../engine/index.js';
import { buildVaultData } from './buildVaultData.js';
import { reconcileBundle, staleLiveMessage } from './reconcileBundle.js';
import { fetchVaultJson, validateLiveBundle, validQuotes } from './vaultRequest.js';
import { buildFacilityNetwork } from '../engine/facilityNetwork.js';
import snapshot from './vault-snapshot.json';

/* ====================================================================
   The vault: all company/stage/customer/policy/event/owner data lives
   in the backend's SQLite database (server/), not in the JS bundle.
   This context fetches it once on load and builds the derived engine
   (risk scores, shock propagation, rankings) from whatever comes back —
   so updating the data means writing to the vault's admin API, not
   editing and redeploying this app.

   Fallback: if no vault API is reachable (e.g. the GitHub Pages deploy,
   which is static-only), this falls back to `vault-snapshot.json` — a
   build-time export of the same committed SQLite database the backend
   serves (see scripts/build-vault-snapshot.mjs) — so the site works
   standalone and still reflects the latest committed vault edits.
   The moment a real backend is configured (VITE_API_BASE_URL) and
   reachable, live data takes over automatically; no code change needed. */

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8787';

const VaultCtx = createContext(null);

function buildVaultState(rawBundle, source) {
  /* A live API can be older than the build talking to it — it answers 200
     with valid JSON that simply has no `facilities` key, because the running
     process still holds the previous bundle.js. Fill only the sections it
     omits entirely, from the snapshot this build shipped with, and keep a
     record so the interface can say so instead of rendering an empty map.
     See reconcileBundle.js for why a smaller-but-present section is left
     alone. */
  const { bundle, filled, dropped, stale } = source === 'live'
    ? reconcileBundle(rawBundle, snapshot)
    : { bundle: rawBundle, filled: [], dropped: 0, stale: false };

  const data = buildVaultData(bundle);
  data.LIVE_GAPS = { filled, dropped, stale, message: staleLiveMessage({ filled, dropped }) };
  if (stale) {
    console.warn(`SSCIM: ${staleLiveMessage({ filled, dropped })}`);
  }
  const engine = buildEngine({
    STAGES: data.STAGES, FLOW_EDGES: data.FLOW_EDGES, COMPANIES: data.COMPANIES,
    CUSTOMERS: data.CUSTOMERS, POLICIES: data.POLICIES, EVENTS: data.EVENTS, OWNERS: data.OWNERS,
    datasetAsOf: bundle.meta?.snapshotDate,
  });
  if (source === 'live' && (!engine.graphValid || engine.diagnostics.hasErrors)) {
    throw new Error('Live vault failed model validation');
  }
  /* The site-to-site network is composed here rather than inside buildEngine
     because it needs both halves: the facility layer (data) and the engine's
     own propagation. buildEngine's input signature stays unchanged, and the
     network remains a derived view over the two — never an engine input.
     Memoized per supplier stage: ~24 propagations, not one per site pair. */
  const reachCache = {};
  data.FACILITY_NETWORK = buildFacilityNetwork({
    layer: data.FACILITY_LAYER,
    CUSTOMERS: data.CUSTOMERS,
    stageIds: data.STAGES.map((s) => s.id),
    dependence: (supplierStage, customerStage) => {
      const field = (reachCache[supplierStage] ||= engine.propagateTrace(supplierStage, 1, 'downstream').field);
      return field[customerStage] ?? 0;
    },
  });
  return { status: 'ready', data, engine, source, error: null };
}

/* Only quotes are polled. Everything else in the vault changes when a human or
   the pipeline changes it, so re-fetching it on a timer would be churn; market
   prices move on their own. Quotes are display metadata and never an engine
   input, so refreshing them cannot alter a score — the engine is deliberately
   left untouched here rather than rebuilt. */
const QUOTE_POLL_MS = 60_000;

export function VaultProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', data: null, source: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    fetchVaultJson(`${API_BASE}/api/bundle`, controller.signal)
      .then((bundle) => {
        if (controller.signal.aborted) return;
        validateLiveBundle(bundle);
        setState(buildVaultState(bundle, 'live'));
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.warn('SSCIM: vault API unavailable or invalid, falling back to static snapshot.', err);
        setState(buildVaultState(snapshot, 'static'));
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (state.source !== 'live') return undefined; // static deploy: quotes are as of the last build
    const controller = new AbortController();
    const poll = () => {
      fetchVaultJson(`${API_BASE}/api/quotes`, controller.signal)
        .then((payload) => {
          if (controller.signal.aborted || !validQuotes(payload?.quotes)) return;
          setState((prev) => (prev.data
            ? { ...prev, data: { ...prev.data, QUOTES: { ...prev.data.QUOTES, ...payload.quotes }, QUOTES_AS_OF: payload.asOf, QUOTES_STALE: payload.stale } }
            : prev));
        })
        .catch(() => { /* keep the quotes already on screen */ });
    };
    const timer = setInterval(poll, QUOTE_POLL_MS);
    poll();
    return () => { controller.abort(); clearInterval(timer); };
  }, [state.source]);

  const value = useMemo(() => state, [state]);
  return <VaultCtx.Provider value={value}>{children}</VaultCtx.Provider>;
}

export function useVault() {
  const ctx = useContext(VaultCtx);
  if (!ctx) throw new Error('useVault() must be called inside <VaultProvider>');
  return ctx;
}
