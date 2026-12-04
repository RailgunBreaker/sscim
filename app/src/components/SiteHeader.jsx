import { useEffect, useRef, useState } from 'react';
import Icon from '../ui/Icon.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import BrandLogo from '../ui/BrandLogo.jsx';
import { NAV } from './siteNav.js';

/* ====================================================================
   SiteHeader — the one header on every reading page.

   Landing, guide, updates and the documentation library each carried their
   own copy of this bar, with slightly different links in slightly different
   orders. It is one component now (and one string template in the static
   document generator, built from the same NAV list below).

   What it gives a reader: the brand, the four destinations with icons and a
   visible "you are here", the page's own tools (language, theme), and the
   one primary action. On a phone the destinations fold into a menu instead
   of disappearing — before, below 640px there was no way to reach the guide
   or the library from the header at all.
   ==================================================================== */

export { NAV };

const LANG_NAMES = { en: 'English', zh: '简体中文 — Simplified Chinese', tw: '繁體中文 — Traditional Chinese', ja: '日本語 — Japanese' };

export default function SiteHeader({
  current, labels = {}, lang, setLang, langLabels, theme = false, cta = 'Open dashboard', subtitle,
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onDown = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onDown); };
  }, [open]);

  return (
    <header className="site-head" data-open={open} ref={ref}>
      <div className="shell bar">
        <a className="brand" href="index.html" aria-label="SSCIM home">
          <BrandLogo height={32} />
          {subtitle && <span className="brand-sub">{subtitle}</span>}
        </a>

        <nav className="site-nav" id="site-nav" aria-label="Site">
          {NAV.map((item) => (
            <a
              key={item.id}
              className="nav-link"
              href={item.href}
              aria-current={current === item.id ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              <Icon name={item.icon} size={16} />
              {labels[item.id] || item.label}
            </a>
          ))}
        </nav>

        <div className="head-tools">
          {setLang && langLabels && (
            <div className="langbar" role="group" aria-label="Language">
              {Object.entries(langLabels).map(([l, label]) => (
                <button key={l} type="button" aria-pressed={lang === l}
                  aria-label={LANG_NAMES[l] || label} onClick={() => setLang(l)}>
                  {label}
                </button>
              ))}
            </div>
          )}
          {theme && <ThemeToggle />}
          {/* The visible label drops on a phone; the accessible name does not. */}
          <a className="btn btn-primary btn-sm" href="sscim-app.html" aria-label={cta}>
            <span className="label-long">{cta}</span>
            <Icon name="arrowRight" size={15} />
          </a>
          <button
            type="button"
            className="btn btn-quiet btn-sm btn-icon menu-btn"
            aria-expanded={open}
            aria-controls="site-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            <Icon name={open ? 'x' : 'menu'} size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}
