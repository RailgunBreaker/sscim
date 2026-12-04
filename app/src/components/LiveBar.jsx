import { C } from '../theme.js';
import { t } from '../i18n/index.js';
import { riskColor } from '../utils/colors.js';
import Spark from './Spark.jsx';
import Icon from '../ui/Icon.jsx';

/* ====================================================================
   LiveBar — the status strip. What you are looking at, and how far it is
   from the live reading.

   Replaces the old scenario bar. The dashboard no longer authors what-ifs:
   preset scenarios, the draft composer, the builder modal and propagation
   playback are gone. What is left is a live read of the vault, an optional
   review of a past date, and one bounded hypothesis — a hazard you place
   on the map yourself.

   Those three states are visually distinct on purpose, because the worst
   failure mode of a dashboard like this is a reader quoting a hypothetical
   number as an observed one. Live is quiet; a reviewed date is copper; an
   applied hazard is amber with the word HAZARD in it and a one-click exit.

   AND THE FOURTH THING THE LABEL HAS TO SAY: where the data came from.
   This strip said "● LIVE" whenever no hazard and no history review were
   active — including on the GitHub Pages deploy, which has no API to
   reach and is reading the static snapshot that shipped with the build.
   A static site asserting "LIVE" is the same class of misrepresentation
   as a hypothesis quoted as an observation, so the two sources are now
   distinguished:

     live vault      the API answered; the reading updates when it does
     static snapshot the API is unreachable; this is the dataset frozen
                     into the build, with its own date shown

   The static state is informative, not alarming — the fallback works, the
   figures are real, and the only thing that is untrue is the word "live".
   History review stays a separate label from both, because reviewing a
   past date is a different claim from where today's data came from.

   The current-value readout uses model.activeChainIndex (which includes any
   hazard), and states the baseline separately whenever the two differ. The
   sparkline stays baseline history: neither a hypothesis nor a review of
   the past rewrites the record.
   ==================================================================== */

