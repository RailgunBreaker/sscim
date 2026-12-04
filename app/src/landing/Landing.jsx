import { useState } from 'react';
import { T, LANG_LABELS, n } from './i18n.js';
import Tex from '../components/Tex.jsx';
import NewsTicker from '../components/NewsTicker.jsx';
import SiteMap from '../components/SiteMap.jsx';
import SiteHeader from '../components/SiteHeader.jsx';
import Icon from '../ui/Icon.jsx';
import { BASE_CSS, FOOT_CSS } from '../ui/css.js';

/* ====================================================================
   Landing — one page that says what this is, shows it, and gets a reader
   into it.

   December 2026 redesign. Same palette, same copy, same figures (every
   count is still interpolated from the shipped snapshot). What changed is
   the shape of the page:

   - A hero that does three jobs in reading order: what it is (headline and
     lede), what to do (two actions), and why to trust it (three short
     facts beside the buttons). The product screenshot sits in a window
     frame so it reads as the product, not as decoration.
   - The dataset's scale is a row of figures a reader can take in at a
     glance, rather than a sentence they have to parse.
   - The four questions are cards with an icon each, two by two, with the
     Facility Playground marked as the headline capability.
   - The inventory of what the product does is a checklist, because that is
     what it is.
   - Every limitation the page states is still stated, in the same place —
     beside the first claim about what the numbers mean.
   ==================================================================== */

