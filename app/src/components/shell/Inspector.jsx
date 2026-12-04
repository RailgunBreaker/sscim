import { useEffect, useRef } from 'react';
import Icon from '../../ui/Icon.jsx';
import { useVault } from '../../data/VaultContext.jsx';
import { useInteraction } from '../../interaction/InteractionContext.jsx';
import { entityLabel } from '../LensBar.jsx';

/* ====================================================================
   The details panel: whatever is selected, in a column of its own.

   It used to be the left half of the intelligence pane, three screens
   below the map, so choosing an event in the feed meant scrolling up to
   see where it was and down again to read it. Now the selection always
   lands in the same place, beside whatever view is open, and scrolls on
   its own.

   It is resizable, because a company profile with its supplier network
   wants far more width than an event summary: drag the left edge, use
   the arrow keys on it, or press "widen". The width is remembered.
   ==================================================================== */

const KIND_ICON = {
  Event: 'activity', Company: 'building', Country: 'globe', Stage: 'flow',
  Centre: 'target', Scenario: 'alert', facility: 'factory',
};

export const INSPECTOR_MIN = 360;
export const inspectorMax = () => Math.max(INSPECTOR_MIN, Math.min(Math.round(window.innerWidth * 0.62), 1100));
export const clampInspector = (w) => Math.max(INSPECTOR_MIN, Math.min(inspectorMax(), Math.round(w)));
export const defaultInspectorWidth = () => clampInspector(Math.max(420, Math.min(620, window.innerWidth * 0.32)));

export default function Inspector({ id, width, setWidth, onClose, highlight, scenarioName, children }) {
  const { data, engine } = useVault();
  const { state, back, clear } = useInteraction();
  const { selected, history } = state;
  const label = entityLabel(selected, {
    COUNTRY_NAMES: data.COUNTRY_NAMES, STAGE_BY_ID: engine.STAGE_BY_ID,
    COMPANY_BY_ID: data.COMPANY_BY_ID, EVENTS: data.EVENTS,
  }, scenarioName);

  /* Reading a new selection starts at the top of it. */
  const bodyRef = useRef(null);
  const selKey = selected ? `${selected.type}:${selected.id}` : '';
  useEffect(() => { if (bodyRef.current) bodyRef.current.scrollTop = 0; }, [selKey]);

  const wide = width >= Math.min(inspectorMax(), 900);
  const toggleWide = () => setWidth(wide ? null : inspectorMax());

  const onPointerDown = (e) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = width;
    document.body.classList.add('is-resizing');
    const move = (ev) => setWidth(clampInspector(startW + (startX - ev.clientX)));
    const up = () => {
      document.body.classList.remove('is-resizing');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const onKeyDown = (e) => {
    const step = e.shiftKey ? 96 : 24;
    if (e.key === 'ArrowLeft') { e.preventDefault(); setWidth(clampInspector(width + step)); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setWidth(clampInspector(width - step)); }
    else if (e.key === 'Home') { e.preventDefault(); setWidth(INSPECTOR_MIN); }
    else if (e.key === 'End') { e.preventDefault(); setWidth(inspectorMax()); }
  };

  return (
    <aside
      id={id}
      className={highlight ? 'shell-insp tour-target' : 'shell-insp'}
      aria-label="Details"
    >
      <button
        type="button"
        className="insp-resize"
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize the details panel"
        aria-valuemin={INSPECTOR_MIN}
        aria-valuemax={inspectorMax()}
        aria-valuenow={width}
        title="Drag to resize · double-click to reset"
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        onDoubleClick={() => setWidth(null)}
      />
      <div className="insp-head">
        {label ? (
          <>
            <span className="insp-kind"><Icon name={KIND_ICON[label.kind] || 'eye'} size={13} />{label.kind}</span>
            <span className="insp-name" title={label.name}>
              <span className="sr">Selected: </span>{label.name}
            </span>
          </>
        ) : <span className="insp-name" style={{ color: 'var(--ink-3, #838C96)', fontWeight: 500 }}>Nothing selected</span>}
        <span className="sr" aria-live="polite">{label ? `${label.kind}: ${label.name}` : 'Nothing selected'}</span>
        <div className="insp-actions">
          <button type="button" className="insp-btn" onClick={back} disabled={!history.length} aria-label="Back to previous selection" title="Back">
            <Icon name="arrowLeft" size={16} />
          </button>
          <button type="button" className="insp-btn" onClick={clear} disabled={!selected} aria-label="Clear selection" title="Clear selection">
            <Icon name="undo" size={16} />
          </button>
          <button type="button" className="insp-btn" onClick={toggleWide} aria-pressed={wide} aria-label="Widen the details panel" title={wide ? 'Restore width' : 'Widen'}>
            <Icon name={wide ? 'minimize' : 'maximize'} size={15} />
          </button>
          <button type="button" className="insp-btn" onClick={onClose} aria-label="Close the details panel" title="Close">
            <Icon name="x" size={16} />
          </button>
        </div>
      </div>
      <div className="insp-body" ref={bodyRef}>
        {children}
      </div>
    </aside>
  );
}
