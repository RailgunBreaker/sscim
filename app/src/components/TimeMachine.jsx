import { useMemo } from 'react';
import { C } from '../theme.js';
import { Disclosure } from '../ui/primitives.jsx';
import { useVault } from '../data/VaultContext.jsx';
import { reviewDateISO } from '../engine/buildModel.js';
import { eventImpacts } from '../engine/timeseries.js';
import { getEventAssumption } from '../engine/event-assumptions.js';
import { riskColor } from '../utils/colors.js';
import Icon from '../ui/Icon.jsx';

/* ====================================================================
   TimeMachine — review the chain as it actually stood on a past date.

   This replaces the what-if machinery with the other question, which the
   data can actually answer: not "what if a quake hit Kyushu" but "what did
   the chain look like the week it did". Everything re-derives — the map,
   the stage fields, the country readings, the index — through the engine's
   own back-dating rule (eventsAsOf), so a reviewed date is a real past
   state of the model and not today's numbers with a different caption.

   Two ways in, deliberately:

     the slider   continuous review. Drag anywhere in the record.
     the markers  every reviewed event, at its own date, sized by the
                  MARGINAL contribution it made to the index that day
                  (timeseries.js eventImpacts — the index with the event,
                  minus the same date without it). Clicking one snaps the
                  slider to that date and pins the event.

   Marginal, not standalone, and the difference matters: propagation
   combines through a bounded, saturating operator, so two severity-7 incidents on the
   same stages do not move the index twice as far as one. The marginal
   figure is what that event actually added to the number that was
   published.

   The index is NOT re-derived here. Every figure comes from the engine's
   own chainIndexAt / indexOf, so this panel and the history chart cannot
   disagree.
   ==================================================================== */

/* A decade of daily steps is more resolution than the data supports (the
   record thins out badly before ~2020) and more than a slider can express.
   Three years of review covers every event dense enough to be worth
   scrubbing through; older ones are still reachable from their markers. */
const MAX_REVIEW_DAYS = 1100;
const MARKER_LIMIT = 60;

