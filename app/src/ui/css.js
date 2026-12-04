/* ====================================================================
   css.js — ONE stylesheet, shared by every page of the site.

   Imported by the React pages AND by the Node script that generates the
   documentation pages, so the static documents and the application cannot
   drift apart.

   THE DECEMBER 2026 REDESIGN kept every colour exactly as it was — the
   graphite surfaces, the steel-blue accent and the three reserved state
   colours are the same hex values, and still pass the same contrast
   assertions — and rebuilt everything else around them:

     · Shape. Radii went from 4/6/10 to 6/8/12/16, with pills for chips and
       segmented controls. Square-cornered boxes on a dark field read as a
       1990s instrument panel; the data deserves to read as current.
     · Depth. Panels are cards: a hairline boundary, a faint top highlight
       and a soft shadow, so the layout has a foreground and a background
       instead of one flat plane cut up by rules.
     · Wayfinding. One header across every page, with icons beside every
       destination, a clear "you are here", and a real menu on a phone
       instead of links that simply vanish below 640px.
     · Feedback. Controls respond to the pointer with a short colour and
       shadow transition (150ms). Nothing slides, lifts or bounces, and
       prefers-reduced-motion still turns every transition off.
     · Reading. Documents are set in the interface face at 16px with 1.75
       leading — the convention of current documentation sites — with
       callouts, rounded tables and code blocks that carry a copy button.

   THE RULES THAT DID NOT CHANGE
     1. The only saturated colours on screen are risk. The accent marks
        links, selection and focus; red, amber and green belong to the data.
     2. Meaning is never carried by colour alone.
     3. Every interactive element has a visible focus ring.
     4. Nothing a reader must read is set below 12px.
   ==================================================================== */
import { C } from '../theme.js';

/* ------------------------------------------------------------- stacks */

export const FONT_SANS = '"Segoe UI Variable Text", "Segoe UI Variable", -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, Roboto, "Helvetica Neue", Arial, sans-serif';
export const FONT_MONO = 'ui-monospace, SFMono-Regular, "SF Mono", "Cascadia Mono", Consolas, "Liberation Mono", monospace';
/* Retained as a token for anything that wants a book face. The documents
   themselves are now set in the interface face (see .prose below). */
export const FONT_TEXT = '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Charter, Georgia, "Times New Roman", serif';

/* -------------------------------------------------------------- themes

   Palette values are unchanged from the October design system. Only
   derived values (shadows, glass, the soft rule) are new, and each is a
   translucency of a colour already in the palette.
   ------------------------------------------------------------------- */

const DARK = `
  --page:      ${C.bg};
  --sunken:    ${C.panel2};
  --panel:     ${C.panel};
  --raised:    #21262B;
  --rule:      ${C.line};
  --rule-soft: #22272C;
  --control:   #353C44;

  --ink:       ${C.text};
  --ink-2:     ${C.dim};
  --ink-3:     ${C.faint};

  --accent:    ${C.accent};
  --accent-dim:${C.accentDim};
  --on-accent: ${C.bg};
  --wash:      rgba(127,163,216,.14);
  --wash-soft: rgba(127,163,216,.07);
  --hover:     rgba(255,255,255,.045);

  --adverse:   ${C.red};
  --warning:   ${C.amber};
  --mitigating:${C.green};

  --code-bg:   #0B0D0F;
  --code-ink:  #C9D4DE;

  --glass:     rgba(16,18,20,.78);
  --highlight: inset 0 1px 0 rgba(255,255,255,.035);
  --shadow-sm: 0 1px 2px rgba(0,0,0,.28), 0 1px 1px rgba(0,0,0,.18);
  --shadow-md: 0 6px 20px rgba(0,0,0,.32), 0 2px 6px rgba(0,0,0,.22);
  --shadow:    0 18px 48px rgba(0,0,0,.5), 0 4px 12px rgba(0,0,0,.3);
  --glow:      0 0 0 1px rgba(127,163,216,.18), 0 24px 80px rgba(127,163,216,.12);
  --select-chev: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%23838C96' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  color-scheme: dark;
`;

/* Paper. Unchanged palette: a warm near-white page, near-black ink, and an
   accent darkened to #2C5B96 so it still carries 6.6:1. */
