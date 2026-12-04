import Icon from '../../ui/Icon.jsx';

/* The status bar: where the figures came from, which model drew them, and
   anything wrong with either. It makes every statement the old footer
   made, in one line along the bottom of the frame, with the long form of
   each in its tooltip. A warning is never shortened away: a stale API or
   a failed graph check is coloured and stays on screen at every width. */
export default function StatusBar({ model, source, gaps }) {
  const isStatic = source === 'static';
  const sourceNote = isStatic
    ? 'STATIC SNAPSHOT — the vault API is not reachable from here, so this page is reading the dataset frozen into the build. Complete and real, but not continuously updated.'
    : 'LIVE VAULT — figures read from the vault API.';
  const disclaimer = `Supply-chain sensitivity and comparison analysis (data as of ${model.datasetAsOf}) — not a calibrated, causal, or probabilistic forecast, and not investment advice.`;

  return (
    <footer className="statusbar">
      <span className="sb-brand"><Icon name="shield" size={13} />SSCIM INTELLIGENCE</span>
      <span className={isStatic ? 'sb-warn' : ''} title={sourceNote}>
        <span className="sb-dot" aria-hidden="true" />
        {isStatic ? 'Static snapshot' : 'Live vault'}
      </span>
      <span title={disclaimer}>Data as of {model.datasetAsOf}</span>
      <span className="sb-opt mono" title="Model version">{model.modelVersion}</span>
      {gaps?.stale && <span className="sb-warn" title={gaps.message}><Icon name="alert" size={13} />STALE VAULT API — {gaps.message}</span>}
      {!model.graphValid && (
        <span className="sb-bad"><Icon name="alert" size={13} />MODEL DIAGNOSTIC: the stage graph failed validation — <a href="docs/METHODOLOGY.md.html">Methodology</a></span>
      )}
      <span className="sb-grow sb-trunc" title={disclaimer}>Not a forecast, not investment advice</span>
      <a href="docs/reference/EVIDENCE-COVERAGE.md.html"><Icon name="checkCircle" size={13} />Evidence coverage</a>
      <a href="docs/reference/SOURCE-REGISTER.md.html"><Icon name="book" size={13} />Source register</a>
      <span className="sb-opt">Map data © OpenStreetMap contributors</span>
    </footer>
  );
}
