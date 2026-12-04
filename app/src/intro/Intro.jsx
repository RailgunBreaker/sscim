import { useState } from 'react';
import { T, LANG_LABELS } from './i18n.js';
import Tex from '../components/Tex.jsx';
import NewsTicker from '../components/NewsTicker.jsx';
import SiteMap from '../components/SiteMap.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import Icon from '../ui/Icon.jsx';
import { useScrollSpy, ReadingProgress, BackToTop, OnThisPage, TOC_CSS } from '../components/ReadingAids.jsx';
import { BASE_CSS, FOOT_CSS } from '../ui/css.js';

/* ====================================================================
   Intro — how to read the dashboard without misreading it.

   December 2026 redesign. The text is unchanged; the page around it now
   helps a reader through it:

   - a short hero with what this page is, how long it takes, and the two
     places a reader might want to go next;
   - the three panes of the dashboard as three cards with an icon each,
     because that is the one picture a reader has to hold before anything
     else makes sense;
   - the steps as a numbered sequence a reader can follow with a finger;
   - an "On this page" rail that tracks where you are, a reading-progress
     line under the header, and a back-to-top button for the long scroll.
   ==================================================================== */

const STYLE = `
${BASE_CSS}
${FOOT_CSS}
${TOC_CSS}

.lead-in{padding:var(--s8) 0 var(--s7);border-bottom:1px solid var(--rule)}
.lead-in .eyebrow{color:var(--accent);display:inline-flex;align-items:center;gap:8px}
.lead-in h1{font-size:clamp(32px,4vw,50px);line-height:1.06;letter-spacing:-.032em;max-width:22ch;margin-top:var(--s4);font-weight:700}
.lead-in h1 em{font-style:normal;color:var(--accent)}
.lead-in .lede{margin-top:var(--s4);max-width:62ch}
.lead-in .actions{display:flex;gap:var(--s3);flex-wrap:wrap;align-items:center;margin-top:var(--s5)}
.lead-in .actions .meta{display:inline-flex;align-items:center;gap:6px;margin-left:var(--s2)}

.guide{display:grid;grid-template-columns:minmax(0,1fr) 220px;gap:var(--s8);max-width:var(--shell);margin:0 auto;padding:var(--s7) var(--s5) var(--s7);align-items:start}

.prose h2{margin-top:2.6em}
.prose h2:first-child{margin-top:0}

/* The three panes, as three cards. */
.layers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s3);max-width:none}
.layers .card{padding:var(--s4) var(--s4) var(--s5);font-size:var(--t-small);line-height:1.65;color:var(--ink-2)}
.layers .card .tile{margin-bottom:var(--s3)}
.layers .card b,.layers .card strong{color:var(--ink);font-weight:650;display:block;margin-bottom:4px;font-size:var(--t-body)}
.net{margin-top:var(--s3);max-width:none}
@media(max-width:900px){.layers{grid-template-columns:minmax(0,1fr)}}

.legend{display:flex;gap:var(--s2);flex-wrap:wrap}
.legend span{display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border:1px solid var(--rule);border-radius:999px;background:var(--panel);font-size:var(--t-small);color:var(--ink-2);font-family:var(--sans)}
.legend span::before{content:"";width:9px;height:9px;border-radius:50%;flex-shrink:0}
.legend .g::before{background:var(--mitigating)}
.legend .a::before{background:var(--warning)}
.legend .r::before{background:var(--adverse)}
.legend .c::before{background:var(--accent)}

/* The steps: a numbered sequence on a rail. */
.steps{counter-reset:step;margin-top:var(--s5);position:relative;max-width:var(--measure)}
.steps::before{content:"";position:absolute;left:17px;top:18px;bottom:18px;width:2px;background:linear-gradient(var(--rule),var(--rule-soft))}
.steps > li{counter-increment:step;position:relative;display:grid;grid-template-columns:36px minmax(0,1fr);gap:var(--s4);padding:0 0 var(--s4)}
.steps > li::before{
  content:counter(step);position:relative;z-index:1;
  display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;
  background:var(--panel);border:1px solid var(--accent-dim);color:var(--accent);
  font-variant-numeric:tabular-nums;font-size:var(--t-small);font-weight:700;box-shadow:0 0 0 4px var(--page);
}
.steps .card{padding:var(--s4) var(--s5)}
.steps h3{font-size:var(--t-h4);margin:0 0 var(--s2);line-height:1.35}
.steps p{font-size:var(--t-small);color:var(--ink-2);line-height:1.7;margin:0}
.steps p strong{color:var(--ink)}
.steps .tip{display:flex;gap:8px;align-items:flex-start;margin-top:var(--s3);padding:var(--s3);border-radius:var(--r2);background:var(--wash-soft);border:1px solid rgba(127,163,216,.2);font-size:var(--t-meta);color:var(--ink-2);line-height:1.6}
.steps .tip .ico{color:var(--accent);margin-top:1px}

.specimen{padding:var(--s5);overflow-x:auto;max-width:none}
.specimen > div + div{margin-top:var(--s4);padding-top:var(--s4);border-top:1px solid var(--rule-soft)}

.caveat{max-width:none}

.finish{margin-top:var(--s7);padding:var(--s6);display:flex;gap:var(--s5);align-items:center;justify-content:space-between;flex-wrap:wrap}
.finish h2{font-size:var(--t-h3)}
.finish p{font-size:var(--t-small);color:var(--ink-3);margin-top:4px;max-width:60ch}

@media(max-width:1060px){.guide{grid-template-columns:minmax(0,1fr)}.guide > .toc{display:none}}
@media(max-width:640px){
  .lead-in{padding:var(--s6) 0 var(--s5)}
  .guide{padding:var(--s5) var(--s4) var(--s6)}
  .steps > li{grid-template-columns:30px minmax(0,1fr);gap:var(--s3)}
  .steps > li::before{width:30px;height:30px}
  .steps::before{left:14px}
}
`;