const LIGHT = `
  --page:      #FBFAF8;
  --sunken:    #F3F1EC;
  --panel:     #FFFFFF;
  --raised:    #FFFFFF;
  --rule:      #DFDBD3;
  --rule-soft: #EBE8E1;
  --control:   #CFCAC1;

  --ink:       #1C1F23;
  --ink-2:     #4C535B;
  --ink-3:     #6E767F;

  --accent:    #2C5B96;
  --accent-dim:#7C94B4;
  --on-accent: #FFFFFF;
  --wash:      rgba(44,91,150,.10);
  --wash-soft: rgba(44,91,150,.05);
  --hover:     rgba(0,0,0,.035);

  --adverse:   #B5362C;
  --warning:   #8A5A08;
  --mitigating:#1F6E4E;

  --code-bg:   #F6F4EF;
  --code-ink:  #2B3138;

  --glass:     rgba(251,250,248,.82);
  --highlight: inset 0 1px 0 rgba(255,255,255,.6);
  --shadow-sm: 0 1px 2px rgba(28,31,35,.06), 0 1px 1px rgba(28,31,35,.04);
  --shadow-md: 0 6px 20px rgba(28,31,35,.08), 0 2px 6px rgba(28,31,35,.05);
  --shadow:    0 18px 48px rgba(28,31,35,.14), 0 4px 12px rgba(28,31,35,.06);
  --glow:      0 0 0 1px rgba(44,91,150,.12), 0 24px 80px rgba(44,91,150,.10);
  --select-chev: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%236E767F' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");
  color-scheme: light;
`;

/* ------------------------------------------------------------- tokens */

const TOKENS = `
  --sans: ${FONT_SANS};
  --mono: ${FONT_MONO};
  --text: ${FONT_TEXT};

  --t-meta: 12px; --t-small: 13px; --t-body: 14px; --t-lede: 17px;
  --t-h4: 15px;  --t-h3: 18px;  --t-h2: 24px;  --t-h1: 30px;  --t-display: 40px;

  --s1: 4px; --s2: 8px; --s3: 12px; --s4: 16px; --s5: 24px; --s6: 32px; --s7: 48px; --s8: 64px; --s9: 96px;
  --r1: 6px; --r2: 8px; --r3: 12px; --r4: 16px; --pill: 999px;

  --ease: cubic-bezier(.2,.7,.2,1);
  --t-fast: .15s;

  --measure: 72ch;
  --shell: 1200px;
  --head-h: 64px;
`;

/* --------------------------------------------------------------- base */

