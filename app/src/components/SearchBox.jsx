import { useState, useMemo, useRef, useEffect, useId } from 'react';
import { C } from '../theme.js';
import { t } from '../i18n/index.js';
import { useVault } from '../data/VaultContext.jsx';
import Icon from '../ui/Icon.jsx';

/* ====================================================================
   SearchBox — find a stage, company or country and open it.

   December 2026: a real combobox. `/` focuses it from anywhere on the
   dashboard, the arrow keys move through the results, Enter opens one and
   Escape closes the list. Each result says what KIND of thing it is in a
   word and an icon, instead of the old CO / CTRY abbreviations.
   ==================================================================== */

const KIND = {
  stage: { label: 'Stage', icon: 'flow' },
  company: { label: 'Company', icon: 'building' },
  country: { label: 'Country', icon: 'globe' },
};

export default function SearchBox({ setSel }) {
  const { data } = useVault();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listId = useId();

  const results = useMemo(() => {
    if (q.trim().length < 2) return [];
    const term = q.trim().toLowerCase();
    const out = [];
    data.STAGES.forEach((s) => s.name.toLowerCase().includes(term) && out.push({ type: 'stage', id: s.id, label: s.name }));
    data.COMPANIES.forEach((c) => c.name.toLowerCase().includes(term) && out.push({ type: 'company', id: c.id, label: c.name }));
    Object.entries(data.COUNTRY_NAMES).forEach(([id, n]) => n.toLowerCase().includes(term) && out.push({ type: 'country', id, label: n }));
    return out.slice(0, 8);
  }, [q, data]);

  useEffect(() => { setActive(0); }, [q]);

  /* `/` focuses the search from anywhere, unless the reader is already
     typing into something. */
  useEffect(() => {
    const onKey = (e) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '') || e.target?.isContentEditable;
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        inputRef.current?.focus();
      }
      /* Ctrl K / ⌘K: the shortcut most tools use for "find anything". It
         works even while typing elsewhere, because that is when it is
         wanted. */
      if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const pick = (r) => { setSel({ type: r.type, id: r.id }); setQ(''); setOpen(false); inputRef.current?.blur(); };
  const showList = open && results.length > 0;

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown' && results.length) { e.preventDefault(); setOpen(true); setActive((i) => (i + 1) % results.length); }
    else if (e.key === 'ArrowUp' && results.length) { e.preventDefault(); setActive((i) => (i - 1 + results.length) % results.length); }
    else if (e.key === 'Enter' && results[active]) { e.preventDefault(); pick(results[active]); }
    else if (e.key === 'Escape') { if (q) setQ(''); else inputRef.current?.blur(); setOpen(false); }
  };

  return (
    <div className="dash-search-wrap" style={{ position: 'relative', flex: '0 1 260px', minWidth: 160 }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: C.faint, display: 'flex', pointerEvents: 'none' }}>
        <Icon name="search" size={15} />
      </span>
      <input
        ref={inputRef}
        type="text"
        inputMode="search"
        enterKeyHint="search"
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList ? `${listId}-${active}` : undefined}
        aria-label="Search stages, companies and countries"
        aria-keyshortcuts="Control+K /"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 120)}
        onKeyDown={onKeyDown}
        placeholder={t('Search…')}
        className="dash-search"
        style={{
          width: '100%', background: C.panel2, border: `1px solid ${C.line}`, borderRadius: 8, color: C.text,
          padding: '0 74px 0 32px', minHeight: 34, fontSize: 13, fontFamily: 'inherit', outline: 'none',
        }}
      />
      {!q && (
        <span aria-hidden="true" className="search-kbd" style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', display: 'inline-flex', gap: 3 }}>
          <span className="kbd">Ctrl</span><span className="kbd">K</span>
        </span>
      )}
      {showList && (
        <div
          id={listId}
          role="listbox"
          aria-label="Search results"
          style={{
            position: 'absolute', top: 'calc(100% + 6px)', right: 0, left: 0, minWidth: 260, zIndex: 1300,
            background: C.panel, border: `1px solid ${C.line}`, borderRadius: 12, overflow: 'hidden',
            boxShadow: '0 18px 48px rgba(0,0,0,.5), 0 4px 12px rgba(0,0,0,.3)', padding: 4,
          }}
        >
          {results.map((r, i) => {
            const k = KIND[r.type];
            const on = i === active;
            return (
              <div
                key={r.type + r.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={on}
                onMouseDown={(e) => { e.preventDefault(); pick(r); }}
                onMouseEnter={() => setActive(i)}
                style={{
                  padding: '8px 10px', fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10,
                  borderRadius: 8, background: on ? 'rgba(127,163,216,.14)' : 'transparent', color: on ? C.text : C.dim,
                }}
              >
                <span aria-hidden="true" style={{ display: 'flex', color: on ? C.copper : C.faint }}><Icon name={k.icon} size={15} /></span>
                <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.label}</span>
                <span style={{ fontSize: 12, color: C.faint }}>{k.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
