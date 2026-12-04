import { useId, useMemo, useState } from 'react';
import { C } from '../theme.js';
import { t } from '../i18n/index.js';
import { getEventAssumption } from '../engine/event-assumptions.js';
import { SegmentedControl } from '../ui/primitives.jsx';
import useElementWidth from '../ui/useElementWidth.js';

/* ====================================================================
   The computed chain index over time, as a line.

   December 2026. The chart used to be a 560-unit drawing stretched to
   whatever width the feed had, so on a wide screen its 11px axis labels
   were drawn at 22px and on a narrow one at 7px; and it put a dot on the
   line for every event, which on the ten-year range is a hundred dots
   sitting on the very line they obscure. Now:

     - it is laid out to its real width, so text is the size it says;
     - events are a row of ticks under the plot (a rug), coloured by what
       they did to the index, and still clickable;
     - one crosshair follows the pointer, with a single tooltip that gives
       the date, the value and the events that landed near it;
     - gridlines are solid hairlines, and the neutral 5.0 line is labelled
       rather than dashed.
   ==================================================================== */

const PL = 40, PR = 12, PT = 12, PB = 26, RUG = 14, DAY = 86400000;
const RANGES = [['3D', 3], ['7D', 7], ['30D', 30], ['6M', 183], ['1Y', 365], ['5Y', 1826], ['10Y', 3652], ['ALL', Infinity]];
const HEIGHTS = [['S', 150], ['M', 200], ['L', 280]];

/* Round numbers for the value axis: about four lines, on 0.1/0.2/0.25/0.5 steps. */
function niceTicks(lo, hi, want = 4) {
  const span = Math.max(1e-6, hi - lo);
  const raw = span / want;
  const step = [0.05, 0.1, 0.2, 0.25, 0.5, 1, 2].find((s) => s >= raw) ?? 2;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Number(v.toFixed(3)));
  out.decimals = step < 0.1 || step === 0.25 ? 2 : 1;
  return out;
}

