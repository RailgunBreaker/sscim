import { useMemo, useState, useRef, useEffect } from 'react';
import { C } from '../theme.js';
import { color, space, font, radius, typeStyle, tabular } from '../ui/tokens.js';
import { Button, IconButton, StatusBadge } from '../ui/primitives.jsx';
import { t } from '../i18n/index.js';
import { useVault } from '../data/VaultContext.jsx';
import { MODEL_VERSION } from '../engine/registry.js';
import SearchBox from './SearchBox.jsx';
import Icon from '../ui/Icon.jsx';
import Freshness from './Freshness.jsx';

/* The header used to carry, in order: the logo, a build label reading
   "v4 · OSM MAP · COMPANY SPREAD", the full product name, three unlabelled
   counts, a host-only count, the dataset date, a freshness string, four
   language buttons, search, and three actions — twelve things competing at
   10 to 11.5px.

   The build label was the worst of them. It was two model versions and one
   application version out of date, and it read like something left in by
   accident, because it was.

   What stays in the bar: identity, one status, search, and the actions a
   reader came to use. Everything else moved into the About disclosure,
   which is where a reader goes when they want to know what they are
   looking at rather than to do something. */

export default function Header({
  lang, setLang, setSel, setShowGuide, setShowBriefing, tourTarget,
  shell, inspectorOpen, setInspectorOpen, reviewDate, onReturnLive,
}) {
  const { data, engine } = useVault();
  const { COMPANIES, COUNTRY_NAMES } = data;
  const [aboutOpen, setAboutOpen] = useState(false);

  /* Counted from the snapshot, not typed in. */
  const scope = useMemo(() => {
    const stages = engine.STAGES || data.STAGES || [];
    const countryIds = Object.keys(COUNTRY_NAMES || {});
    const scored = countryIds.filter((id) => stages.some((st) => (st.shares || {})[id] > 0));
    return {
      stages: stages.length,
      companies: COMPANIES.length,
      scored: scored.length,
      hostOnly: countryIds.length - scored.length,
      total: countryIds.length,
      facilities: (data.FACILITIES || []).length,
      events: (data.EVENTS || []).length,
    };
  }, [engine, data, COMPANIES, COUNTRY_NAMES]);

  const datasetAsOf = engine.MODEL_PRIORS?.datasetAsOf ?? null;

  /* The header's height is published as a CSS variable, so the sticky
     industry-flow rail can sit directly beneath it at any width the header
     happens to wrap to. */
  const headRef = useRef(null);
  useEffect(() => {
    const el = headRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(() => {
      document.documentElement.style.setProperty('--dash-head-h', `${el.offsetHeight}px`);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <header
      ref={headRef}
      className="dash-head"
      style={{
        borderBottom: `1px solid ${color.border.default}`,
        padding: `${space.sm + 2}px ${space.lg}px`,
        display: 'flex',
        flexWrap: 'wrap',
        gap: space.md,
        alignItems: 'center',
        minHeight: 60,
      }}
    >
      <a
        href="index.html"
        aria-label="SSCIM home"
        style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', flexShrink: 0 }}
      >
        <img
          src="sscim-logo.png"
          alt="SSCIM"
          className="dash-logo"
          style={{ display: 'block', width: 84, height: 'auto', filter: 'grayscale(1) brightness(0) invert(1)' }}
        />
      </a>

      {/* One status, not seven fields: the dataset date and how stale it is,
          together in one pill. The rest is in About. */}
      <div
        style={{
          display: 'inline-flex', alignItems: 'center', gap: space.sm, minWidth: 0,
          padding: '4px 12px', borderRadius: radius.pill,
          border: `1px solid ${color.border.default}`, background: color.surface.sunken,
        }}
      >
        <Icon name="database" size={13} style={{ color: color.text.muted }} />
        <span style={{ ...typeStyle.meta, ...tabular, color: color.text.secondary, whiteSpace: 'nowrap' }}>
          {datasetAsOf ? `Data to ${datasetAsOf}` : 'Data snapshot'}
        </span>
        <span aria-hidden="true" style={{ width: 1, height: 12, background: color.border.control }} />
        <Freshness />
      </div>

      {/* Reviewing a past date changes every figure in every view, so the
          frame says so wherever the reader is, with the way back beside it. */}
      {shell && reviewDate && (
        <span style={{
          display: 'inline-flex', alignItems: 'center', gap: 8, padding: '3px 4px 3px 12px', borderRadius: radius.pill,
          border: `1px solid ${C.copperDim}`, background: 'rgba(127,163,216,.12)', color: C.copper,
          fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap',
        }}>
          <Icon name="clock" size={13} />
          History review · {reviewDate}
          <button type="button" onClick={onReturnLive} className="ui-button" aria-label="Return to the current snapshot" title="Return to the current snapshot"
            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 24, height: 24, padding: 0, border: 0, borderRadius: 999, background: 'transparent', color: C.copper, cursor: 'pointer' }}>
            <Icon name="x" size={13} />
          </button>
        </span>
      )}

      <div className="dash-actions" style={{ marginLeft: 'auto', display: 'flex', gap: space.sm, alignItems: 'center', minWidth: 0 }}>
        <SearchBox setSel={setSel} />
        <LanguagePicker lang={lang} setLang={setLang} />
        {/* On a phone the actions break onto their own row under search. */}
        <span className="dash-break" aria-hidden="true" />
        {/* In the desktop frame, Docs and Help live in the navigation rail. */}
        {!shell && (
          <Button as="a" href="docs.html" variant="quiet" size="sm" title="Documentation library">
            <Icon name="book" size={15} />
            <span className="dash-hide-sm">Docs</span>
          </Button>
        )}
        {!shell && (
          <Button variant="quiet" size="sm" onClick={() => setShowGuide(true)} title={t('Help')}>
            <Icon name="help" size={15} />
            <span className="dash-hide-xs">{t('Help')}</span>
          </Button>
        )}
        <Button
          id="btn-briefing"
          variant="primary"
          size="sm"
          onClick={() => setShowBriefing(true)}
          className={tourTarget === 'btn-briefing' ? 'tour-target ui-button' : 'ui-button'}
        >
          <Icon name="file" size={15} />
          {t('Generate briefing')}
        </Button>
        <AboutMenu
          open={aboutOpen}
          setOpen={setAboutOpen}
          scope={scope}
          datasetAsOf={datasetAsOf}
          tourTarget={tourTarget}
        />
        {shell && (
          <IconButton
            label={inspectorOpen ? 'Hide the details panel' : 'Show the details panel'}
            aria-pressed={Boolean(inspectorOpen)}
            onClick={() => setInspectorOpen((v) => !v)}
            size="sm"
            className="ui-button"
            style={inspectorOpen ? { color: C.copper, borderColor: C.copperDim } : undefined}
          >
            <Icon name="panelRight" size={16} />
          </IconButton>
        )}
      </div>
    </header>
  );
}

/* Four languages, as a labelled group rather than four loose buttons. The
   codes are the language's own name, which is what a reader scanning for
   their language looks for. */
function LanguagePicker({ lang, setLang }) {
  const LANGS = [['en', 'EN', 'English'], ['zh', '简', '简体中文'], ['tw', '繁', '繁體中文'], ['ja', '日', '日本語']];
  return (
    <div
      role="radiogroup"
      aria-label="Language"
      style={{
        display: 'flex',
        gap: 2,
        padding: 3,
        background: color.surface.sunken,
        border: `1px solid ${color.border.default}`,
        borderRadius: radius.lg - 2,
      }}
    >
      {LANGS.map(([l, short, full]) => {
        const active = lang === l;
        return (
          <button
            key={l}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={full}
            title={full}
            onClick={() => setLang(l)}
            className="ui-button"
            style={{
              background: active ? color.state.accent : 'transparent',
              color: active ? color.text.onAccent : color.text.secondary,
              border: 'none',
              borderRadius: radius.md - 2,
              padding: `0 ${space.sm}px`,
              minHeight: 26,
              minWidth: 28,
              fontSize: font.size.meta,
              fontWeight: active ? font.weight.semibold : font.weight.regular,
              fontFamily: 'inherit',
              cursor: 'pointer',
            }}
          >
            {short}
          </button>
        );
      })}
    </div>
  );
}

/* Everything the old header shouted, in a panel a reader opens on purpose:
   scope counts with their meanings spelled out, the dataset date, the model
   identifier, the application version, and the routes into the
   documentation. */
function AboutMenu({ open, setOpen, scope, datasetAsOf, tourTarget }) {
  const ref = useRef(null);
  const btnRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (ref.current?.contains(e.target) || btnRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btnRef.current?.focus(); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open, setOpen]);

  return (
    <div style={{ position: 'relative' }}>
      <IconButton
        ref={btnRef}
        label="About this model and dataset"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
        id="btn-methodology"
        className={tourTarget === 'btn-methodology' ? 'tour-target ui-button' : 'ui-button'}
        size="sm"
      >
        <Icon name="info" size={16} />
      </IconButton>

      {open && (
        <div
          ref={ref}
          role="dialog"
          aria-label="About this model and dataset"
          style={{
            position: 'absolute',
            top: 'calc(100% + 8px)',
            right: 0,
            zIndex: 1300,
            width: 340,
            maxWidth: 'calc(100vw - 32px)',
            background: color.surface.panel,
            border: `1px solid ${color.border.default}`,
            borderRadius: radius.xl,
            boxShadow: '0 18px 48px rgba(0,0,0,.5), 0 4px 12px rgba(0,0,0,.3)',
            padding: space.lg + 4,
          }}
        >
          <h2 style={{ ...typeStyle.heading, margin: `0 0 ${space.sm}px` }}>About this view</h2>
          <p style={{ ...typeStyle.secondary, margin: `0 0 ${space.md}px` }}>
            Semiconductor Supply Chain Intelligence Map. Scores are bounded comparative
            exposure estimates from an uncalibrated research model — not probabilities,
            losses or forecasts.
          </p>

          <dl style={{ margin: 0, display: 'grid', gridTemplateColumns: 'auto 1fr', gap: `${space.xs}px ${space.md}px` }}>
            <Row label="Dataset" value={datasetAsOf ?? '—'} />
            <Row label="Chain stages" value={scope.stages} />
            <Row label="Companies" value={scope.companies} />
            <Row label="Facilities" value={scope.facilities} />
            <Row
              label="Countries scored"
              value={scope.scored}
              note={`${scope.hostOnly} more host facilities but carry no production share, so they contribute to no score`}
            />
            <Row label="Events on record" value={scope.events} />
            <Row label="Model" value={MODEL_VERSION} mono />
            <Row label="Application" value={__APP_VERSION__} mono />
          </dl>

          <div style={{ display: 'flex', gap: space.sm, marginTop: space.lg, flexWrap: 'wrap' }}>
            <Button as="a" href="docs/METHODOLOGY.md.html" variant="secondary" size="sm">Methodology</Button>
            <Button as="a" href="docs/MODEL_V7_SPEC.md.html" variant="quiet" size="sm">Full specification</Button>
            <Button as="a" href="docs/" variant="quiet" size="sm">All documentation</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ label, value, note, mono }) {
  return (
    <>
      <dt style={{ ...typeStyle.meta, whiteSpace: 'nowrap' }}>{label}</dt>
      <dd style={{ margin: 0, ...typeStyle.secondary, ...tabular, color: color.text.primary, fontFamily: mono ? font.mono : 'inherit', fontSize: mono ? font.size.meta : font.size.secondary, wordBreak: mono ? 'break-all' : 'normal' }}>
        {value}
        {note && <div style={{ ...typeStyle.meta, marginTop: 2, fontFamily: 'inherit' }}>{note}</div>}
      </dd>
    </>
  );
}