const Html = ({ tag: Tag = 'span', html, ...rest }) => <Tag {...rest} dangerouslySetInnerHTML={{ __html: html }} />;

function Step({ titleKey, tipKey, bodyKey, t }) {
  return (
    <li>
      <div className="card">
        <h3>{t(titleKey)}</h3>
        <Html tag="p" html={t(bodyKey)} />
        {tipKey && <p className="tip"><Icon name="info" size={14} /><span>{t(tipKey)}</span></p>}
      </div>
    </li>
  );
}

const SECTION_IDS = ['what', 'reading', 'steps', 'maths', 'limits'];

export default function Intro() {
  const [lang, setLang] = useState('en');
  const t = (key) => T[key][lang] ?? T[key].en;
  const active = useScrollSpy(SECTION_IDS);

  const SECTIONS = [
    ['what', t('h2_1')],
    ['reading', t('h2_2')],
    ['steps', t('h2_3')],
    ['maths', t('h2_4')],
    ['limits', t('h2_5')],
  ];
  const launch = t('launchDashboard').replace(/\s*→\s*$/, '');

  return (
    <>
      <style>{STYLE}</style>
      <ReadingProgress />

      <SiteHeader
        current="intro"
        labels={{ home: t('navHome'), intro: t('navGuide'), docs: t('navDocs'), updates: t('navUpdates') }}
        lang={lang}
        setLang={setLang}
        langLabels={LANG_LABELS}
        theme
        cta={launch}
      />

      <NewsTicker />

      <div className="lead-in glow-bg">
        <div className="shell">
          <span className="eyebrow"><Icon name="compass" size={15} />{t('eyebrow')}</span>
          <Html tag="h1" html={t('h1')} />
          <p className="lede">{t('currentLede')}</p>
          <div className="actions">
            <a className="btn btn-primary" href="sscim-app.html">{launch} <Icon name="arrowRight" size={15} /></a>
            <a className="btn" href="#steps"><Icon name="list" size={15} /> {t('jumpSteps')}</a>
            <span className="meta"><Icon name="clock" size={14} />{t('readTime')}</span>
          </div>
        </div>
      </div>

      <div className="guide">
        <main>
          <div className="prose">
            <h2 id="what">{t('h2_1')}</h2>
            <p>{t('s1p1')}</p>
            <p>{t('s1p2')}</p>
            <div className="layers">
              {[['layer1', 'map', 'layerMap'], ['layer2', 'flow', 'layerFlow'], ['layer3', 'activity', 'layerIntel']].map(([k, icon, label]) => (
                <div className="card" key={k}>
                  <span className="tile tile-sm" title={t(label)}><Icon name={icon} size={17} /></span>
                  <Html tag="div" html={t(k)} />
                </div>
              ))}
            </div>
            <div className="callout net"><Icon name="network" size={18} /><Html tag="p" style={{ margin: 0 }} html={t('netCard')} /></div>
            <p>{t('s1Under')}</p>

            <h2 id="reading">{t('h2_2')}</h2>
            <div className="legend">
              <span className="g">{t('legendG')}</span>
              <span className="a">{t('legendA')}</span>
              <span className="r">{t('legendR')}</span>
              <span className="c">{t('legendC')}</span>
            </div>
            <Html tag="p" html={t('s2Body')} />

            <h2 id="steps">{t('h2_3')}</h2>
          </div>

          <ol className="steps bare">
            <Step titleKey="step1" tipKey="tip1" bodyKey="step1Body" t={t} />
            <Step titleKey="step2" bodyKey="step2Body" t={t} />
            <Step titleKey="step3" tipKey="tip3" bodyKey="step3Body" t={t} />
            <Step titleKey="step4" bodyKey="step4Body" t={t} />
            <Step titleKey="step5" bodyKey="step5Body" t={t} />
            <Step titleKey="step5b" bodyKey="step5bBody" t={t} />
            <Step titleKey="step6" bodyKey="step6Body" t={t} />
            <Step titleKey="step7" bodyKey="step7Body" t={t} />
          </ol>

          <div className="prose">
            <h2 id="maths">{t('h2_4')}</h2>
            <div className="card specimen">
              <div><Tex tex={"\\text{struct}_s = w_{\\text{ni}}NI_s + w_{\\text{geo}}GEO_s + w_{\\text{pol}}POL_s + w_{\\nu}(10\\nu_s) + w_{\\text{mkt}}\\,\\text{mkt}_s"} block /></div>
              <div><Tex tex={"z_{e,s} = d_{e,s}\\,g(q_e)\\,\\alpha_{e,s}\\,R_e(t)"} block /></div>
              <div><Tex tex={"x^{d}_{b}=\\operatorname{clip}_{[0,1]}\\Big(z_b+\\textstyle\\sum_{a\\in IN(b)}D_{ba}x^{d}_{a}\\Big),\\qquad p_{s}=\\operatorname{clip}_{[-1,1]}\\big[z_s+(x^{d}_{s}-z_s)+(x^{u}_{s}-z_s)\\big]"} block /></div>
            </div>
            <Html tag="p" html={t('s4Body')} />

            <h2 id="limits">{t('h2_5')}</h2>
            <div className="callout callout-warn caveat">
              <Icon name="alert" size={18} />
              <Html tag="div" html={t('currentDisclaimer')} />
            </div>
          </div>

          <div className="card finish glow-bg">
            <div>
              <h2>{t('launchDashboardBottom').replace(/\s*→\s*$/, '')}</h2>
              <p>{t('currentFooter')}</p>
            </div>
            <a className="btn btn-primary btn-lg" href="sscim-app.html">{launch} <Icon name="arrowRight" size={17} /></a>
          </div>
        </main>

        <OnThisPage title={t('onThisPage')} sections={SECTIONS} active={active} />
      </div>

      <BackToTop label={t('backToTop')} />
      <SiteMap current="intro" />
    </>
  );
}