const STYLE = `
${BASE_CSS}
${FOOT_CSS}

/* --- hero ------------------------------------------------------------ */

.hero{padding:var(--s8) 0 var(--s8)}
.hero .cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:var(--s7);align-items:center}
.hero .pill{display:inline-flex;align-items:center;gap:8px;padding:4px 12px 4px 6px;border:1px solid var(--rule);border-radius:999px;background:var(--panel);font-size:var(--t-meta);color:var(--ink-2);box-shadow:var(--shadow-sm)}
.hero .pill b{display:inline-flex;align-items:center;min-height:20px;padding:0 8px;border-radius:999px;background:var(--wash);color:var(--accent);font-weight:650;font-size:12px;letter-spacing:.04em}
.hero h1{font-size:clamp(34px,4.4vw,56px);line-height:1.04;letter-spacing:-.035em;max-width:16ch;margin-top:var(--s5);font-weight:700}
.hero .lede{margin:var(--s5) 0 var(--s6);max-width:52ch}
.cta{display:flex;gap:var(--s3);flex-wrap:wrap;align-items:center}
.trust{display:flex;gap:var(--s5);flex-wrap:wrap;margin-top:var(--s5);font-size:var(--t-small);color:var(--ink-2)}
.trust span{display:inline-flex;align-items:center;gap:7px}
.trust .ico{color:var(--mitigating)}

/* The screenshot, framed as a window so it reads as the product. */
.window{border:1px solid var(--rule);border-radius:var(--r4);overflow:hidden;background:var(--panel);box-shadow:var(--glow),var(--shadow)}
.window .chrome{display:flex;align-items:center;gap:6px;padding:10px 14px;border-bottom:1px solid var(--rule);background:var(--sunken)}
.window .chrome i{width:10px;height:10px;border-radius:50%;background:var(--control);display:inline-block}
.window .chrome span{margin-left:10px;flex:1;max-width:280px;font-size:12px;color:var(--ink-3);background:var(--page);border:1px solid var(--rule);border-radius:999px;padding:3px 12px;text-align:center;font-family:var(--mono);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.window img{display:block;width:100%;height:auto}
.shotcap{font-size:var(--t-meta);color:var(--ink-3);margin-top:var(--s3);max-width:62ch;line-height:1.55;display:flex;gap:6px;align-items:flex-start}
.shotcap .ico{margin-top:1px}

/* --- figures ----------------------------------------------------------- */

.stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border:1px solid var(--rule);border-radius:var(--r4);background:var(--panel);box-shadow:var(--shadow-sm),var(--highlight);overflow:hidden}
.stats > div{padding:var(--s5);border-left:1px solid var(--rule-soft)}
.stats > div:first-child{border-left:0}
.stats b{display:block;font-size:32px;font-weight:700;letter-spacing:-.02em;line-height:1.05;color:var(--ink);font-variant-numeric:tabular-nums}
.stats span{display:block;margin-top:6px;font-size:var(--t-small);color:var(--ink-2)}
@media(max-width:860px){.stats{grid-template-columns:repeat(2,minmax(0,1fr))}.stats > div{border-left:0;border-top:1px solid var(--rule-soft)}.stats > div:nth-child(-n+2){border-top:0}.stats > div:nth-child(even){border-left:1px solid var(--rule-soft)}}

/* --- sections -------------------------------------------------------- */

section.band{padding:var(--s9) 0 0}
.sec-head{max-width:64ch}
.sec-head .eyebrow{color:var(--accent);display:inline-flex;align-items:center;gap:8px}
.sec-head h2{font-size:clamp(26px,2.6vw,34px);line-height:1.15;letter-spacing:-.025em;margin-top:var(--s3)}
.sec-head .sub{margin-top:var(--s3);color:var(--ink-2);font-size:var(--t-lede);line-height:1.6}

.cards{display:grid;gap:var(--s4);margin-top:var(--s6)}
.cards.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.cards.three{grid-template-columns:repeat(3,minmax(0,1fr))}
.feat{padding:var(--s5);display:flex;flex-direction:column;gap:var(--s3);position:relative}
.feat .k{font-size:var(--t-meta);color:var(--ink-3);font-weight:600;letter-spacing:.02em}
.feat h3{font-size:var(--t-h3);line-height:1.35;letter-spacing:-.01em}
.feat p{font-size:var(--t-small);color:var(--ink-2);line-height:1.65}
.feat .top{display:flex;align-items:center;justify-content:space-between;gap:var(--s3)}
.feat.lead{border-color:rgba(127,163,216,.4);background:linear-gradient(160deg,rgba(127,163,216,.09),transparent 55%),var(--panel)}
@media(max-width:860px){.cards.two,.cards.three{grid-template-columns:minmax(0,1fr)}}

.limits{margin-top:var(--s5);max-width:80ch}

.checks{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--s3);margin-top:var(--s6)}
.checks li{display:flex;gap:var(--s3);align-items:flex-start;padding:var(--s4);border:1px solid var(--rule);border-radius:var(--r3);background:var(--panel);font-size:var(--t-small);color:var(--ink-2);line-height:1.6}
.checks li .ico{color:var(--mitigating);margin-top:2px}
@media(max-width:860px){.checks{grid-template-columns:minmax(0,1fr)}}

.explain{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:var(--s7);align-items:start}
.formula{padding:var(--s5)}
.formula .row-f + .row-f{margin-top:var(--s4);padding-top:var(--s4);border-top:1px solid var(--rule-soft)}
.formula .after{font-size:var(--t-small);color:var(--ink-2);line-height:1.6;margin-top:var(--s4);padding-top:var(--s4);border-top:1px solid var(--rule-soft)}
.formula .label{display:flex;align-items:center;gap:8px;font-size:var(--t-meta);font-weight:600;color:var(--ink-3);margin-bottom:var(--s2)}
details.peek{margin-top:var(--s4)}
details.peek summary{
  cursor:pointer;list-style:none;display:inline-flex;align-items:center;gap:var(--s2);
  color:var(--accent);font-size:var(--t-small);font-weight:550;padding:var(--s2) var(--s3);border:1px solid var(--rule);border-radius:var(--r2);background:var(--panel);
}
details.peek summary:hover{border-color:var(--accent-dim)}
details.peek summary::-webkit-details-marker{display:none}
details.peek summary .ico{transition:transform var(--t-fast) var(--ease)}
details.peek[open] summary .ico{transform:rotate(90deg)}
details.peek > .formula{margin-top:var(--s3)}
@media(max-width:960px){.explain{grid-template-columns:minmax(0,1fr);gap:var(--s5)}}

.scope{margin-top:var(--s5)}

/* --- closing --------------------------------------------------------- */

.closing{padding:var(--s9) 0 0}
.closing .card{padding:var(--s7) var(--s6);text-align:center;overflow:hidden}
.closing h2{font-size:clamp(24px,2.4vw,32px);letter-spacing:-.025em;max-width:28ch;margin:0 auto}
.closing p.sub{margin:var(--s3) auto var(--s5);max-width:60ch;color:var(--ink-2);font-size:var(--t-body);line-height:1.6}
.closing .cta{justify-content:center}
.closing .fineprint{margin-top:var(--s5);font-size:var(--t-meta);color:var(--ink-3)}

@media(max-width:960px){
  .hero{padding:var(--s7) 0 var(--s6)}
  .hero .cols{grid-template-columns:minmax(0,1fr);gap:var(--s6)}
  .hero h1{max-width:none}
  section.band{padding-top:var(--s8)}
}
@media(max-width:640px){
  .hero{padding-top:var(--s6)}
  .trust{gap:var(--s3)}
  .cta .btn{flex:1 1 auto}
}
`;

