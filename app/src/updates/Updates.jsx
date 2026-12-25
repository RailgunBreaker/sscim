import { useMemo, useState } from 'react';
import { RELEASES, KIND_LABEL, KIND_COLOR } from '../data/releases.js';
import { T, LANG_LABELS } from './i18n.js';
import SiteMap from '../components/SiteMap.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import Icon from '../ui/Icon.jsx';
import { useScrollSpy, BackToTop, TOC_CSS } from '../components/ReadingAids.jsx';
import { BASE_CSS, FOOT_CSS } from '../ui/css.js';

/* ====================================================================
   Updates — the public changelog.

   Every date on this page is the date the work actually landed in the
   repository, and every entry says what was built rather than what it
   means. Each release also carries a "still doesn't know" block, so a
   reader who only ever reads this page comes away with an accurate sense
   of what the tool can and cannot do.

   The page chrome is translated; the release entries themselves are kept
   in English and labelled as such.

   December 2026 redesign: each release is a card on the timeline, with its
   version and date as badges; the kinds of change can be filtered (a reader
   looking for fixes should not have to read past every addition); and a
   release index on the right tracks where you are on a long page.
   ==================================================================== */

const STYLE = `
${BASE_CSS}
${FOOT_CSS}
${TOC_CSS}

.lead-in{padding:var(--s8) 0 var(--s6);border-bottom:1px solid var(--rule)}
.lead-in .eyebrow{color:var(--accent);display:inline-flex;align-items:center;gap:8px}
.lead-in h1{font-size:clamp(32px,4vw,50px);line-height:1.06;letter-spacing:-.032em;margin-top:var(--s4);font-weight:700}
.lead-in h1 em{font-style:normal;color:var(--accent)}
.lead-in .lede{margin-top:var(--s4);max-width:62ch}
.lead-in .callout{margin-top:var(--s5);max-width:72ch}

.layout{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:var(--s8);align-items:start;padding-top:var(--s6)}

.filters{display:flex;align-items:center;gap:var(--s2);flex-wrap:wrap;position:sticky;top:var(--head-h);z-index:5;padding:var(--s3) 0;background:var(--glass);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border-bottom:1px solid var(--rule-soft);margin-bottom:var(--s5)}
.filters > span{font-size:var(--t-meta);color:var(--ink-3);margin-right:var(--s1)}
.filters .chip i{width:7px;height:7px;border-radius:50%;display:inline-block}

.timeline{position:relative;max-width:880px}
.timeline::before{content:"";position:absolute;left:7px;top:10px;bottom:var(--s6);width:2px;background:linear-gradient(var(--accent-dim),var(--rule) 30%,var(--rule-soft))}

.rel{position:relative;padding:0 0 var(--s6) var(--s6)}
.rel::before{
  content:"";position:absolute;left:0;top:22px;width:16px;height:16px;border-radius:50%;
  background:var(--page);border:2px solid var(--control);box-shadow:0 0 0 4px var(--page);
}
.rel.first::before{border-color:var(--accent);background:var(--accent)}
.rel .card{padding:var(--s5)}
.relhead{display:flex;align-items:center;gap:var(--s2);flex-wrap:wrap}
.relhead .badge{font-variant-numeric:tabular-nums}
.relhead .ver{font-family:var(--mono)}
.relhead .count{margin-left:auto;font-size:var(--t-meta);color:var(--ink-3)}
.rel h2{font-size:var(--t-h2);line-height:1.22;margin:var(--s3) 0 var(--s2);letter-spacing:-.02em}
.rel .relled{font-size:var(--t-body);color:var(--ink-2);line-height:1.65;max-width:70ch;margin-bottom:var(--s4)}

.changes{list-style:none;margin:0;padding:0;display:grid;gap:2px}
.changes > li{
  display:grid;grid-template-columns:7.5rem minmax(0,1fr);gap:var(--s2) var(--s4);
  padding:var(--s3);border-radius:var(--r2);align-items:baseline;
}
.changes > li:nth-child(odd){background:var(--sunken)}
.changes .kind{display:inline-flex;align-items:center;gap:7px;font-size:var(--t-meta);font-weight:600;color:var(--ink-2)}
.changes .kind i{width:7px;height:7px;border-radius:50%;flex-shrink:0;display:inline-block}
.changes p{font-size:var(--t-small);color:var(--ink-2);line-height:1.65;margin:0}
.empty-kind{font-size:var(--t-small);color:var(--ink-3);padding:var(--s3);border:1px dashed var(--rule);border-radius:var(--r2)}

.limits{margin-top:var(--s4)}
.limits b{display:block;font-size:var(--t-meta);color:var(--ink);margin-bottom:3px;font-weight:650}

.source{padding:var(--s2) 0 var(--s6) var(--s6);max-width:880px}

@media(max-width:1060px){.layout{grid-template-columns:minmax(0,1fr)}.layout > .toc{display:none}}
@media(max-width:640px){
  .lead-in{padding:var(--s6) 0 var(--s5)}
  .rel{padding-left:var(--s5)}
  .timeline::before{left:5px}
  .rel::before{width:12px;height:12px}
  .rel .card{padding:var(--s4)}
  .changes > li{grid-template-columns:minmax(0,1fr);gap:var(--s1)}
  .source{padding-left:0}
}
`;