export default function LiveBar({ model, whatChanged, hazard, onClearHazard, source, variant }) {
  const { history, baselineChainIndex, activeChainIndex, chainIndexDelta, scenarioActive, reviewing, eventsInWindow } = model;
  const prev7 = history[history.length - 8];
  const baselineDelta7d = baselineChainIndex - prev7;
  const isStatic = source === 'static';

  const tone = scenarioActive ? { bg: '#2B2318', border: C.amber, text: C.amber, label: 'Hazard applied' }
    : reviewing ? { bg: '#191E24', border: C.copperDim, text: C.copper, label: 'History review' }
      : isStatic ? { bg: 'transparent', border: C.line, text: C.dim, label: 'Static snapshot' }
        : { bg: 'transparent', border: C.line, text: C.dim, label: 'Live vault' };

  const sourceNote = isStatic
    ? `Static snapshot — the vault API is not reachable from here, so this is the dataset frozen into the build (data as of ${model.datasetAsOf}). Figures are real and complete; they do not update until the site is rebuilt.`
    : `Live vault — figures are read from the vault API (data as of ${model.datasetAsOf}).`;

  /* HIERARCHY. This row answers, in order: what is the current reading,
     what moved it, and where the numbers came from — as three cards, so
     each answer has its own place and the number a reader came for is the
     largest thing on the row.

     December 2026: the cards replace one long run-on line. The tone of the
     whole strip (quiet, reviewing, hazard) is unchanged and still carried
     by a word as well as a colour. */
  const card = {
    background: C.panel, border: `1px solid ${tone.border === C.line ? C.line : tone.border}`, borderRadius: 12,
    padding: '10px 14px', boxShadow: '0 1px 2px rgba(0,0,0,.28), inset 0 1px 0 rgba(255,255,255,.035)', minWidth: 0,
  };
  const label = { fontSize: 12, color: C.faint, display: 'inline-flex', alignItems: 'center', gap: 6 };
  const delta = scenarioActive ? chainIndexDelta : baselineDelta7d;
  const deltaText = scenarioActive
    ? `${chainIndexDelta >= 0 ? '+' : ''}${chainIndexDelta.toFixed(2)} vs ${baselineChainIndex.toFixed(2)} without the hazard`
    : `${baselineDelta7d >= 0 ? '+' : ''}${Number.isFinite(baselineDelta7d) ? baselineDelta7d.toFixed(2) : '—'} over 7 days`;

  /* The desktop frame: two cards in the view's context row. Where the data
     came from moved to the status bar along the bottom of the frame, which
     is on screen in every view rather than only this one. */
  if (variant === 'shell') {
    const accent = scenarioActive ? C.amber : reviewing ? C.copper : null;
    return (
      <>
        <div className="ctx-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6, borderColor: accent || undefined }}>
          <div className="ctx-label" style={{ color: accent || undefined }}>
            <Icon name="activity" size={13} />
            {reviewing || scenarioActive ? tone.label : 'Chain index'}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexShrink: 0 }}>
              <b className="mono" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1, letterSpacing: '-.02em', color: riskColor(activeChainIndex) }}>
                {activeChainIndex.toFixed(2)}
              </b>
              <span className="mono" style={{ fontSize: 12, color: C.faint }}>/ 10</span>
            </div>
            <span style={{ marginLeft: 'auto', minWidth: 0 }}><Spark data={history} width={104} height={32} /></span>
          </div>
          <span className="mono" style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, alignSelf: 'flex-start',
            padding: '1px 8px', borderRadius: 999, whiteSpace: 'nowrap', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis',
            color: scenarioActive ? C.amber : C.dim,
            background: scenarioActive ? 'rgba(223,168,61,.12)' : 'rgba(255,255,255,.05)',
          }} title={deltaText}>
            {Number.isFinite(delta) && Math.abs(delta) >= 0.005
              ? <Icon name="arrowUp" size={11} style={{ transform: delta > 0 ? 'none' : 'rotate(180deg)', flexShrink: 0 }} />
              : null}
            {deltaText}
          </span>
        </div>

        <div className="ctx-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4, borderColor: scenarioActive ? C.amber : undefined }}>
          <div className="ctx-label" style={{ width: '100%', whiteSpace: 'nowrap' }}>
            <Icon name="bolt" size={13} />What changed
            <span style={{ marginLeft: 'auto', display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}
              title={`${eventsInWindow} event${eventsInWindow === 1 ? '' : 's'} inside the scoring window. ${sourceNote}`}>
              <Icon name="list" size={13} />{eventsInWindow}<span className="sr"> events in window</span>
            </span>
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.5, color: scenarioActive ? C.amber : C.text, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }} title={whatChanged}>
            {whatChanged}
          </div>
          {scenarioActive && onClearHazard && (
            <button type="button" onClick={onClearHazard} className="ui-button"
              title={hazard?.desc || 'Remove the hazard overlay and return to the observed reading'}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start', fontSize: 13, padding: '4px 12px', marginTop: 4, borderRadius: 8, fontFamily: 'inherit', cursor: 'pointer', fontWeight: 600, background: C.amber, color: '#101214', border: `1px solid ${C.amber}` }}>
              <Icon name="x" size={14} />
              Clear hazard
            </button>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="kpi-strip" style={{
      background: tone.bg, color: tone.text, lineHeight: 1.45,
      padding: '12px 16px 0', display: 'grid', gap: 12,
      gridTemplateColumns: 'minmax(260px, auto) minmax(0, 1fr) auto', alignItems: 'stretch',
    }}>
      {/* 1 — the current result, and what KIND of reading it is */}
      <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 16 }}>
        <div>
          <div style={label}>
            <Icon name="activity" size={13} />
            {reviewing || scenarioActive ? tone.label : 'Chain index'}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px 10px', marginTop: 2, flexWrap: 'wrap' }}>
            <b className="mono" style={{ fontSize: 30, fontWeight: 700, lineHeight: 1.05, letterSpacing: '-.02em', color: riskColor(activeChainIndex) }}>
              {activeChainIndex.toFixed(2)}
            </b>
            <span className="mono" style={{
              display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12, fontWeight: 600,
              padding: '2px 8px', borderRadius: 999, whiteSpace: 'nowrap',
              color: scenarioActive ? C.amber : C.dim,
              background: scenarioActive ? 'rgba(223,168,61,.12)' : 'rgba(255,255,255,.05)',
              border: `1px solid ${scenarioActive ? 'rgba(223,168,61,.4)' : C.line}`,
            }}>
              {Number.isFinite(delta) && Math.abs(delta) >= 0.005
                ? <Icon name="arrowUp" size={11} style={{ transform: delta > 0 ? 'none' : 'rotate(180deg)' }} />
                : null}
              {scenarioActive
                ? `${chainIndexDelta >= 0 ? '+' : ''}${chainIndexDelta.toFixed(2)} vs ${baselineChainIndex.toFixed(2)} without the hazard`
                : `${baselineDelta7d >= 0 ? '+' : ''}${Number.isFinite(baselineDelta7d) ? baselineDelta7d.toFixed(2) : '—'} over 7 days`}
            </span>
          </div>
        </div>
        <span style={{ marginLeft: 'auto', flexShrink: 0 }}><Spark data={history} width={96} height={32} /></span>
      </div>

      {/* 2 — what moved it */}
      <div style={{ ...card, fontSize: 13, color: C.text, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={label}><Icon name="bolt" size={13} />What changed</div>
        <div style={{ marginTop: 2, color: scenarioActive ? C.amber : C.text, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }} title={whatChanged}>
          {whatChanged}
        </div>
      </div>

      {/* 3 — where it came from, and the one action */}
      <div style={{ ...card, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6, fontSize: 12, color: C.faint }}>
        <span
          title={sourceNote}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start',
            border: `1px solid ${tone.border}`, borderRadius: 999, padding: '2px 10px', color: tone.text,
            background: 'rgba(255,255,255,.03)',
          }}
        >
          <span aria-hidden="true" style={{ width: 6, height: 6, borderRadius: '50%', background: tone.text }} />
          {isStatic ? 'Static snapshot' : 'Live vault'}
          {` · ${model.datasetAsOf}`}
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Icon name="list" size={13} />
          {eventsInWindow} event{eventsInWindow === 1 ? '' : 's'} in window
        </span>
        {scenarioActive && onClearHazard && (
          <button type="button" onClick={onClearHazard} className="ui-button"
            title={hazard?.desc || 'Remove the hazard overlay and return to the observed reading'}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, alignSelf: 'flex-start', fontSize: 13, padding: '5px 12px', borderRadius: 8, fontFamily: 'inherit', cursor: 'pointer', fontWeight: 600, background: C.amber, color: '#101214', border: `1px solid ${C.amber}` }}>
            <Icon name="x" size={14} />
            Clear hazard
          </button>
        )}
      </div>
    </div>
  );
}
