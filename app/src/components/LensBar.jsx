import { color, space, font, radius, typeStyle } from '../ui/tokens.js';
import { SegmentedControl, Button, StatusBadge } from '../ui/primitives.jsx';
import { useVault } from '../data/VaultContext.jsx';
import { useInteraction } from '../interaction/InteractionContext.jsx';
import { LENSES, LENS_LABELS } from '../interaction/reducer.js';
import Icon from '../ui/Icon.jsx';

/* WHAT THIS BAR USED TO BE. One row holding two radiogroups of identical
   appearance — VIEW (Geographic / Topology / Split / ⇄ Facility Playground)
   and LENS (Structural / Operational / Hazard Δ / Selected share) — plus a
   focus breadcrumb and two history buttons, all at 9 to 11px with 1.5px of
   letter-spacing on the group labels. Two different KINDS of choice, drawn
   the same way, are read as one list of eight peers.

   They are not peers. The first picks WHICH WORKSPACE you are in; the
   second picks WHICH MEASUREMENT is shaded within it. So the workspace
   choice is now primary and named for the task, and the lens is a
   secondary control that reads as subordinate to it.

   THE NETWORK WORKSPACE IS GONE, and with it the side-by-side modifier
   that existed to put it next to the map. The documented supplier
   network was never a view of the world; it was a view of ONE FIRM and
   its counterparties, which is why every visit to it began by choosing
   a firm. It is a section of that firm's profile now, where the company
   it is centred on is named above it, and the industry flow it should
   be read against sits beside it. Old links carrying `view=topology` or
   `view=split` open the map, which is the honest fallback: it never
   shows a reader a network for a company they did not pick. */

const WORKSPACES = [
  { value: 'geographic', label: 'Map', icon: 'map', title: 'World map of facilities and country exposure' },
  { value: 'playground', label: 'Facilities', icon: 'network', title: 'Trace the modeled network around one plant, at full width. Modeled relationships, not shipments.' },
];

export function entityLabel(sel, { COUNTRY_NAMES, STAGE_BY_ID, COMPANY_BY_ID, EVENTS }, scenarioName) {
  if (!sel) return null;
  if (sel.type === 'scenario') return { kind: 'Scenario', name: scenarioName || 'Active scenario' };
  if (sel.type === 'centre') {
    const [cid, sid] = String(sel.id).split('::');
    return { kind: 'Centre', name: `${COUNTRY_NAMES[cid] || cid} · ${STAGE_BY_ID[sid]?.name || sid}` };
  }
  if (sel.type === 'country') return { kind: 'Country', name: COUNTRY_NAMES[sel.id] || sel.id };
  if (sel.type === 'stage') return { kind: 'Stage', name: STAGE_BY_ID[sel.id]?.name || sel.id };
  if (sel.type === 'company') return { kind: 'Company', name: COMPANY_BY_ID[sel.id]?.name || sel.id };
  if (sel.type === 'event') return { kind: 'Event', name: EVENTS.find((e) => e.id === sel.id)?.title || sel.id };
  return { kind: sel.type, name: sel.id };
}

/* The shading control on its own, for the desktop frame, where it sits in
   the header of the view it shades rather than in a bar of its own. */
export function LensControl() {
  const { state, setLens, lensAvailable } = useInteraction();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: space.sm, minWidth: 0 }}>
      <span id="lens-label" style={{ ...typeStyle.meta, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="layers" size={14} />Shading</span>
      <SegmentedControl
        size="sm"
        label="Metric shown on the graph"
        options={LENSES.map((l) => ({
          value: l,
          label: LENS_LABELS[l],
          disabled: !lensAvailable(l),
          title: !lensAvailable(l)
            ? 'Available only while a hazard is placed on the map'
            : `Shade by ${LENS_LABELS[l]}`,
        }))}
        value={state.lens}
        onChange={setLens}
      />
    </div>
  );
}