export default function TimeMachine({ asOfDaysAgo, setAsOfDaysAgo, setSel, selectedId, variant }) {
  const { engine } = useVault();

  const spanDays = Math.min(engine.longSpanDays || MAX_REVIEW_DAYS, MAX_REVIEW_DAYS);

  /* Marginal per-event attribution, computed once. Only events inside the
     reviewable span get a marker; the rest stay in the history panel. */
  const markers = useMemo(() => {
    const impacts = eventImpacts(engine, getEventAssumption);
    return impacts
      // Only scored events get a marker: an excluded event contributes
      // exactly 0 to the index, so a mark for it would claim a movement the
      // model never made. They stay visible in the intelligence feed.
      .filter((im) => im.operational && (im.daysAgo ?? 0) <= spanDays && (im.daysAgo ?? 0) >= 0)
      .sort((a, b) => Math.abs(b.marginal ?? 0) - Math.abs(a.marginal ?? 0))
      .slice(0, MARKER_LIMIT)
      .map((im) => ({ ...im, dateISO: reviewDateISO(engine, im.daysAgo) }));
  }, [engine, spanDays]);

  const maxMarginal = useMemo(
    () => markers.reduce((m, im) => Math.max(m, Math.abs(im.marginal ?? 0)), 0.001),
    [markers],
  );

  const live = !asOfDaysAgo;
  const shownDate = reviewDateISO(engine, asOfDaysAgo);
  const indexThen = engine.chainIndexAt(asOfDaysAgo || 0);

  // The slider runs left-to-right as past-to-present, which is how a reader
  // expects time to run; the underlying value is an offset backwards, so it
  // is inverted on the way in and out rather than in the model.
  const sliderValue = spanDays - (asOfDaysAgo || 0);

  /* Year boundaries along the track, so a mark has a date you can read
     without hovering it. One that would crowd "Now" at the right end is
     left off. */
  const yearTicks = useMemo(() => {
    const today = Date.parse(reviewDateISO(engine, 0));
    if (!Number.isFinite(today) || !spanDays) return [];
    const DAY = 86400000;
    const startYear = new Date(today - spanDays * DAY).getUTCFullYear() + 1;
    const out = [];
    for (let y = startYear; y <= new Date(today).getUTCFullYear(); y++) {
      const daysAgo = (today - Date.UTC(y, 0, 1)) / DAY;
      const pos = ((spanDays - daysAgo) / spanDays) * 100;
      if (pos > 2 && pos < 90) out.push({ label: String(y), pos });
    }
    return out;
  }, [engine, spanDays]);
  const onSlide = (v) => setAsOfDaysAgo(Math.max(0, spanDays - Number(v)));

  const shell = variant === 'shell';
  return (
    <div className={shell ? 'ctx-time' : 'cbar'} style={shell ? { minWidth: 0 } : { padding: '12px 16px' }}>
      <div className={shell ? 'ctx-card' : undefined} style={shell ? {
        padding: '10px 14px 6px', height: '100%', borderColor: live ? undefined : C.copperDim,
        boxShadow: live ? 'none' : '0 0 0 3px rgba(127,163,216,.10)',
      } : {
        background: C.panel, border: `1px solid ${live ? C.line : C.copperDim}`, borderRadius: 12,
        padding: '10px 14px 6px', boxShadow: live ? '0 1px 2px rgba(0,0,0,.28), inset 0 1px 0 rgba(255,255,255,.035)' : '0 0 0 3px rgba(127,163,216,.12)',
      }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px 10px', flexWrap: 'wrap' }}>
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, fontSize: 12, fontWeight: 600,
          padding: '2px 10px', borderRadius: 999,
          color: live ? C.dim : C.copper,
          background: live ? 'rgba(255,255,255,.04)' : 'rgba(127,163,216,.14)',
          border: `1px solid ${live ? C.line : C.copperDim}`,
        }}>
          <Icon name={live ? 'clock' : 'undo'} size={13} />
          {live ? 'LIVE' : 'REVIEWING'}
        </span>
        <span className="mono" style={{ fontSize: 13, color: live ? C.dim : C.text, fontWeight: live ? 500 : 700, flexShrink: 0 }}>
          {shownDate}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, color: C.dim, flexShrink: 0 }}>
          <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', background: riskColor(indexThen) }} />
          index <b className="mono" style={{ color: C.text, fontSize: 14 }}>{indexThen.toFixed(2)}</b>
        </span>

        <button type="button" onClick={() => setAsOfDaysAgo(0)} disabled={live} className="ui-button"
          style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, padding: '0 12px', minHeight: 30, borderRadius: 8, fontFamily: 'inherit',
            cursor: live ? 'default' : 'pointer', fontWeight: live ? 500 : 700,
            background: live ? 'transparent' : C.copper, color: live ? C.faint : '#101214',
            border: `1px solid ${live ? C.line : C.copper}`, opacity: live ? 0.5 : 1 }}>
          <Icon name="undo" size={13} />
          Return to live
        </button>
      </div>

      {/* --- one track: event marks above, the slider on it, years below ---
          The marks and the slider used to sit in different boxes, so a mark
          and the date the slider gave for it were not in the same place.
          They share one track now, inset by half the slider thumb so the
          thumb's centre and a mark's centre agree on a date. */}
      <div style={{ marginTop: 6 }}>
        <div style={{ position: 'relative', height: 26, margin: '0 8px' }}>
          <div style={{ position: 'absolute', left: 0, right: 0, bottom: 1, height: 1, background: C.line }} />
          {!live && (
            <div aria-hidden="true" style={{ position: 'absolute', left: `${(sliderValue / (spanDays || 1)) * 100}%`, bottom: 0, width: 2, height: 26, marginLeft: -1, background: C.copper, borderRadius: 1, opacity: 0.8 }} />
          )}
          {markers.map((im) => {
            const pos = spanDays ? ((spanDays - im.daysAgo) / spanDays) * 100 : 100;
            const mag = Math.abs(im.marginal ?? 0) / maxMarginal;
            const h = 6 + 16 * mag;
            const on = selectedId === im.id;
            const adverse = (im.marginal ?? 0) >= 0;
            return (
              <button key={im.id} type="button" className="tm-mark"
                onClick={() => { setAsOfDaysAgo(im.daysAgo); setSel({ type: 'event', id: im.id }); }}
                title={`${im.dateISO} · ${im.title}\nmarginal contribution to the index that day: ${(im.marginal ?? 0) >= 0 ? '+' : ''}${(im.marginal ?? 0).toFixed(3)}`}
                aria-label={`Review ${im.dateISO}: ${im.title}`}
                aria-pressed={on}
                style={{
                  position: 'absolute', left: `${pos}%`, transform: 'translateX(-50%)',
                  bottom: 0, width: 12, height: 26, padding: 0, minHeight: 0, zIndex: on ? 2 : 1,
                  background: 'transparent', border: 'none', cursor: 'pointer',
                }}>
                <span aria-hidden="true" style={{
                  position: 'absolute', left: '50%', bottom: 2, transform: 'translateX(-50%)',
                  width: on ? 4 : 2, height: h, borderRadius: 1,
                  background: on ? C.text : adverse ? C.amber : C.green,
                  opacity: on ? 1 : 0.4 + 0.5 * mag,
                }} />
              </button>
            );
          })}
        </div>
        <input type="range" min="0" max={spanDays} step="1" value={sliderValue}
          onChange={(e) => onSlide(e.target.value)}
          aria-label="Review the chain as of a past date"
          aria-valuetext={shownDate}
          style={{ width: '100%', display: 'block', margin: 0 }} />
        <div aria-hidden="true" style={{ position: 'relative', height: 16, margin: '0 8px', fontSize: 12, color: C.faint }}>
          {yearTicks.map(({ label, pos }) => (
            <span key={label} style={{ position: 'absolute', left: `${pos}%`, transform: 'translateX(-50%)', whiteSpace: 'nowrap' }}>{label}</span>
          ))}
          <span style={{ position: 'absolute', right: 0, whiteSpace: 'nowrap' }}>Now</span>
        </div>
      </div>

      {/* This paragraph is a methodological caveat, not an instruction, and
          it was three lines of permanent text above the graph. At 375px the
          page chrome reached 780 of 812 pixels before any content appeared,
          and this block was the largest single contributor. The caveat is
          not hidden — it is one click away, which is where a caveat that a
          reader has not asked for belongs. The state sentence, which says
          WHAT IS ON SCREEN rather than how to read it, stays visible. */}
      {live ? (
        <Disclosure summary="How to read this timeline" style={{ marginTop: 2 }}>
          Drag to review the chain as it stood on any date in the last{' '}
          {Math.round(spanDays / 30)} months, or click an event marker. Marker
          height is that event&rsquo;s marginal contribution to the index on its own
          date — what it added to the published number, not its standalone size.
        </Disclosure>
      ) : (
        <div style={{ fontSize: 12, color: C.faint, lineHeight: 1.6, marginTop: 2, paddingBottom: 4 }}>
          {`Showing the model re-derived for ${shownDate}: ${engine.eventsAsOf(asOfDaysAgo).length} event(s) inside the decay window on that date. This is a past state of the record, not a hypothesis.`}
        </div>
      )}
      </div>
    </div>
  );
}
