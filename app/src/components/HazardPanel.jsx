import { useMemo } from 'react';
import { CapacityControl, ShakingSummary } from './Earthquake.jsx';
import { C } from '../theme.js';
import { useVault } from '../data/VaultContext.jsx';
import { useInteraction } from '../interaction/InteractionContext.jsx';
import { footprintToDraftSources, footprintToHazardScenario, DISPLAY_EXPOSURE_THRESHOLD, siteWeight } from '../engine/facilities.js';
import { linksSeveredBy } from '../engine/facilityNetwork.js';
import { flagEmoji } from '../data/glossary.js';
import { pct, fmtSigned } from '../interaction/lensEncoding.js';

/* ====================================================================
   HazardPanel — the readout for "something happened HERE; what does it
   touch?"

   A country marker cannot answer that question, because a hazard happens
   at a point. This panel takes the epicentre and radius drawn on the map
   and reports three separate things, deliberately kept apart:

     1. WHICH PLANTS are inside the radius, named, with operator, distance
        and what they make. This is the part that is closest to fact.
     2. HOW MUCH OF EACH STAGE sits inside it — as a share of the modeled
        site sample, never of world capacity, because `scale` is an analyst
        ordinal and pretending otherwise would manufacture precision.
     3. WHAT THE MODEL WOULD DO with it — handed to the same scenario
        composer every preset uses, so the Δ is computed by the identical
        propagation engine rather than by a second implementation here.

   EVERY stage with a nonzero footprint is shocked, in PROPORTION to that
   footprint. DISPLAY_EXPOSURE_THRESHOLD only dims a row so the eye goes to
   the material ones first — it does not gate anything the model computes.
   (In v6 it did: below 5% a stage scored nothing and above 5% it scored a
   full-severity shock, so 4.99% and 100% were the two available answers.)
   ==================================================================== */

