import { useId, useMemo, useState } from 'react';
import { C } from '../theme.js';
import { useVault } from '../data/VaultContext.jsx';
import { getEventAssumption } from '../engine/event-assumptions.js';
import { analyzeIndexHistory, NEUTRAL_INDEX } from '../engine/timeseries.js';
import { TYPE_COLORS } from '../utils/colors.js';
import { onEnterSpace } from '../utils/a11y.js';
import { Disclosure } from '../ui/primitives.jsx';
import useElementWidth from '../ui/useElementWidth.js';

/* ================= Decade index history =================
   Browse every event in the vault's ten-year window and what each one did to
   the index. All numbers come from engine/timeseries.js, which replays the
   engine rather than re-deriving anything — see that file's header for why
   attribution is marginal rather than standalone.

   Deliberately a separate panel from IndexHistory: that chart is for browsing
   recent movement at a chosen range, this one is for reading the decade. */

/* Laid out in CSS pixels to the width it is given (see useElementWidth):
   the old 620-unit viewBox drew its 11px labels at whatever size the feed
   happened to scale it to. */
const PL = 40, PR = 12, PT = 10, PB = 24, H = 190, RUG = 16, DAY = 86400000;

const fmtDate = (ms) => new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
const fmtMonth = (ms) => new Date(ms).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
const signed = (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2)}`;

/* A stat tile. The value is in the text colour; a tone, where one is
   given, is a small dot beside the label rather than the number's ink. */
function Stat({ label, value, sub, tone }) {
  return (
    <div style={{ border: `1px solid ${C.line}`, background: C.panel, borderRadius: 10, padding: '9px 11px', minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: C.faint, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {tone && <span aria-hidden="true" style={{ width: 7, height: 7, borderRadius: '50%', background: tone, flexShrink: 0 }} />}
        {label}
      </div>
      <div className="mono" style={{ fontSize: 18, fontWeight: 600, color: C.text, lineHeight: 1.3, fontVariantNumeric: 'tabular-nums', marginTop: 2 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: C.faint, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</div>}
    </div>
  );
}

export default function DecadeHistory({ onSelectEvent }) {
  const { data, engine } = useVault();
  const asOf = Date.parse(engine.MODEL_PRIORS.datasetAsOf);
  const [sort, setSort] = useState('impact');
  const [scoredOnly, setScoredOnly] = useState(true);
  const [hover, setHover] = useState(null);
  /* How many event rows are rendered. 25 fills a screen; the rest are
     one click away rather than 167 bordered cards deep. */
  const [shown, setShown] = useState(25);
  const gid = useId().replace(/:/g, '');
  const [wrapRef, W] = useElementWidth(640);

  /* One replay for the whole panel: ~3,600 index samples plus two more per
     scored event for the marginal attribution. Memoized on the engine, so it
     runs once per dataset rather than once per interaction. */
  const analysis = useMemo(
    () => analyzeIndexHistory(engine, getEventAssumption, { asOfMs: asOf }),
    [engine, asOf],
  );

  const chart = useMemo(() => {
    const pts = analysis.points;
    const maxT = pts[0]?.daysAgo || 1;
    const yMin = Math.min(4.7, ...pts.map((p) => p.index));
    const yMax = Math.max(5.3, ...pts.map((p) => p.index)) + 0.1;
    const plotB = H - PB - RUG;
    const x = (d) => PL + (1 - d / maxT) * (W - PL - PR);
    const y = (v) => PT + (1 - (v - yMin) / (yMax - yMin)) * (plotB - PT);
    const line = (arr) => arr.map((p, i) => `${i ? 'L' : 'M'}${x(p.daysAgo).toFixed(1)},${y(p.index).toFixed(1)}`).join('');
    const years = [];
    for (let yr = new Date(asOf - maxT * DAY).getUTCFullYear() + 1; yr <= new Date(asOf).getUTCFullYear(); yr++) {
      const d = Math.round((asOf - Date.parse(`${yr}-01-01`)) / DAY);
      if (d >= 0 && d <= maxT) years.push({ yr, px: x(d) });
    }
    const rug = analysis.impacts.filter((i) => i.operational && i.daysAgo <= maxT)
      .map((i) => ({ id: i.id, px: x(i.daysAgo), h: 4 + (i.sev / 10) * (RUG - 8), mitigating: i.marginal < -0.005 }));
    const series = line(pts);
    const area = pts.length ? `${series}L${x(pts.at(-1).daysAgo).toFixed(1)},${plotB}L${x(pts[0].daysAgo).toFixed(1)},${plotB}Z` : '';
    const step = (yMax - yMin) > 1.6 ? 1 : 0.5;
    const yTicks = [];
    for (let v = Math.ceil(yMin / step) * step; v <= yMax; v += step) if (Math.abs(v - NEUTRAL_INDEX) > 1e-6) yTicks.push(v);
    return { maxT, x, y, yMin, yMax, series, area, trend: line(analysis.trend), years, rug, pts, plotB, yTicks };
  }, [analysis, asOf, W]);

  const rows = useMemo(() => {
    const list = analysis.impacts.filter((i) => (scoredOnly ? i.operational : true));
    return sort === 'impact'
      ? [...list].sort((a, b) => Math.abs(b.marginal) - Math.abs(a.marginal))
      : [...list].sort((a, b) => a.daysAgo - b.daysAgo);
  }, [analysis, sort, scoredOnly]);

  const { stats } = analysis;
  const scoredCount = analysis.impacts.filter((i) => i.operational).length;
  const years = Math.round(stats.samples / 365.25);

  const move = (evt) => {
    const rect = evt.currentTarget.getBoundingClientRect();
    const mx = evt.clientX - rect.left;
    const target = chart.maxT * (1 - (mx - PL) / (W - PL - PR));
    const point = chart.pts.reduce((best, p) => (Math.abs(p.daysAgo - target) < Math.abs(best.daysAgo - target) ? p : best), chart.pts[0]);
    setHover({
      ...point,
      near: analysis.impacts.filter((i) => i.operational && Math.abs(i.daysAgo - point.daysAgo) <= 3),
    });
  };

  return (
    <div>
      <p style={{ fontSize: 13, color: C.dim, margin: '0 0 6px', lineHeight: 1.55 }}>
        Every event in the {years}-year window, and what each did to the index.
      </p>
      <Disclosure summary="How “impact” is measured" style={{ marginBottom: 10 }}>
        <b style={{ color: C.text }}>Impact</b> is marginal: the index on the event&apos;s own date minus the same
        date with that event removed. Because distinct incidents combine through a bounded, saturating operator,
        marginal effects are smaller than standalone ones and do <b style={{ color: C.text }}>not</b> sum to the
        index — that is the honest attribution, not a rounding artifact.
      </Disclosure>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(118px, 1fr))', gap: 8, marginBottom: 12 }}>
        <Stat label="Events" value={analysis.impacts.length} sub={`${scoredCount} scored`} />
        <Stat label="Mean index" value={stats.mean.toFixed(2)} sub={`sd ${stats.sd.toFixed(2)}`} />
        <Stat label="Decade peak" value={stats.max.toFixed(2)} sub={fmtMonth(asOf - stats.maxAt.daysAgo * DAY)} tone={C.red} />
        <Stat label="Days above 6" value={stats.daysAbove6} sub={`${(100 * stats.daysAbove6 / stats.samples).toFixed(1)}% of days`} />
        <Stat label="At neutral" value={`${(100 * stats.daysFlat / stats.samples).toFixed(0)}%`} sub={`${stats.daysFlat} days at 5.00`} />
        <Stat label="Lowest" value={stats.min.toFixed(2)} sub={fmtMonth(asOf - stats.minAt.daysAgo * DAY)} tone={C.green} />
      </div>

      <section aria-label="Ten-year replay" style={{ border: `1px solid ${C.line}`, background: C.panel2, borderRadius: 10, padding: '12px 14px', marginBottom: 12 }}>
        <div style={{ marginBottom: 8 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>Ten-year replay</div>
          <div style={{ fontSize: 12, color: C.faint }}>Daily index · 5.0 is neutral · ticks below are scored events, taller for higher severity</div>
        </div>
        <div ref={wrapRef} style={{ position: 'relative' }}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ display: 'block', cursor: 'crosshair' }}
            role="img" aria-label={`Computed chain index over the past ${years} years. Mean ${stats.mean.toFixed(2)}, peak ${stats.max.toFixed(2)}. The event list below is the table view.`}
            onMouseMove={move} onMouseLeave={() => setHover(null)}>
            <defs>
              <linearGradient id={`dh-${gid}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={C.copper} stopOpacity="0.2" />
                <stop offset="1" stopColor={C.copper} stopOpacity="0" />
              </linearGradient>
            </defs>
            {chart.yTicks.map((v) => (
              <g key={v}>
                <line x1={PL} x2={W - PR} y1={chart.y(v)} y2={chart.y(v)} stroke={C.line} strokeWidth="1" opacity="0.6" />
                <text x={PL - 8} y={chart.y(v) + 4} textAnchor="end" fill={C.faint} fontSize="11" className="mono">{v.toFixed(1)}</text>
              </g>
            ))}
            <line x1={PL} x2={W - PR} y1={chart.y(NEUTRAL_INDEX)} y2={chart.y(NEUTRAL_INDEX)} stroke={C.faint} strokeWidth="1" opacity="0.7" />
            <text x={PL - 8} y={chart.y(NEUTRAL_INDEX) + 4} textAnchor="end" fill={C.dim} fontSize="11" className="mono">{NEUTRAL_INDEX.toFixed(1)}</text>
            {chart.years.map((t) => (
              <text key={t.yr} x={t.px} y={H - 7} textAnchor="middle" fill={C.faint} fontSize="11">{t.yr}</text>
            ))}
            {chart.years.map((t) => (
              <line key={`g${t.yr}`} x1={t.px} x2={t.px} y1={chart.plotB + RUG - 3} y2={chart.plotB + RUG + 1} stroke={C.line} strokeWidth="1" />
            ))}
            <path d={chart.area} fill={`url(#dh-${gid})`} />
            <path d={chart.trend} fill="none" stroke={C.dim} strokeWidth="1.5" opacity="0.8" strokeLinejoin="round" />
            <path d={chart.series} fill="none" stroke={C.copper} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
            <line x1={PL} x2={W - PR} y1={chart.plotB + RUG - 3} y2={chart.plotB + RUG - 3} stroke={C.line} strokeWidth="1" />
            {chart.rug.map((r) => (
              <rect key={r.id} x={r.px - 1} y={chart.plotB + RUG - 3 - r.h} width="2" height={r.h} rx="1"
                fill={r.mitigating ? C.green : C.red} opacity="0.75" />
            ))}
            {hover && (
              <g pointerEvents="none">
                <line x1={chart.x(hover.daysAgo)} y1={PT} x2={chart.x(hover.daysAgo)} y2={chart.plotB + RUG - 3} stroke={C.dim} strokeWidth="1" opacity="0.7" />
                <circle cx={chart.x(hover.daysAgo)} cy={chart.y(hover.index)} r="4.5" fill={C.copper} stroke={C.panel2} strokeWidth="2" />
              </g>
            )}
          </svg>
          {hover && (() => {
            const hx = chart.x(hover.daysAgo);
            const left = hx > W * 0.6 ? hx - 12 - 270 : hx + 12;
            return (
              <div role="tooltip" style={{ position: 'absolute', left: Math.max(0, left), top: 6, width: 270, background: C.panel, border: `1px solid ${C.line}`, borderRadius: 10, padding: '8px 11px', fontSize: 12, lineHeight: 1.5, color: C.dim, pointerEvents: 'none', zIndex: 5, boxShadow: '0 10px 28px rgba(0,0,0,.5)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span>{fmtDate(asOf - hover.daysAgo * DAY)}</span>
                  <b className="mono" style={{ color: C.text }}>{hover.index.toFixed(2)}</b>
                </div>
                {hover.near.slice(0, 4).map((i) => (
                  <div key={i.id} style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4, color: C.text }}>
                    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 2, background: i.marginal < 0 ? C.green : C.red, flexShrink: 0, transform: 'translateY(-1px)' }} />
                    <span>{i.title}</span>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', marginTop: 8, fontSize: 12, color: C.dim }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 14, height: 2, borderRadius: 1, background: C.copper }} />Daily index</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 14, height: 2, borderRadius: 1, background: C.dim }} />91-day centred mean (the trend under the spikes)</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 2, height: 10, borderRadius: 1, background: C.red }} />Adverse event</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 2, height: 10, borderRadius: 1, background: C.green }} />Mitigating event</span>
        </div>
      </section>

      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 7 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: C.text }}>Events by impact</span>
        <div style={{ display: 'flex', gap: 3, marginLeft: 'auto' }}>
          {[['impact', 'Impact'], ['date', 'Date']].map(([k, label]) => (
            <button key={k} type="button" aria-pressed={sort === k} onClick={() => setSort(k)} className="mono"
              style={{ border: `1px solid ${sort === k ? C.copper : C.line}`, background: sort === k ? 'rgba(127,163,216,.14)' : 'transparent', color: sort === k ? C.copper : C.dim, borderRadius: 6, fontSize: 12, padding: '5px 10px', cursor: 'pointer', fontFamily: 'inherit' }}>
              {label}
            </button>
          ))}
          <button type="button" aria-pressed={!scoredOnly} onClick={() => setScoredOnly((v) => !v)} className="mono"
            style={{ border: `1px solid ${!scoredOnly ? C.copper : C.line}`, background: !scoredOnly ? 'rgba(127,163,216,.14)' : 'transparent', color: !scoredOnly ? C.copper : C.dim, borderRadius: 6, fontSize: 12, padding: '5px 10px', cursor: 'pointer', fontFamily: 'inherit' }}>
            {scoredOnly ? 'Scored only' : 'All events'}
          </button>
        </div>
      </div>

      {/* The list used to render every one of the 167 events at once, each
          in its own bordered card. Two problems in one: the panel grew past
          9,000px so the page height check failed, and a reader met 167
          identical boxes with no sense of which mattered. Bounded, with the
          rest one click away. */}
      <div style={{ marginBottom: 10 }}>
        {rows.slice(0, shown).map((i) => {
          const mitigating = i.marginal < -0.005;
          const tone = !i.operational ? C.faint : mitigating ? C.green : C.red;
          return (
            <div key={i.id} role="button" tabIndex={0}
              onClick={() => onSelectEvent?.(i.id)} onKeyDown={onEnterSpace(() => onSelectEvent?.(i.id))}
              className="evcard row-interactive"
              style={{ borderBottom: `1px solid ${C.line}`, background: 'transparent', borderRadius: 6, padding: '8px 9px' }}>
              <div style={{ display: 'flex', gap: 7, alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="mono" style={{ fontSize: 12, color: C.faint, minWidth: 84 }}>{fmtDate(asOf - i.daysAgo * DAY)}</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, color: C.dim }}>
                  <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 2, background: TYPE_COLORS[i.type] || C.copper }} />{i.type}
                </span>
                <span className="mono" style={{ fontSize: 12, color: C.faint }}>severity {i.sev}</span>
                <span className="mono" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: i.operational ? C.text : C.faint, marginLeft: 'auto', fontVariantNumeric: 'tabular-nums' }}
                  title={i.operational
                    ? `Marginal effect on the index on this date: ${signed(i.marginal)}. Alone it would have moved the index ${signed(i.standalone)}. Index that day: ${i.indexOnDate.toFixed(2)}.`
                    : i.reason}>
                  {i.operational && <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: tone }} />}
                  {i.operational ? `${signed(i.marginal)} index` : 'not scored'}
                </span>
              </div>
              <div style={{ fontSize: 14, fontWeight: 600, marginTop: 5, lineHeight: 1.35 }}>{i.title}</div>
              {i.operational && (
                <div className="mono" style={{ fontSize: 12, color: C.faint, marginTop: 4 }}>
                  index that day {i.indexOnDate.toFixed(2)} · alone {signed(i.standalone)} · {i.direction}/{i.channel}
                </div>
              )}
            </div>
          );
        })}
        {rows.length > shown && (
          <button
            type="button"
            className="ui-button"
            onClick={() => setShown((n) => n + 50)}
            style={{
              marginTop: 10, width: '100%', padding: '10px 12px', fontSize: 13, fontFamily: 'inherit',
              background: 'transparent', color: C.copper, border: `1px solid ${C.line}`,
              borderRadius: 8, cursor: 'pointer',
            }}
          >
            Show {Math.min(50, rows.length - shown)} more — {rows.length - shown} of {rows.length} not yet listed
          </button>
        )}
      </div>

      <h4 style={{ fontSize: 13, fontWeight: 600, color: C.text, margin: '4px 0 6px' }}>By year</h4>
      <div style={{ overflowX: 'auto', border: `1px solid ${C.line}`, borderRadius: 10, marginBottom: 12 }}>
        <table className="dtable">
          <thead>
            <tr>
              {['Year', 'Events', 'Scored', 'Mean', 'Max', 'Days > 6', 'At 5.00'].map((h) => (
                <th key={h} scope="col" className={h === 'Year' ? undefined : 'num'} style={{ whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {analysis.byYear.map((y) => (
              <tr key={y.year}>
                <th scope="row" style={{ textAlign: 'left', fontWeight: 600, color: C.text, padding: '8px 10px', borderBottom: '1px solid rgba(42,48,54,.7)', background: 'transparent', position: 'static' }}>{y.year}</th>
                <td className="num mono">{y.events}</td>
                <td className="num mono">{y.scored}</td>
                <td className="num mono">{y.mean.toFixed(2)}</td>
                <td className="num mono">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                    {y.max > 6 && <span aria-hidden="true" title="above 6" style={{ width: 7, height: 7, borderRadius: '50%', background: C.red }} />}
                    {y.max.toFixed(2)}
                  </span>
                </td>
                <td className="num mono">{y.daysAbove6}</td>
                <td className="num mono">{y.daysFlat}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h4 style={{ fontSize: 13, fontWeight: 600, color: C.text, margin: '4px 0 8px' }}>Which kind of shock drove it</h4>
      <div style={{ marginBottom: 10 }}>
        {analysis.byType.map((r) => {
          const width = Math.max(1, Math.abs(r.total) / Math.max(...analysis.byType.map((q) => Math.abs(q.total))) * 100);
          return (
            <div key={r.type} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontSize: 12, color: C.text, width: 150, flex: 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.type}</span>
              <span className="mono" style={{ fontSize: 12, color: C.faint, width: 30, flex: 'none', textAlign: 'right' }}>{r.count}</span>
              <div style={{ flex: 1, minWidth: 40, height: 8, background: C.line, borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ width: `${width}%`, height: '100%', background: r.total < 0 ? C.green : C.copper, borderRadius: 4 }} />
              </div>
              <span className="mono" style={{ fontSize: 12, color: C.text, width: 50, flex: 'none', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{signed(r.total)}</span>
            </div>
          );
        })}
      </div>

      <div className="mono" style={{ fontSize: 12, color: C.dim, marginBottom: 6 }}>LONGEST ELEVATED STRETCHES (INDEX ABOVE 6)</div>
      <div style={{ marginBottom: 10 }}>
        {analysis.elevatedRuns.slice(0, 6).map((r) => (
          <div key={r.fromDaysAgo} className="mono" style={{ fontSize: 12, color: C.dim, padding: '3px 0', borderBottom: `1px solid ${C.line}` }}>
            <span style={{ color: C.text }}>{r.samples}d</span>
            {' '}{fmtDate(asOf - r.fromDaysAgo * DAY)} → {fmtDate(asOf - r.toDaysAgo * DAY)}
            <span style={{ color: C.red, marginLeft: 6 }}>peak {r.peak.toFixed(2)}</span>
          </div>
        ))}
        {!analysis.elevatedRuns.length && <div className="mono" style={{ fontSize: 12, color: C.faint }}>The index never exceeded 6 in this window.</div>}
      </div>

      {analysis.densityCorrelation != null && (
        <div className="mono" style={{ fontSize: 12, color: C.faint, lineHeight: 1.55, border: `1px solid ${C.line}`, borderRadius: 8, padding: '7px 9px' }}>
          <b style={{ color: C.amber }}>Read the density caveat.</b> Correlation between the index and the trailing
          30-day severity mass of scored events is <b style={{ color: C.dim }}>r = {analysis.densityCorrelation.toFixed(2)}</b>.
          The index therefore partly measures how thoroughly each period was curated, not only what happened:
          a month with more ingested records scores higher than an equally eventful month with fewer.
          Compare the EVENTS and SCORED columns per year before reading a trend into the means.
          Snapshot date {data.META?.snapshotDate || engine.MODEL_PRIORS.datasetAsOf}.
          {' '}<b style={{ color: C.amber }}>Curation coverage.</b> {(() => {
            const fbNow = engine.fallbackCountAt ? engine.fallbackCountAt(0) : 0;
            const fbOld = engine.fallbackCountAt ? engine.fallbackCountAt(Math.min(1200, engine.longSpanDays)) : 0;
            const total = engine.LEGACY_FALLBACK_IDS ? engine.LEGACY_FALLBACK_IDS.size : 0;
            return `${total} scored incidents carry no curated stage exposure or persistence profile and run on `
              + `an equal-split fallback instead. They contribute ${fbNow} incident(s) to today's reading and `
              + `${fbOld} to a date three years back, so earlier parts of this chart are LEGACY-ASSISTED: their `
              + `level depends on those fallback assumptions. Moving the assumptions moves the pre-curation peak `
              + `by about one index point, while leaving today's reading unchanged.`;
          })()}
          {' '}<b style={{ color: C.amber }}>This series is a {engine.MODEL_PRIORS.modelVersion} retrospective:</b> every
          point is recomputed today, under today&apos;s model, over the records as they stood on that date. It is not what
          was published on those dates — an earlier model version produced materially different numbers from the same
          records.
        </div>
      )}
    </div>
  );
}