const Html = ({ tag: Tag = 'span', html, ...rest }) => <Tag {...rest} dangerouslySetInnerHTML={{ __html: html }} />;

const ASK = [
  { k: 'card1K', h: 'card1H', p: 'card1P', icon: 'bolt' },
  { k: 'card2K', h: 'card2H', p: 'card2P', icon: 'building' },
  { k: 'card3K', h: 'card3H', p: 'card3P', icon: 'target' },
  /* The Facility Playground — the headline capability, and once not
     mentioned on this page at all. */
  { k: 'card4K', h: 'card4Hd', p: 'card4Pd', icon: 'network', lead: true },
];

const NETWORK = [
  { k: 'cardN1K', h: 'cardN1H', p: 'cardN1P', icon: 'globe' },
  { k: 'cardN2K', h: 'cardN2H', p: 'cardN2P', icon: 'factory' },
  { k: 'cardN3K', h: 'cardN3H', p: 'cardN3P', icon: 'activity' },
];

const STATUS = [
  { h: 'currentCard4H', p: 'currentCard4P', icon: 'book' },
  { h: 'card5H', p: 'card5P', icon: 'layers' },
  { h: 'card6H', p: 'card6P', icon: 'alert' },
];

export default function Landing() {
  const [lang, setLang] = useState('en');
  const t = (key) => T[key][lang] ?? T[key].en;

  const stats = [
    [n('stages'), t('statStages')],
    [n('companies'), t('statCompanies')],
    [n('facilities'), t('statFacilities')],
    [n('events'), t('statEvents')],
    [n('countriesScored'), t('statCountries')],
  ];

  const Card = ({ k, h, p, icon, lead }) => (
    <article className={`card feat${lead ? ' lead' : ''}`}>
      <div className="top">
        <span className="tile"><Icon name={icon} size={20} /></span>
        {lead && <span className="badge badge-accent">{t('featured')}</span>}
      </div>
      {k && <span className="k">{t(k)}</span>}
      <h3>{t(h)}</h3>
      <p>{t(p)}</p>
    </article>
  );

  return (
    <>
      <style>{STYLE}</style>

      <SiteHeader
        current="home"
        subtitle={t('productName')}
        labels={{ home: t('navHome'), intro: t('navGuide'), docs: t('navDocs'), updates: t('navUpdates') }}
        lang={lang}
        setLang={setLang}
        langLabels={LANG_LABELS}
        cta={t('openDashboard')}
      />

      <NewsTicker />

      <main>
        {/* The hero shows the dashboard, captured from the real build by the
            same run that writes the screenshot record — so the page cannot
            advertise a product that no longer looks like this. */}
        <div className="hero glow-bg grid-bg">
          <div className="shell cols">
            <div>
              <span className="pill"><b>{t('badge')}</b>{t('trustDataset')}</span>
              <Html tag="h1" html={t('heroH1')} />
              <p className="lede">{t('heroP')}</p>
              <div className="cta">
                <a className="btn btn-primary btn-lg" href="sscim-app.html">
                  {t('openDashboard')} <Icon name="arrowRight" size={17} />
                </a>
                <a className="btn btn-lg" href="docs/METHODOLOGY.md.html">
                  <Icon name="book" size={17} /> {t('viewMethodology')}
                </a>
              </div>
              <div className="trust">
                <span><Icon name="checkCircle" size={16} />{t('trustFormulas')}</span>
                <span><Icon name="checkCircle" size={16} />{t('trustNoSignup')}</span>
              </div>
            </div>
            <figure>
              <div className="window">
                <div className="chrome" aria-hidden="true"><i /><i /><i /><span>{t('shotUrl')}</span></div>
                <img src="product-dashboard.png" alt={t('heroShotAlt')} width="1366" height="936" loading="eager" />
              </div>
              <figcaption className="shotcap"><Icon name="info" size={14} />{t('shotCaption')}</figcaption>
            </figure>
          </div>
        </div>

        <div className="shell">
          <div className="stats" role="list" aria-label="Dataset scale">
            {stats.map(([value, label]) => (
              <div role="listitem" key={label}><b>{value}</b><span>{label}</span></div>
            ))}
          </div>
        </div>

        <section className="band" aria-labelledby="h-ask">
          <div className="shell">
            <div className="sec-head">
              <span className="eyebrow"><Icon name="search" size={14} />01</span>
              <h2 id="h-ask">{t('h2Ask')}</h2>
              <p className="sub">{t('subAsk')}</p>
            </div>
            {/* Placed HERE, beside the first claim the page makes about what
                the numbers mean, rather than in a footer a reader reaches
                after they have already formed an impression. */}
            <p className="callout limits"><Icon name="info" size={18} /><span>{t('limitsShort')}</span></p>
            <div className="cards two">
              {ASK.map((c) => <Card key={c.k} {...c} />)}
            </div>
          </div>
        </section>

        {/* An explicit inventory of what the product does today. */}
        <section className="band" aria-labelledby="h-does">
          <div className="shell">
            <div className="sec-head">
              <span className="eyebrow"><Icon name="checkCircle" size={14} />02</span>
              <h2 id="h-does">{t('h2Does')}</h2>
              <p className="sub">{t('subDoes')}</p>
            </div>
            <ul className="checks bare">
              {t('doesList').map((item) => (
                <li key={item}><Icon name="check" size={17} /><span>{item}</span></li>
              ))}
            </ul>
          </div>
        </section>

        <section className="band" aria-labelledby="h-net">
          <div className="shell">
            <div className="sec-head">
              <span className="eyebrow"><Icon name="network" size={14} />03</span>
              <h2 id="h-net">{t('h2Network')}</h2>
              <p className="sub">{t('subNetwork')}</p>
            </div>
            <div className="cards three">
              {NETWORK.map((c) => <Card key={c.k} {...c} />)}
            </div>
          </div>
        </section>

        <section className="band" aria-labelledby="h-explain">
          <div className="shell explain">
            <div className="sec-head">
              <span className="eyebrow"><Icon name="sigma" size={14} />04</span>
              <h2 id="h-explain">{t('h2Explain')}</h2>
              <p className="sub">{t('subExplain')}</p>
              <a className="btn" href="docs/METHODOLOGY.md.html" style={{ marginTop: 'var(--s5)' }}>
                {t('viewMethodology')} <Icon name="arrowRight" size={15} />
              </a>
            </div>
            {/* The governing equations, one click away and at a size that can
                be read, after the page has said what the product is for. */}
            <details className="peek">
              <summary><Icon name="chevronRight" size={15} />{t('methodologyPeek')}</summary>
              <div className="card formula">
                <div className="row-f">
                  <div className="label"><Icon name="layers" size={14} />Structural</div>
                  <Tex tex={"\\text{struct}_s = w_{\\text{ni}}NI_s + w_{\\text{geo}}GEO_s + w_{\\text{pol}}POL_s + w_{\\nu}(10\\nu_s) + w_{\\text{mkt}}\\,\\text{mkt}_s"} block />
                </div>
                <div className="row-f">
                  <div className="label"><Icon name="activity" size={14} />Operational</div>
                  <Tex tex={"z_{e,s}=d_{e,s}\\,g(q_e)\\,\\alpha_{e,s}\\,R_e(t),\\qquad D_{ba}=f_d\\,q_{ba}\\big[\\phi+(1-\\phi)\\nu_a\\big]"} block />
                </div>
                <div className="after">
                  {t('formulaNote')} <span className="eyebrow" style={{ color: 'var(--accent)' }}>{t('sourcesTag')}</span>
                </div>
              </div>
            </details>
          </div>
        </section>

        <section className="band" aria-labelledby="h-status">
          <div className="shell">
            <div className="sec-head">
              <span className="eyebrow"><Icon name="shield" size={14} />05</span>
              <h2 id="h-status">{t('h2DataSource')}</h2>
            </div>
            {/* The scope sentence, stated once and in full, with every figure
                interpolated from the shipped snapshot rather than typed. */}
            <p className="callout scope"><Icon name="database" size={18} /><span>{t('scopeNote')}</span></p>
            <div className="cards three">
              {STATUS.map((c) => <Card key={c.h} {...c} />)}
            </div>
          </div>
        </section>

        <div className="closing">
          <div className="shell">
            <div className="card glow-bg">
              <h2>{t('ctaTitle')}</h2>
              <p className="sub">{t('ctaSub')}</p>
              <div className="cta">
                <a className="btn btn-primary btn-lg" href="sscim-app.html">{t('openDashboard')} <Icon name="arrowRight" size={17} /></a>
                <a className="btn btn-lg" href="intro.html"><Icon name="compass" size={17} /> {t('readGuide')}</a>
              </div>
              <p className="fineprint">{t('currentFooter')}</p>
            </div>
          </div>
        </div>
      </main>

      <SiteMap current="home" />
    </>
  );
}