export default function HazardPanel({ footprint, onQuakeChange, severity, setSeverity, radiusKm, onRadiusChange, onClear, onApplyHazard }) {
  const { data, engine } = useVault();
  const { COMPANY_BY_ID, COUNTRY_NAMES, FACILITY_LAYER, FACILITY_NETWORK } = data;
  const { STAGE_BY_ID } = engine;
  const { setSel } = useInteraction();

  const sources = useMemo(() => footprintToDraftSources(footprint), [footprint]);
  const hits = footprint?.hits || [];

  /* The network answer to "what does this cut", as distinct from the stage
     answer above it: links with at least one endpoint inside the radius. */
  const severed = useMemo(
    () => linksSeveredBy(FACILITY_NETWORK, hits.map((h) => h.facility.id)),
    [FACILITY_NETWORK, hits],
  );
  const severedPartners = useMemo(() => {
    const inside = new Set(hits.map((h) => h.facility.id));
    const seen = new Map();
    severed.forEach((l) => {
      const otherId = inside.has(l.from) ? l.to : l.from;
      if (inside.has(otherId)) return; // both ends inside: not an external cut
      const prev = seen.get(otherId) || 0;
      seen.set(otherId, prev + (l.rel ?? 0));
    });
    return [...seen.entries()]
      .map(([id, weight]) => ({ facility: FACILITY_LAYER.FACILITY_BY_ID[id], weight }))
      .filter((x) => x.facility)
      .sort((a, b) => b.weight - a.weight);
  }, [severed, hits, FACILITY_LAYER]);

  const applyHazard = () => {
    if (!sources.length || !onApplyHazard) return;
    onApplyHazard(footprintToHazardScenario(footprint, { severity }));
  };

  const stageRow = (s, material) => (
    <li key={s.stageId} style={{
      display: 'flex', alignItems: 'center', gap: 8, padding: '3px 7px', borderRadius: 6,
      border: `1px solid ${material ? C.line : 'transparent'}`,
      background: material ? C.panel : 'transparent', opacity: material ? 1 : 0.8,
    }}>
      <span style={{ flex: 1, fontSize: 12, color: C.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {STAGE_BY_ID[s.stageId]?.name || s.stageId}
      </span>
      <span className="mono" style={{ fontSize: 12, color: material ? C.copper : C.faint }}>
        {s.exposure < 0.0005 ? '<0.1%' : (s.exposure * 100).toFixed(1) + '%'}
      </span>
      <span className="mono" style={{ fontSize: 12, color: C.faint, width: 62, textAlign: 'right' }}>
        {s.sites.length} site{s.sites.length === 1 ? '' : 's'}
      </span>
    </li>
  );

  const material = footprint?.displayStages || [];
  const minor = footprint?.minorStages || [];

  return (
    <div className="hazard-panel" style={{ marginTop: 10, border: `1px solid ${C.line}`, borderRadius: 8, background: C.panel2, padding: '9px 11px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <span className="mono" style={{ fontSize: 12, color: C.amber }}>⌖ HAZARD FOOTPRINT</span>
        <span className="mono" style={{ fontSize: 12, color: C.dim }}>
          {footprint.center.lat.toFixed(4)}°, {footprint.center.lng.toFixed(4)}°
        </span>
        {!footprint.earthquake && <label className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: C.dim }}>
          RADIUS
          <input type="range" min="25" max="800" step="25" value={radiusKm}
            onChange={(e) => onRadiusChange(Number(e.target.value))}
            aria-label="Hazard radius in kilometres" style={{ width: 110, accentColor: C.amber }} />
          <b style={{ color: C.amber }}>{radiusKm} km</b>
        </label>}
        <button type="button" onClick={onClear}
          style={{ marginLeft: 'auto', fontSize: 12, padding: '3px 9px', borderRadius: 6, fontFamily: 'inherit', cursor: 'pointer', background: 'transparent', color: C.dim, border: `1px solid ${C.line}` }}>
          Clear
        </button>
      </div>

      {footprint.earthquake && <ShakingSummary footprint={footprint} onChange={onQuakeChange} />}
      {!hits.length ? (
        <div className="mono" style={{ fontSize: 12, color: C.faint, marginTop: 8, lineHeight: 1.6 }}>
          {footprint.earthquake?.map ? 'No sampled site reached MMI IV.' : `No modeled site within ${+radiusKm.toFixed(1)} km.`} That means none is in this curated sample — not that none exists.
          {footprint.earthquake ? 'Check the event parameters and local reports.' : 'Widen the radius or move the epicentre.'}
        </div>
      ) : (
        <>
          <div className="mono" style={{ fontSize: 12, color: C.dim, marginTop: 7, lineHeight: 1.6 }}>
            <b style={{ color: C.text }}>{hits.length}</b> modeled site{hits.length === 1 ? '' : 's'} in the screen ·{' '}
            {footprint.countries.map((c) => `${flagEmoji(c)} ${COUNTRY_NAMES[c] || c}`).join(', ')} ·{' '}
            <b style={{ color: C.text }}>{footprint.companies.length}</b> operator{footprint.companies.length === 1 ? '' : 's'}
          </div>

          {/* --- the plants themselves --- */}
          <ul style={{ listStyle: 'none', margin: '7px 0 0', padding: 0, maxHeight: footprint.earthquake ? 370 : 150, overflowY: 'auto', display: 'grid', gap: 3 }}>
            {hits.map(({ facility, distanceKm, band, mmi, sigma, capacity }) => (
              <li key={facility.id} style={{ border: `1px solid ${C.line}`, borderRadius: 6, padding: '4px 8px', background: C.panel }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
                  <button type="button" onClick={() => setSel({ type: 'facility', id: facility.id })}
                    style={{ flex: 1, textAlign: 'left', color: C.text, fontWeight: 600, fontSize: 13, background: 'transparent',
                      border: 0, padding: 0, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 }}>
                    {facility.name}
                  </button>
                  <span className="mono" style={{ fontSize: 12, color: C.faint }}>{Math.round(distanceKm)} km</span>
                </div>
                {band && <div className="mono" style={{ fontSize: 12, color: band.color }}>
                  MMI {band.label} · estimate {mmi.toFixed(2)}{sigma != null && ` · σ ${sigma.toFixed(2)}`}
                </div>}
                {capacity && <CapacityControl hit={{ facility, capacity }} earthquake={footprint.earthquake} onChange={onQuakeChange} />}
                <div style={{ fontSize: 12, color: C.dim, lineHeight: 1.5, marginTop: 1 }}>{facility.output}</div>
                <div className="mono" style={{ fontSize: 12, color: C.faint, marginTop: 2 }}>
                  <button type="button" onClick={() => setSel({ type: 'company', id: facility.company })}
                    style={{ background: 'transparent', border: 'none', padding: 0, font: 'inherit', color: C.copper, cursor: 'pointer' }}>
                    {COMPANY_BY_ID[facility.company]?.name || facility.company}
                  </button>
                  {' · '}{facility.status}{siteWeight(facility) === 0 ? ' · nothing to lose yet' : ''}
                </div>
              </li>
            ))}
          </ul>

          {/* --- stage exposure --- */}
          <div className="mono" style={{ fontSize: 12, color: C.faint, margin: '9px 0 4px' }}>
            {footprint.earthquake ? 'MODELED STAGE LOSS FROM ASSESSED SITES' : "SHARE OF EACH STAGE'S MODELED SITES INSIDE THE RADIUS"}
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 2 }}>
            {material.map((s) => stageRow(s, true))}
            {minor.map((s) => stageRow(s, false))}
          </ul>
          <div className="mono" style={{ fontSize: 12, color: C.faint, marginTop: 4, lineHeight: 1.6 }}>
            {footprint.earthquake ? (sources.length ? 'Unavailable fraction × site weight, divided by all modeled site weight for the stage. These weights do not measure wafer volume.' : 'No assessed losses. Choose a capacity assumption at a site to test an interruption.') : 'Each stage is shocked in proportion to its modeled footprint.'}{minor.length > 0 && ` Dimmed rows sit below the ${pct(DISPLAY_EXPOSURE_THRESHOLD)} display threshold; they are still scored, just small.`}
          </div>

          {/* --- what the radius cuts in the site network --- */}
          {severedPartners.length > 0 && (
            <>
              <div className="mono" style={{ fontSize: 12, color: C.faint, margin: '9px 0 4px' }}>
                MODELED LINKS TO CHECK ({severed.length}) · SITES OUTSIDE THE RADIUS ON THE OTHER END
              </div>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 2, maxHeight: 108, overflowY: 'auto' }}>
                {severedPartners.slice(0, 10).map(({ facility, weight }) => (
                  <li key={facility.id} style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '2px 7px', border: `1px solid ${C.line}`, borderRadius: 6 }}>
                    <span aria-hidden style={{ fontSize: 12 }}>{flagEmoji(facility.country)}</span>
                    <button type="button" onClick={() => setSel({ type: 'facility', id: facility.id })}
                      style={{ flex: 1, textAlign: 'left', background: 'transparent', border: 'none', padding: 0, font: 'inherit', fontSize: 12, color: C.text, cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {facility.name}
                    </button>
                    <span className="mono" style={{ fontSize: 12, color: C.copper }}>{pct(Math.min(1, weight))}</span>
                  </li>
                ))}
              </ul>
              <div className="mono" style={{ fontSize: 12, color: C.faint, marginTop: 4, lineHeight: 1.6 }}>
                Modeled links, not shipment routes — company revenue share × site shares × the input-dependence prior.
                The figure is the partner&apos;s summed link strength relative to the strongest modeled link, not a volume.
              </div>
            </>
          )}

          {/* --- hand off to the engine --- */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 9, flexWrap: 'wrap' }}>
            <label className="mono" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: C.dim }}>
              SEVERITY <b style={{ color: C.amber, fontSize: 12 }}>{severity}</b>
              <input type="range" min="1" max="10" value={severity} onChange={(e) => { setSeverity(Number(e.target.value)); onApplyHazard?.(null); }}
                aria-label="Hazard severity" style={{ width: 90, accentColor: C.amber }} />
            </label>
            <button type="button" onClick={applyHazard} disabled={!sources.length || !onApplyHazard}
              title={sources.length ? 'Run this hazard through the propagation engine and show its Δ on the index' : 'No stage is exposed enough to shock'}
              style={{ fontSize: 12, padding: '5px 12px', borderRadius: 6, fontFamily: 'inherit',
                cursor: sources.length ? 'pointer' : 'not-allowed', fontWeight: 700,
                background: sources.length ? C.amber : 'transparent', color: sources.length ? '#101214' : C.faint,
                border: `1px solid ${sources.length ? C.amber : C.line}`, opacity: sources.length ? 1 : 0.5 }}>
              Apply hazard impact ({sources.length} stage{sources.length === 1 ? '' : 's'})
            </button>
            <span className="mono" style={{ fontSize: 12, color: C.faint, flex: '1 1 200px', lineHeight: 1.6 }}>
              Severity sets the assumed operational shock on a 1–10 scale, independent of magnitude. Apply to simulate downstream effects.
            </span>
          </div>
        </>
      )}
    </div>
  );
}

/* Small helper re-exported for the map legend, kept here so the wording of a
   facility's current reading lives next to the panel that explains it. */
export function facilityImpactLine(value) {
  if (!value) return 'No active operational effect at this site’s stages.';
  return `Current operational effect at this site’s stages: ${fmtSigned(value)}`;
}