export default function LensBar({ scenarioName, onWorkspace }) {
  const { data, engine } = useVault();
  const { state, setLens, clear, back, lensAvailable, setViewMode } = useInteraction();
  const { lens, selected, history, scenarioActive, viewMode } = state;

  const names = {
    COUNTRY_NAMES: data.COUNTRY_NAMES, STAGE_BY_ID: engine.STAGE_BY_ID,
    COMPANY_BY_ID: data.COMPANY_BY_ID, EVENTS: data.EVENTS,
  };
  const label = entityLabel(selected, names, scenarioName);
  /* A link from before the network workspace was folded into the company
     profile can still carry `topology` or `split`; both open the map. */
  const workspace = WORKSPACES.some((w) => w.value === viewMode) ? viewMode : 'geographic';

  /* Only the lens applies to both workspaces. Facilities has its own
     controls, which live with the graph rather than in the chrome. */
  return (
    <nav
      className="cbar"
      aria-label="Workspace"
      style={{
        display: 'flex', alignItems: 'center', gap: space.md, flexWrap: 'wrap',
        padding: `0 ${space.lg}px ${space.md}px`,
      }}
    >
      <SegmentedControl
        label="Workspace"
        options={WORKSPACES.map((w) => ({ value: w.value, label: w.label, icon: w.icon, title: w.title }))}
        value={workspace}
        onChange={(v) => { setViewMode(v); onWorkspace?.(); }}
      />

      <div style={{ display: 'flex', alignItems: 'center', gap: space.sm, minWidth: 0 }}>
        <span id="lens-label" style={{ ...typeStyle.meta, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 6 }}><Icon name="layers" size={14} />Shading</span>
        <SegmentedControl
          size="sm"
          label="Metric shown on the graph"
          options={LENSES.map((l) => ({
            value: l,
            label: LENS_LABELS[l],
            disabled: !lensAvailable(l),
            title: !lensAvailable(l)
              ? 'Available only while a hazard is placed on the map'
              : `Shade by ${LENS_LABELS[l]}`,
          }))}
          value={lens}
          onChange={setLens}
        />
      </div>

      {/* minWidth 0 is what actually stops the page scrolling sideways. A
          flex item defaults to min-width:auto, so this group refused to
          shrink below its content and pushed the document to 476px at a
          375px viewport — the selection readout alone is 380px of one long
          event title. Constraining the group, and letting the readout be
          the part that gives, keeps every control reachable. */}
      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: space.sm, flexWrap: 'wrap', minWidth: 0, maxWidth: '100%' }}>
        {scenarioActive && <StatusBadge tone="warning">Hazard applied</StatusBadge>}

        {/* The selection is announced to assistive technology when it
            changes, because a graph highlight is invisible to a reader who
            is not looking at the graph. */}
        <span
          aria-live="polite"
          style={{
            ...typeStyle.meta,
            flex: '1 1 auto', minWidth: 0, maxWidth: 440,
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '4px 6px 4px 4px', borderRadius: radius.pill,
            border: `1px solid ${label ? 'rgba(127,163,216,.3)' : color.border.default}`,
            background: label ? color.surface.selected : 'transparent',
            overflow: 'hidden', whiteSpace: 'nowrap',
          }}
        >
          {label ? (
            <>
              <span style={{ flexShrink: 0, padding: '1px 8px', borderRadius: radius.pill, background: color.state.accent, color: color.text.onAccent, fontWeight: 650, fontSize: 12 }}>
                {label.kind}
              </span>
              <span className="sr">Selected: </span>
              <span style={{ color: color.text.primary, overflow: 'hidden', textOverflow: 'ellipsis', minWidth: 0 }}>{label.name}</span>
            </>
          ) : <span style={{ padding: '0 6px' }}>Nothing selected</span>}
        </span>

        <Button variant="quiet" size="sm" onClick={back} disabled={!history.length} aria-label="Back to previous selection">
          <Icon name="arrowLeft" size={14} />
          Back
        </Button>
        <Button variant="quiet" size="sm" onClick={clear} disabled={!selected} aria-label="Clear selection">
          <Icon name="x" size={14} />
          Clear
        </Button>
      </div>
    </nav>
  );
}