export const BASE_CSS = `
:root{${TOKENS}${DARK}}
:root[data-theme="light"]{${LIGHT}}

*,*::before,*::after{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth;scroll-padding-top:calc(var(--head-h) + 16px)}
body{
  margin:0;background:var(--page);color:var(--ink);
  font-family:var(--sans);font-size:var(--t-body);line-height:1.55;
  -webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
  font-synthesis-weight:none;text-rendering:optimizeLegibility;
}
h1,h2,h3,h4,h5,h6,p,figure,blockquote,dl,dd{margin:0}
h1,h2,h3,h4{font-weight:650;line-height:1.2;letter-spacing:-.015em;color:var(--ink)}
ul,ol{margin:0;padding:0}
img,svg{max-width:100%}
button,input,select,textarea{font:inherit;color:inherit}
hr{border:0;border-top:1px solid var(--rule);margin:var(--s5) 0}
::selection{background:var(--wash);color:var(--ink)}

a{color:var(--accent);text-decoration:none;transition:color var(--t-fast) var(--ease)}
a:hover{text-decoration:underline;text-underline-offset:3px}

/* ONE focus definition, broad on purpose. */
:is(a,button,input,select,textarea,summary,[tabindex],[role="tab"],[role="radio"],[role="option"]):focus-visible{
  outline:2px solid var(--accent);outline-offset:2px;border-radius:var(--r1);
}

::-webkit-scrollbar{width:10px;height:10px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:var(--control);border-radius:10px;border:3px solid var(--page)}
::-webkit-scrollbar-thumb:hover{background:var(--ink-3)}

.ico{display:inline-block;flex-shrink:0;vertical-align:middle}

/* ------------------------------------------------------- typography */

.shell{max-width:var(--shell);margin:0 auto;padding:0 var(--s5)}
.narrow{max-width:880px;margin:0 auto;padding:0 var(--s5)}
.measure{max-width:var(--measure)}

.display{font-size:var(--t-display);font-weight:700;line-height:1.08;letter-spacing:-.028em}
.h1{font-size:var(--t-h1)}.h2{font-size:var(--t-h2)}.h3{font-size:var(--t-h3)}.h4{font-size:var(--t-h4)}
.lede{font-size:var(--t-lede);line-height:1.65;color:var(--ink-2)}
.small{font-size:var(--t-small);color:var(--ink-2)}
.meta{font-size:var(--t-meta);color:var(--ink-3);line-height:1.5}
.tnum,.mono{font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1}
.code{font-family:var(--mono);font-size:var(--t-meta)}
/* The only all-caps style in the system. */
.eyebrow{font-size:var(--t-meta);font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--ink-3)}
.grad{background:linear-gradient(100deg,var(--ink) 10%,var(--accent) 90%);-webkit-background-clip:text;background-clip:text;color:transparent}

/* ---------------------------------------------------------- controls */

.btn{
  display:inline-flex;align-items:center;justify-content:center;gap:var(--s2);
  min-height:38px;padding:0 var(--s4);border-radius:var(--r2);
  border:1px solid var(--control);background:var(--panel);color:var(--ink);
  font-size:var(--t-small);font-weight:550;line-height:1;
  cursor:pointer;text-decoration:none;white-space:nowrap;
  box-shadow:var(--shadow-sm);
  transition:background-color var(--t-fast) var(--ease),border-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease),box-shadow var(--t-fast) var(--ease),filter var(--t-fast) var(--ease);
}
.btn:hover{background:var(--raised);border-color:var(--ink-3);text-decoration:none}
.btn-primary{background:var(--accent);border-color:var(--accent);color:var(--on-accent);font-weight:650;box-shadow:var(--shadow-sm),inset 0 1px 0 rgba(255,255,255,.22)}
.btn-primary:hover{background:var(--accent);border-color:var(--accent);filter:brightness(1.08);box-shadow:var(--shadow-md),inset 0 1px 0 rgba(255,255,255,.22)}
.btn-quiet{border-color:transparent;background:transparent;color:var(--ink-2);box-shadow:none}
.btn-quiet:hover{color:var(--ink);background:var(--hover);border-color:transparent}
.btn-sm{min-height:32px;padding:0 var(--s3);font-size:var(--t-meta);border-radius:var(--r2)}
.btn-lg{min-height:46px;padding:0 var(--s5);font-size:var(--t-body);border-radius:var(--r3)}
.btn-icon{width:38px;padding:0}
.btn-sm.btn-icon{width:32px}
.btn:disabled{cursor:not-allowed;opacity:.45}
.btn .ico{opacity:.9}

.field{
  width:100%;min-height:38px;padding:0 var(--s3);
  background:var(--sunken);border:1px solid var(--control);border-radius:var(--r2);
  color:var(--ink);font-size:var(--t-small);
  transition:border-color var(--t-fast) var(--ease),box-shadow var(--t-fast) var(--ease),background-color var(--t-fast) var(--ease);
}
.field::placeholder{color:var(--ink-3)}
.field:hover{border-color:var(--ink-3)}
.field:focus{outline:none;border-color:var(--accent);box-shadow:0 0 0 4px var(--wash)}

/* Native selects get one chevron and a consistent shape everywhere. The
   image is !important because many dashboard selects set an inline
   \`background\` shorthand, which would otherwise wipe it out. */
select:not([multiple]){
  -webkit-appearance:none;appearance:none;
  background-image:var(--select-chev) !important;background-repeat:no-repeat !important;background-position:right 10px center !important;
  padding-right:30px !important;border-radius:var(--r2);cursor:pointer;
}

/* A filter is a toggle, so it reports its own state. */
.chip{
  display:inline-flex;align-items:center;gap:6px;
  min-height:32px;padding:0 var(--s3);border-radius:var(--pill);
  border:1px solid var(--control);background:transparent;color:var(--ink-2);
  font-size:var(--t-meta);cursor:pointer;white-space:nowrap;
  transition:background-color var(--t-fast) var(--ease),border-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease);
}
.chip:hover{background:var(--hover);color:var(--ink);border-color:var(--ink-3)}
.chip[aria-pressed="true"]{background:var(--wash);border-color:var(--accent);color:var(--ink);font-weight:600}
.chip .n{font-variant-numeric:tabular-nums;color:var(--ink-3);font-weight:400}
.chip[aria-pressed="true"] .n{color:var(--accent)}

/* A segmented control: one choice from a set of peers. */
.seg{display:inline-flex;background:var(--sunken);border:1px solid var(--rule);border-radius:var(--r3);padding:3px;gap:2px;max-width:100%;overflow-x:auto;box-shadow:inset 0 1px 2px rgba(0,0,0,.18)}
.seg button{
  min-height:28px;padding:0 var(--s3);border:0;border-radius:var(--r2);
  background:transparent;color:var(--ink-2);font-size:var(--t-meta);font-weight:500;cursor:pointer;white-space:nowrap;
  transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease);
}
.seg button:hover:not(:disabled){color:var(--ink);background:var(--hover)}
.seg button[aria-checked="true"],.seg button[aria-pressed="true"]{background:var(--accent);color:var(--on-accent);font-weight:650;box-shadow:var(--shadow-sm)}
.seg button:disabled{opacity:.45;cursor:not-allowed}

.kbd{display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:20px;padding:0 5px;font-family:var(--mono);font-size:12px;color:var(--ink-3);border:1px solid var(--rule);border-bottom-width:2px;border-radius:5px;background:var(--panel)}

.badge{display:inline-flex;align-items:center;gap:6px;min-height:24px;padding:0 10px;border-radius:var(--pill);border:1px solid var(--rule);background:var(--sunken);color:var(--ink-2);font-size:var(--t-meta);font-weight:500;white-space:nowrap}
.badge .dot{width:6px;height:6px;border-radius:50%;background:currentColor;flex-shrink:0}
.badge-accent{border-color:rgba(127,163,216,.35);background:var(--wash);color:var(--accent)}
.badge-warn{border-color:var(--warning);color:var(--warning);background:transparent}

/* ------------------------------------------------------------ surfaces */

.panel,.card{background:var(--panel);border:1px solid var(--rule);border-radius:var(--r4);box-shadow:var(--shadow-sm),var(--highlight)}
.sunken{background:var(--sunken);border:1px solid var(--rule);border-radius:var(--r3)}
.card-pad{padding:var(--s5)}
a.card,.card-link{display:block;color:inherit;text-decoration:none;transition:border-color var(--t-fast) var(--ease),box-shadow var(--t-fast) var(--ease),background-color var(--t-fast) var(--ease)}
a.card:hover,.card-link:hover{text-decoration:none;border-color:var(--accent-dim);box-shadow:var(--shadow-md),var(--highlight)}

/* An icon in a soft tile, at the head of a card. */
.tile{display:inline-flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:var(--r3);background:var(--wash);color:var(--accent);border:1px solid rgba(127,163,216,.22);flex-shrink:0}
.tile-sm{width:32px;height:32px;border-radius:var(--r2)}

/* An aside the reader must not skip. */
.note{border-left:3px solid var(--accent-dim);padding:var(--s2) 0 var(--s2) var(--s4);color:var(--ink-2);font-size:var(--t-small);line-height:1.6}
.note-warn{border-left-color:var(--warning)}
.note strong,.note b{color:var(--ink)}

.callout{display:flex;gap:var(--s3);align-items:flex-start;padding:var(--s4);border-radius:var(--r3);border:1px solid rgba(127,163,216,.25);background:var(--wash-soft);color:var(--ink-2);font-size:var(--t-small);line-height:1.65}
.callout > .ico{color:var(--accent);margin-top:2px}
.callout strong,.callout b{color:var(--ink)}
.callout-warn{border-color:rgba(223,168,61,.35);background:rgba(223,168,61,.06)}
.callout-warn > .ico{color:var(--warning)}

/* Decorative backdrops, built from palette colours only. */
.glow-bg{position:relative;isolation:isolate}
.glow-bg::before{
  content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
  background:
    radial-gradient(60% 55% at 78% 10%, rgba(127,163,216,.13), transparent 70%),
    radial-gradient(45% 50% at 8% 0%, rgba(127,163,216,.07), transparent 70%);
}
.grid-bg{position:relative;isolation:isolate}
.grid-bg::after{
  content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;
  background-image:linear-gradient(var(--rule-soft) 1px,transparent 1px),linear-gradient(90deg,var(--rule-soft) 1px,transparent 1px);
  background-size:48px 48px;
  -webkit-mask-image:radial-gradient(70% 60% at 50% 0%,#000 30%,transparent 80%);
  mask-image:radial-gradient(70% 60% at 50% 0%,#000 30%,transparent 80%);
  opacity:.6;
}

/* ----------------------------------------------------------- header

   One header on every page. Brand, the destinations with icons and a
   clear current page, then the page's own tools and the one primary
   action. Below 900px the destinations fold into a menu that the
   hamburger opens — they used to simply disappear on a phone. */

.site-head{position:sticky;top:0;z-index:40;background:var(--page);border-bottom:1px solid var(--rule)}
@supports (backdrop-filter:blur(8px)){
  .site-head{background:var(--glass);backdrop-filter:saturate(1.4) blur(14px);-webkit-backdrop-filter:saturate(1.4) blur(14px)}
}
.site-head .bar{display:flex;align-items:center;gap:var(--s4);min-height:var(--head-h)}
.brand{display:flex;align-items:center;gap:var(--s3);flex-shrink:0;text-decoration:none;color:var(--ink)}
.brand:hover{text-decoration:none}
.brand img{display:block;width:84px;height:auto}
.brand .brand-sub{font-size:var(--t-meta);color:var(--ink-3);padding-left:var(--s3);border-left:1px solid var(--rule);line-height:1.3;max-width:16ch}
:root:not([data-theme="light"]) .brand img{filter:grayscale(1) brightness(0) invert(1)}

.site-nav{display:flex;align-items:center;gap:2px}
.site-nav a.nav-link{
  display:inline-flex;align-items:center;gap:7px;min-height:36px;padding:0 var(--s3);border-radius:var(--r2);
  font-size:var(--t-small);font-weight:500;color:var(--ink-2);text-decoration:none;
  transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease);
}
.site-nav a.nav-link .ico{opacity:.75}
.site-nav a.nav-link:hover{color:var(--ink);background:var(--hover);text-decoration:none}
.site-nav a.nav-link[aria-current="page"]{color:var(--ink);background:var(--wash)}
.site-nav a.nav-link[aria-current="page"] .ico{color:var(--accent);opacity:1}
.head-tools{display:flex;align-items:center;gap:var(--s2);margin-left:auto}
.menu-btn{display:none}

/* The language switch, as one compact pill group. */
.langbar{display:flex;gap:2px;padding:3px;background:var(--sunken);border:1px solid var(--rule);border-radius:var(--r3)}
.langbar button{
  min-height:26px;min-width:30px;padding:0 8px;border:0;border-radius:var(--r2);
  background:transparent;color:var(--ink-2);font-size:var(--t-meta);cursor:pointer;
  transition:background-color var(--t-fast) var(--ease),color var(--t-fast) var(--ease);
}
.langbar button:hover{color:var(--ink);background:var(--hover)}
.langbar button[aria-pressed="true"]{background:var(--accent);color:var(--on-accent);font-weight:650}

/* Breadcrumbs. */
.crumbs{display:flex;align-items:center;gap:6px;font-size:var(--t-meta);color:var(--ink-3);min-width:0;flex-wrap:wrap}
.crumbs a{color:var(--ink-3)}
.crumbs a:hover{color:var(--ink)}
.crumbs .sep{opacity:.5}
.crumbs .here{color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:40ch}

@media(max-width:980px){
  .brand .brand-sub{display:none}
}
@media(max-width:900px){
  .menu-btn{display:inline-flex}
  .site-head .bar{gap:var(--s2)}
  .site-nav{
    display:none;position:absolute;left:0;right:0;top:100%;
    flex-direction:column;align-items:stretch;gap:2px;
    padding:var(--s3) var(--s4) var(--s4);
    background:var(--page);border-bottom:1px solid var(--rule);box-shadow:var(--shadow-md);
  }
  .site-head[data-open="true"] .site-nav{display:flex}
  .site-nav a.nav-link{min-height:44px;font-size:var(--t-body)}
}
@media(max-width:640px){
  .brand img{width:72px}
  .head-tools .btn-primary .label-long{display:none}
}

/* ------------------------------------------------------------- prose

   Long-form reading: the interface face at 16px, 1.75 leading, at a
   72-character measure, with real callouts, rounded tables and code.
   ------------------------------------------------------------------- */

.prose{font-family:var(--sans);font-size:16px;line-height:1.75;color:var(--ink);max-width:var(--measure)}
.prose > * + *{margin-top:1.1em}
.prose h1,.prose h2,.prose h3,.prose h4{font-family:var(--sans);letter-spacing:-.015em;scroll-margin-top:calc(var(--head-h) + 20px)}
.prose h1{font-size:var(--t-h1);margin-top:1.8em}
.prose h2{font-size:22px;margin-top:2.2em;padding-top:.2em}
.prose h3{font-size:var(--t-h3);margin-top:1.8em}
.prose h4{font-size:var(--t-h4);margin-top:1.5em;color:var(--ink-2)}
.prose p,.prose li{color:color-mix(in srgb,var(--ink) 88%,var(--ink-2))}
.prose strong{font-weight:650;color:var(--ink)}
.prose em{font-style:italic}
.prose ul,.prose ol{padding-left:1.4em}
.prose li{margin-top:.4em}
.prose li::marker{color:var(--accent-dim)}
.prose blockquote{border:1px solid rgba(127,163,216,.22);border-left:3px solid var(--accent);background:var(--wash-soft);border-radius:var(--r2);padding:var(--s3) var(--s4);color:var(--ink-2);font-style:normal}
.prose blockquote > * + *{margin-top:.6em}
.prose a{text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--accent-dim);text-decoration-thickness:1px}
.prose a:hover{text-decoration-color:var(--accent)}
.prose code{font-family:var(--mono);font-size:.86em;background:var(--sunken);border:1px solid var(--rule-soft);border-radius:5px;padding:.12em .38em;color:var(--code-ink)}
.prose pre{background:var(--code-bg);border:1px solid var(--rule);border-radius:var(--r3);padding:var(--s4) var(--s5);overflow:auto;max-width:none;box-shadow:var(--highlight)}
.prose pre code{background:none;border:0;padding:0;font-size:13px;line-height:1.65;color:var(--code-ink)}
.prose hr{margin:2.6em 0}
.prose img{border-radius:var(--r3);border:1px solid var(--rule);box-shadow:var(--shadow-sm)}

/* Tables are data: one rounded container, a tinted header row and
   hairlines between rows, set in tabular figures. */
.prose table{width:100%;border-collapse:separate;border-spacing:0;font-family:var(--sans);font-size:var(--t-small);font-variant-numeric:tabular-nums;max-width:none;display:block;overflow-x:auto;border:1px solid var(--rule);border-radius:var(--r3)}
.prose thead th{text-align:left;font-weight:600;color:var(--ink);background:var(--sunken);border-bottom:1px solid var(--rule);padding:10px var(--s3);white-space:nowrap}
.prose tbody td{border-bottom:1px solid var(--rule-soft);padding:9px var(--s3);vertical-align:top;color:var(--ink-2)}
.prose tbody tr:last-child td{border-bottom:0}
.prose tbody tr:hover td{background:var(--hover)}

.prose :is(h2,h3,h4){position:relative}
.prose .anchor{position:absolute;left:-1.1em;top:0;width:1em;text-align:center;opacity:0;color:var(--ink-3);text-decoration:none;font-family:var(--sans);font-weight:400;transition:opacity var(--t-fast) var(--ease)}
.prose :is(h2,h3,h4):hover .anchor,.prose .anchor:focus-visible{opacity:1}
@media(max-width:1100px){.prose .anchor{display:none}}

.katex{font-size:1.04em}
.katex-display{overflow-x:auto;overflow-y:hidden;padding:4px 0}
.math-error{color:var(--warning)}

/* ------------------------------------------------- form range control */

input[type="range"]{-webkit-appearance:none;appearance:none;background:transparent;height:22px;cursor:pointer;accent-color:var(--accent)}
input[type="range"]::-webkit-slider-runnable-track{height:4px;border-radius:4px;background:var(--control)}
input[type="range"]::-moz-range-track{height:4px;border-radius:4px;background:var(--control)}
input[type="range"]::-moz-range-progress{height:4px;border-radius:4px;background:var(--accent)}
input[type="range"]::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:16px;height:16px;margin-top:-6px;border-radius:50%;background:var(--accent);border:2px solid var(--page);box-shadow:0 0 0 1px var(--accent),0 2px 6px rgba(0,0,0,.4);transition:box-shadow var(--t-fast) var(--ease)}
input[type="range"]::-moz-range-thumb{width:14px;height:14px;border-radius:50%;background:var(--accent);border:2px solid var(--page);box-shadow:0 0 0 1px var(--accent)}
input[type="range"]:hover::-webkit-slider-thumb{box-shadow:0 0 0 1px var(--accent),0 0 0 6px var(--wash)}
input[type="range"]:focus-visible{outline:none}
input[type="range"]:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 2px var(--accent),0 0 0 6px var(--wash)}

/* -------------------------------------------------------------- misc */

.row{display:flex;align-items:center;gap:var(--s3);flex-wrap:wrap}
.spread{display:flex;align-items:center;gap:var(--s3);justify-content:space-between;flex-wrap:wrap}
.bare{list-style:none;margin:0;padding:0}
.rule-top{border-top:1px solid var(--rule)}
.sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}

/* Back to top: appears once a reader is well into a long page. */
.to-top{position:fixed;right:20px;bottom:20px;z-index:30;opacity:0;pointer-events:none;transition:opacity var(--t-fast) var(--ease)}
.to-top.show{opacity:1;pointer-events:auto}

/* A thin reading-progress line under the header on long documents. */
.progress{position:fixed;left:0;top:0;height:2px;width:0;background:var(--accent);z-index:60;pointer-events:none}

@media (max-width:640px){
  .shell,.narrow{padding:0 var(--s4)}
  .btn,.chip,.field{min-height:44px}
  .seg button{min-height:38px}
  .langbar button{min-height:38px}
  .prose{font-size:16px}
}
@media (prefers-reduced-motion:reduce){
  html{scroll-behavior:auto}
  *{animation-duration:.01ms !important;animation-iteration-count:1 !important;transition-duration:.01ms !important;scroll-behavior:auto !important}
}
`;

