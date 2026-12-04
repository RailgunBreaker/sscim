import { useId, useMemo, useRef, useState } from 'react';
import { C } from '../theme.js';
import { RANGES, seriesFor, windowChange, extent, project } from '../utils/quoteSeries.js';
import { formatPrice, quoteStatus } from '../utils/quoteFormat.js';
import useElementWidth from '../ui/useElementWidth.js';

/* ====================================================================
   StockChart — the price line for one company.

   Display metadata, exactly like the quote line above it: the risk
   engine never reads a price. It is here because a reader looking at a
   company's exposure reasonably wants to know what the market did, and
   a number with no shape is hard to read against a year of news.

   THREE THINGS IT IS CAREFUL ABOUT.

   1. The baseline. Intraday is drawn against the previous close, so the
      chart agrees with the day change the quote prints. Longer windows
      are drawn against the first point IN THAT WINDOW, because "up 12%
      over six months" means against six months ago. The baseline line is
      whichever baseline applies, and it is always inside the frame.

   2. Gaps are gaps. Null closes are dropped rather than interpolated,
      so the line never runs through prices that did not happen.

   3. It says when it is from. A chart is the easiest place to imply
      liveness, so the caption carries the same market state and age the
      quote line does rather than letting a smooth line speak for it.
   ==================================================================== */

const H = 120;
const PAD_Y = 8;