export default function IndexHistory({ engine, events, onSelectEvent }) {
  const { LONG_HISTORY, MODEL_PRIORS } = engine;
  const gid = useId().replace(/:/g, '');
  const [range, setRange] = useState('ALL');
  const [height, setHeight] = useState(200);
  const [hover, setHover] = useState(null);
  const [wrapRef, W] = useElementWidth(640);
  const asOf = Date.parse(MODEL_PRIORS.datasetAsOf);
  const rangeDays = RANGES.find(([id]) => id === range)?.[1] ?? Infinity;

  /* The replay is memoized separately from the geometry. Over the ten-year
     ALL range this is ~3,600 chainIndexAt calls; folding it into the geometry
     memo would re-run all of them on every resize. */
  const raw = useMemo(() => {
    const maxT = Math.max(1, Math.min(rangeDays, LONG_HISTORY[0]?.daysAgo ?? 1));
    // Every displayed point comes from the same baseline replay used by the
    // engine. There is no chart interpolation or separate scoring path.
    return Array.from({ length: maxT + 1 }, (_, i) => {
      const daysAgo = maxT - i;
      return { daysAgo, index: engine.chainIndexAt(daysAgo), date: new Date(asOf - daysAgo * DAY) };
    });
  }, [LONG_HISTORY, rangeDays, asOf, engine]);

  const chart = useMemo(() => {
    const maxT = raw[0].daysAgo;
    const yMin = Math.min(4.85, ...raw.map((p) => p.index)) - 0.03;
    const yMax = Math.max(5.15, ...raw.map((p) => p.index)) + 0.05;
    const plotB = height - PB - RUG;
    const x = (d) => PL + (1 - d / maxT) * (W - PL - PR);
    const y = (v) => PT + (1 - (v - yMin) / (yMax - yMin)) * (plotB - PT);
    const pts = raw.map((p) => ({ ...p, px: x(p.daysAgo), py: y(p.index) }));
    const markers = (events || []).filter((e) => (e.daysAgo ?? 0) <= maxT).map((e) => {
      const a = getEventAssumption(e.id);
      return { e, a, px: x(e.daysAgo ?? 0) };
    });
    // About one date label per 110px, never more than the range has days.
    const count = Math.max(2, Math.min(maxT <= 7 ? maxT : 8, Math.floor((W - PL - PR) / 110)));
    const ticks = Array.from({ length: count + 1 }, (_, i) => {
      const daysAgo = Math.round(maxT - (maxT * i) / count);
      return {
        daysAgo, px: x(daysAgo),
        label: new Date(asOf - daysAgo * DAY).toLocaleDateString('en-US', maxT > 365 ? { year: 'numeric', month: 'short' } : { month: 'short', day: 'numeric' }),
      };
    });
    const allY = niceTicks(yMin, yMax);
    const yTicks = allY.filter((v) => Math.abs(v - 5) > 1e-6);
    const yDecimals = allY.decimals;
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p.px.toFixed(1)},${p.py.toFixed(1)}`).join('');
    const area = `${line}L${pts.at(-1).px.toFixed(1)},${plotB}L${pts[0].px.toFixed(1)},${plotB}Z`;
    return { maxT, x, y, yMin, yMax, pts, markers, ticks, yTicks, yDecimals, line, area, plotB };
  }, [raw, height, asOf, events, W]);

  const color = (m) => !m.a.operational ? C.faint : m.a.direction === 'mitigating' ? C.green : C.red;
  const nearEvents = (daysAgo) => chart.markers.filter((m) => Math.abs((m.e.daysAgo ?? 0) - daysAgo) <= Math.max(1, Math.round(chart.maxT / 300)));

  const move = (evt) => {
    const rect = evt.currentTarget.getBoundingClientRect();
    const mx = evt.clientX - rect.left;
    const point = chart.pts.reduce((best, p) => (Math.abs(p.px - mx) < Math.abs(best.px - mx) ? p : best), chart.pts[0]);
    setHover({ ...point, near: nearEvents(point.daysAgo) });
  };
  const click = () => { if (hover?.near?.length) onSelectEvent?.(hover.near[0].e.id); };

  const last = chart.pts.at(-1);
  const tipLeft = hover ? (hover.px > W * 0.6 ? hover.px - 12 - 250 : hover.px + 12) : 0;

  return (
    <section aria-label="Chain index history" style={{ border: `1px solid ${C.line}`, background: C.panel2, borderRadius: 10, padding: '12px 14px', marginBottom: 10, position: 'relative' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px 12px', flexWrap: 'wrap', marginBottom: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.text }}>{t('Computed chain-index history')}</div>
          <div style={{ fontSize: 12, color: C.faint }}>
            Baseline replay · 5.0 is neutral · now <b className="mono" style={{ color: C.text, fontWeight: 600 }}>{last.index.toFixed(2)}</b>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', flexWrap: 'wrap' }}>
          <SegmentedControl size="sm" label="History time range" value={range}
            onChange={(v) => { setRange(v); setHover(null); }}
            options={RANGES.map(([id]) => ({ value: id, label: id }))} />
          <SegmentedControl size="sm" label="History chart height" value={height}
            onChange={(v) => setHeight(Number(v))}
            options={HEIGHTS.map(([k, h]) => ({ value: h, label: k }))} />
        </div>
      </div>

      <div ref={wrapRef} style={{ position: 'relative' }}>
        <svg width={W} height={height} viewBox={`0 0 ${W} ${height}`} style={{ display: 'block', cursor: hover?.near?.length ? 'pointer' : 'crosshair' }}
          role="img" aria-label={`Computed chain index history, ${range === 'ALL' ? 'full record' : range}: from ${chart.pts[0].index.toFixed(2)} to ${last.index.toFixed(2)}; ${chart.markers.length} events marked below the line. The event list below is the table view.`}
          onMouseMove={move} onMouseLeave={() => setHover(null)} onClick={click}>
          <defs>
            <linearGradient id={`ih-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={C.copper} stopOpacity="0.22" />
              <stop offset="1" stopColor={C.copper} stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* value gridlines: solid hairlines, labelled on the left */}
          {chart.yTicks.map((v) => (
            <g key={v}>
              <line x1={PL} x2={W - PR} y1={chart.y(v)} y2={chart.y(v)} stroke={C.line} strokeWidth="1" opacity="0.6" />
              <text x={PL - 8} y={chart.y(v) + 4} textAnchor="end" fill={C.faint} fontSize="11" className="mono">{v.toFixed(chart.yDecimals)}</text>
            </g>
          ))}
          {/* the neutral line: one step brighter, and named */}
          <line x1={PL} x2={W - PR} y1={chart.y(5)} y2={chart.y(5)} stroke={C.faint} strokeWidth="1" opacity="0.7" />
          <text x={PL - 8} y={chart.y(5) + 4} textAnchor="end" fill={C.dim} fontSize="11" className="mono">5.0</text>
          <text x={W - PR - 2} y={chart.y(5) - 5} textAnchor="end" fill={C.faint} fontSize="11">neutral</text>

          <path d={chart.area} fill={`url(#ih-${gid})`} />
          <path d={chart.line} fill="none" stroke={C.copper} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="history-line" />

          {/* events, as a rug under the plot */}
          <line x1={PL} x2={W - PR} y1={chart.plotB + RUG - 3} y2={chart.plotB + RUG - 3} stroke={C.line} strokeWidth="1" />
          {chart.markers.map((m) => (
            <rect key={m.e.id} x={m.px - 1} y={chart.plotB + 3} width="2" height={RUG - 6} rx="1" fill={color(m)}
              opacity={hover && !hover.near.some((n) => n.e.id === m.e.id) ? 0.55 : 1} />
          ))}

          {/* date axis */}
          {chart.ticks.map((tick, i) => (
            <text key={tick.daysAgo} x={tick.px} y={height - 8}
              textAnchor={i === 0 ? 'start' : i === chart.ticks.length - 1 ? 'end' : 'middle'}
              fill={C.faint} fontSize="11">{tick.label}</text>
          ))}

          {/* the end of the line, ringed */}
          <circle cx={last.px} cy={last.py} r="4" fill={C.copper} stroke={C.panel2} strokeWidth="2" />

          {hover && (
            <g pointerEvents="none">
              <line x1={hover.px} y1={PT} x2={hover.px} y2={chart.plotB + RUG - 3} stroke={C.dim} strokeWidth="1" opacity="0.7" />
              <circle cx={hover.px} cy={hover.py} r="4.5" fill={C.copper} stroke={C.panel2} strokeWidth="2" />
            </g>
          )}
        </svg>

        {hover && (
          <div role="tooltip" style={{
            position: 'absolute', left: Math.max(0, tipLeft), top: 8, width: 250, zIndex: 5, pointerEvents: 'none',
            background: C.panel, border: `1px solid ${C.line}`, borderRadius: 10, padding: '8px 11px',
            boxShadow: '0 10px 28px rgba(0,0,0,.5)', fontSize: 12, lineHeight: 1.5, color: C.dim,
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <span>{hover.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
              <b className="mono" style={{ color: C.text }}>{hover.index.toFixed(2)}</b>
            </div>
            {hover.near.slice(0, 4).map((m) => (
              <div key={m.e.id} style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 4, color: C.text }}>
                <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 2, background: color(m), flexShrink: 0, transform: 'translateY(-1px)' }} />
                <span>{m.e.title}{m.a.operational ? '' : <span style={{ color: C.faint }}> · excluded from score</span>}</span>
              </div>
            ))}
            {hover.near.length > 4 && <div style={{ color: C.faint, marginTop: 2 }}>+{hover.near.length - 4} more</div>}
            {hover.near.length > 0 && <div style={{ color: C.faint, marginTop: 4 }}>Click to open the first event</div>}
          </div>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', marginTop: 6, fontSize: 12, color: C.dim }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 14, height: 2, borderRadius: 1, background: C.copper }} />Chain index</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 2, height: 10, borderRadius: 1, background: C.red }} />Adverse event</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 2, height: 10, borderRadius: 1, background: C.green }} />Mitigating event</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span aria-hidden="true" style={{ width: 2, height: 10, borderRadius: 1, background: C.faint }} />Excluded from score</span>
      </div>
    </section>
  );
}