/* The site footer, identical on every page. */
export const FOOT_CSS = `
.site-foot{border-top:1px solid var(--rule);margin-top:var(--s8);padding:var(--s7) 0 var(--s6);background:var(--sunken)}
.site-foot .foot-grid{display:grid;gap:var(--s6);grid-template-columns:minmax(0,1.1fr) minmax(0,3fr)}
.site-foot .foot-brand img{display:block;width:84px;height:auto;margin-bottom:var(--s3)}
:root:not([data-theme="light"]) .site-foot .foot-brand img{filter:grayscale(1) brightness(0) invert(1)}
.site-foot .foot-brand p{font-size:var(--t-small);color:var(--ink-2);line-height:1.6;max-width:30ch}
.site-foot .foot-brand .badge{margin-top:var(--s3)}
.site-foot h2{font-size:var(--t-meta);font-weight:650;color:var(--ink);margin-bottom:var(--s3);letter-spacing:.02em}
.site-foot .cols{display:grid;gap:var(--s5);grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}
.site-foot li+li{margin-top:var(--s3)}
.site-foot a{font-size:var(--t-small);display:inline-block;color:var(--ink-2)}
.site-foot a:hover{color:var(--accent);text-decoration:none}
.site-foot small{display:block;font-size:var(--t-meta);color:var(--ink-3);line-height:1.45;margin-top:2px}
.site-foot .fine{margin-top:var(--s6);padding-top:var(--s4);border-top:1px solid var(--rule);font-size:var(--t-meta);color:var(--ink-3);line-height:1.7}
@media(max-width:860px){.site-foot .foot-grid{grid-template-columns:minmax(0,1fr)}}
`;

/* Remember the reader's choice of paper or dark, and apply it before the
   first paint so the page never flashes the wrong one. */
export const THEME_BOOTSTRAP = `(function(){try{var t=localStorage.getItem('sscim-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export default { BASE_CSS, FOOT_CSS, THEME_BOOTSTRAP, FONT_SANS, FONT_MONO, FONT_TEXT };