export default function StockChart({ quote, history, compact = false }) {
  const [rangeId, setRangeId] = useState('1M');
  const [hover, setHover] = useState(null);
  const svgRef = useRef(null);
  const gid = useId().replace(/:/g, '');
  /* Laid out to the width it is given, so the line is not a 320-unit
     drawing stretched (and its stroke with it) across a wide panel. */
  const [wrapRef, measured] = useElementWidth(compact ? 240 : 360);

  const width = Math.max(160, measured);
  const height = compact ? 64 : H;
  const plotH = height - PAD_Y * 2;

  const { points, baseline, empty } = useMemo(
    () => seriesFor(history, rangeId),
    [history, rangeId],
  );
  const band = useMemo(() => extent(points, baseline), [points, baseline]);
  const proj = useMemo(
    () => (band ? project(points, { width, height: plotH, ...band }) : null),
    [points, band, width, plotH],
  );

  if (!history) return null;

  const change = windowChange(points, baseline);
  const dirColor = !change || change.dir === 'flat' ? C.dim : change.dir === 'up' ? C.green : C.red;
  const status = quoteStatus(quote);
  const shown = hover ?? (points.length ? points[points.length - 1] : null);
  const rangeLabel = RANGES.find((r) => r.id === rangeId)?.label;

  const onMove = (e) => {
    if (!proj || !svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    setHover(proj.at(e.clientX - r.left));
  };

  /* Which ranges have data. A 1D tab on a company whose intraday series
     failed to fetch would be a button that silently draws nothing. */
  const available = RANGES.filter((r) => {
    const s = history[r.source];
    return s && Array.isArray(s.v) && s.v.length >= 2;
  });

  const area = proj && proj.d && points.length
    ? `${proj.d} L ${proj.xOf(points[points.length - 1].t).toFixed(2)} ${plotH} L ${proj.xOf(points[0].t).toFixed(2)} ${plotH} Z`
    : '';

  return (
    <div ref={wrapRef}>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 8 }}>
        <div role="group" aria-label="Price range" style={{ display: 'inline-flex', gap: 2, padding: 3, background: C.panel2, border: `1px solid ${C.line}`, borderRadius: 9 }}>
          {available.map((r) => {
            const on = r.id === rangeId;
            return (
              <button key={r.id} type="button" className="ui-button"
                aria-pressed={on}
                aria-label={`Show ${r.label}`}
                onClick={() => { setRangeId(r.id); setHover(null); }}
                style={{
                  background: on ? C.accent : 'transparent', color: on ? '#0C1218' : C.dim,
                  border: 'none', borderRadius: 6, fontSize: 12, fontWeight: on ? 650 : 500,
                  padding: '0 9px', minHeight: 26, cursor: 'pointer', fontFamily: 'inherit',
                }}>
                {r.id}
              </button>
            );
          })}
        </div>
        {change && (
          <span className="mono" style={{
            display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, color: C.text,
            padding: '2px 8px', borderRadius: 999,
            background: change.dir === 'up' ? 'rgba(79,174,134,.14)' : change.dir === 'down' ? 'rgba(224,90,82,.14)' : 'rgba(255,255,255,.05)',
          }}>
            <span aria-hidden="true" style={{ color: dirColor }}>{change.dir === 'up' ? '▲' : change.dir === 'down' ? '▼' : '•'}</span>
            {change.dir === 'up' ? '+' : change.dir === 'down' ? '−' : ''}
            {Math.abs(change.pct).toFixed(2)}%
            <span style={{ color: C.faint, fontWeight: 500 }}>over {rangeLabel}</span>
          </span>
        )}
      </div>

      {empty || !proj || !band ? (
        <div style={{ fontSize: 12, color: C.faint, padding: '12px 0' }}>
          No price history for this range.
        </div>
      ) : (
        <svg
          ref={svgRef}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          style={{ display: 'block', overflow: 'visible', cursor: 'crosshair' }}
          role="img"
          aria-label={`${quote?.ticker || 'Price'} chart, ${rangeLabel}: ${points.length} points, ${change ? `${change.pct.toFixed(2)} percent` : 'no change computed'}.`}
          onMouseMove={onMove}
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id={`sc-${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={dirColor} stopOpacity="0.22" />
              <stop offset="1" stopColor={dirColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          <g transform={`translate(0, ${PAD_Y})`}>
            {/* The baseline the change is measured against, always inside
                the frame so the reader can see what "up" is up from. A solid
                hairline, named at its right end. */}
            {baseline != null && (
              <>
                <line x1="0" x2={width} y1={proj.yOf(baseline)} y2={proj.yOf(baseline)}
                  stroke={C.faint} strokeWidth="1" opacity="0.55" />
                {!compact && (
                  <text x={width - 2} y={proj.yOf(baseline) - 5} textAnchor="end" fill={C.faint} fontSize="11">
                    {rangeId === '1D' ? 'prev. close' : 'start of range'}
                  </text>
                )}
              </>
            )}
            <path d={area} fill={`url(#sc-${gid})`} />
            <path d={proj.d} fill="none" stroke={dirColor} strokeWidth="2"
              strokeLinejoin="round" strokeLinecap="round" />
            {shown && (
              <>
                {hover && (
                  <line x1={proj.xOf(shown.t)} x2={proj.xOf(shown.t)} y1={-PAD_Y} y2={plotH + PAD_Y}
                    stroke={C.dim} strokeWidth="1" opacity="0.6" />
                )}
                <circle cx={proj.xOf(shown.t)} cy={proj.yOf(shown.v)} r="4" fill={dirColor} stroke={C.panel} strokeWidth="2" />
              </>
            )}
          </g>
        </svg>
      )}

      <div style={{ fontSize: 12, color: C.faint, marginTop: 6, lineHeight: 1.55 }}>
        {shown && (
          <span style={{ color: hover ? C.text : C.dim }}>
            <b className="mono" style={{ fontWeight: 600, color: C.text }}>{formatPrice({ price: shown.v, currency: quote?.currency })}</b>
            {' · '}
            {new Date(shown.t).toLocaleString('en-US', {
              month: 'short', day: 'numeric',
              ...(rangeId === '1D' ? { hour: 'numeric', minute: '2-digit' } : {}),
            })}
          </span>
        )}
        {!hover && status.when && (
          <span> · {status.label.toLowerCase()}{status.age ? `, ${status.age}` : ''}</span>
        )}
        {hover && <span> · move along the line to read any point</span>}
      </div>
    </div>
  );
}