const KINDS = Object.keys(KIND_LABEL);

export default function Updates() {
  const [lang, setLang] = useState('en');
  const [kind, setKind] = useState('all');
  const t = (key) => T[key][lang] ?? T[key].en;
  const active = useScrollSpy(RELEASES.map((r) => r.id), 160);

  /* How many changes of each kind exist across every release, so a filter
     says what it will show before it is pressed. */
  const kindCounts = useMemo(() => {
    const c = Object.fromEntries(KINDS.map((k) => [k, 0]));
    for (const rel of RELEASES) for (const ch of rel.changes) c[ch.kind] = (c[ch.kind] || 0) + 1;
    return c;
  }, []);
  const total = Object.values(kindCounts).reduce((a, b) => a + b, 0);

  return (
    <>
      <style>{STYLE}</style>

      <SiteHeader
        current="updates"
        labels={{ home: t('navHome'), intro: t('navGuideShort'), docs: t('navDocs'), updates: t('navUpdates') }}
        lang={lang}
        setLang={setLang}
        langLabels={LANG_LABELS}
        theme
        cta={t('navDashboard').replace(/\s*→\s*$/, '')}
      />

      <div className="lead-in glow-bg">
        <div className="shell">
          <span className="eyebrow"><Icon name="spark" size={15} />{t('tag')}</span>
          <h1>{t('h1a')} <em>{t('h1b')}</em></h1>
          <p className="lede">{t('lede')}</p>
          <p className="callout"><Icon name="languages" size={18} /><span>{t('noteEnglish')}</span></p>
        </div>
      </div>

      <div className="shell layout">
        <div>
          <div className="filters" role="group" aria-label="Filter changes by kind">
            <span>{t('filterLabel')}</span>
            <button type="button" className="chip" aria-pressed={kind === 'all'} onClick={() => setKind('all')}>
              {t('allKinds')} <span className="n">{total}</span>
            </button>
            {KINDS.filter((k) => kindCounts[k]).map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? 'all' : k)}>
                <i aria-hidden="true" style={{ background: KIND_COLOR[k] }} />
                {KIND_LABEL[k]} <span className="n">{kindCounts[k]}</span>
              </button>
            ))}
          </div>

          <div className="timeline">
            {RELEASES.map((rel, i) => {
              const shown = kind === 'all' ? rel.changes : rel.changes.filter((ch) => ch.kind === kind);
              return (
                <article key={rel.id} id={rel.id} className={`rel${i === 0 ? ' first' : ''}`}>
                  <div className="card">
                    <div className="relhead">
                      {i === 0 && <span className="badge badge-accent"><span className="dot" aria-hidden="true" />{t('newest')}</span>}
                      <span className="badge ver">{rel.version}</span>
                      <span className="badge"><Icon name="calendar" size={13} /><time dateTime={rel.date}>{rel.date}</time></span>
                      <span className="count">{rel.changes.length} {t('changesCount')}</span>
                    </div>
                    <h2>{rel.title}</h2>
                    <p className="relled">{rel.lede}</p>
                    {rel.report && <p><a href={rel.report}>Read the full update →</a></p>}

                    {shown.length ? (
                      <ul className="changes">
                        {shown.map((ch) => (
                          <li key={ch.text}>
                            {/* The word carries the meaning; the dot only helps
                                the eye group them. */}
                            <span className="kind">
                              <i aria-hidden="true" style={{ background: KIND_COLOR[ch.kind] }} />
                              {KIND_LABEL[ch.kind]}
                            </span>
                            <p>{ch.text}</p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="empty-kind">{t('noneOfKind')}</p>
                    )}

                    {rel.limits && (
                      <p className="callout callout-warn limits">
                        <Icon name="alert" size={17} />
                        <span><b>{t('limitsLabel')}</b>{rel.limits}</span>
                      </p>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          <p className="meta source">
            {t('sourceNote')}{' '}
            <a href="docs/MODEL_ROADMAP.md.html">{t('roadmapLink')}</a>.
          </p>
        </div>

        <nav className="toc" aria-label={t('releasesLabel')}>
          <p><Icon name="list" size={14} />{t('releasesLabel')}</p>
          <ul>
            {RELEASES.map((rel) => (
              <li key={rel.id}>
                <a href={`#${rel.id}`} className={active === rel.id ? 'here' : undefined} aria-current={active === rel.id ? 'location' : undefined}>
                  <span className="mono" style={{ display: 'block', fontSize: 'var(--t-meta)', color: 'var(--ink-3)', fontWeight: 400 }}>{rel.version} · {rel.date}</span>
                  {rel.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <BackToTop />
      <SiteMap current="updates" />
    </>
  );
}
