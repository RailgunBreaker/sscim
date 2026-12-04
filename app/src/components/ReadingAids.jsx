import { useEffect, useState } from 'react';
import Icon from '../ui/Icon.jsx';

/* ====================================================================
   ReadingAids — the three small things that make a long page easy to be
   in: knowing which section you are in (useScrollSpy, which drives the
   "On this page" rail), knowing how far through you are (ReadingProgress)
   and getting back to the top without a long scroll (BackToTop).

   All three are passive. None of them moves content; the progress line
   changes width with the scroll position and nothing else, and the
   back-to-top button fades in. Under prefers-reduced-motion the shared
   stylesheet turns the fade off, and the smooth scroll falls back to a
   jump.
   ==================================================================== */

/* The id of the section nearest the top of the viewport. Recomputed from
   scratch on every scroll frame so it cannot drift. */
export function useScrollSpy(ids, offset = 120) {
  const [active, setActive] = useState(ids[0] ?? null);
  useEffect(() => {
    let queued = false;
    const mark = () => {
      queued = false;
      let best = ids[0] ?? null;
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top - offset <= 0) best = id;
      }
      setActive(best);
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(mark); } };
    mark();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, [ids.join('|'), offset]); // eslint-disable-line react-hooks/exhaustive-deps
  return active;
}

function useScrollFraction() {
  const [state, setState] = useState({ fraction: 0, y: 0 });
  useEffect(() => {
    let queued = false;
    const read = () => {
      queued = false;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - doc.clientHeight);
      setState({ fraction: Math.min(1, Math.max(0, window.scrollY / max)), y: window.scrollY });
    };
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(read); } };
    read();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, []);
  return state;
}

export function ReadingProgress() {
  const { fraction } = useScrollFraction();
  return <div className="progress" aria-hidden="true" style={{ width: `${(fraction * 100).toFixed(2)}%` }} />;
}

export function BackToTop({ label = 'Back to top' }) {
  const { y } = useScrollFraction();
  const show = y > 900;
  return (
    <button
      type="button"
      className={`btn btn-icon to-top${show ? ' show' : ''}`}
      aria-label={label}
      title={label}
      tabIndex={show ? 0 : -1}
      onClick={() => window.scrollTo({ top: 0 })}
    >
      <Icon name="arrowUp" size={17} />
    </button>
  );
}

/* The "On this page" rail. */
export function OnThisPage({ title = 'On this page', sections, active }) {
  return (
    <nav className="toc" aria-label={title}>
      <p>{title}</p>
      <ul>
        {sections.map(([id, label]) => (
          <li key={id}>
            <a href={`#${id}`} className={active === id ? 'here' : undefined} aria-current={active === id ? 'location' : undefined}>
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/* Shared styles for the rail, so the guide and the changelog draw it the
   same way the generated document pages do. */
export const TOC_CSS = `
.toc{position:sticky;top:calc(var(--head-h) + 24px);max-height:calc(100vh - var(--head-h) - 48px);overflow:auto}
.toc p{font-size:var(--t-meta);font-weight:650;color:var(--ink);margin:0 0 var(--s3);padding-left:var(--s3);display:flex;align-items:center;gap:6px}
.toc ul{list-style:none;margin:0;padding:0;border-left:1px solid var(--rule)}
.toc a{display:block;padding:6px var(--s3);margin-left:-1px;border-left:2px solid transparent;color:var(--ink-3);font-size:var(--t-small);line-height:1.4;transition:color var(--t-fast) var(--ease),border-color var(--t-fast) var(--ease)}
.toc a:hover{color:var(--ink);text-decoration:none}
.toc a.here{color:var(--accent);border-left-color:var(--accent);font-weight:600}
`;
