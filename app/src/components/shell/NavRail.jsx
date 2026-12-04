import Icon from '../../ui/Icon.jsx';
import { t } from '../../i18n/index.js';

/* The three views a reader moves between, and the two ways out of the
   dashboard. A rail rather than a row of tabs because it costs width, not
   height, and on a laptop the map and the graphs need the height more.

   Every item carries a word under its icon. An icon-only rail is tidier
   and much harder to learn; the labels are the reason a first-time reader
   can use it without hovering over each one. */
export const VIEWS = [
  { value: 'overview', label: 'Overview', icon: 'grid', title: 'The index, the timeline, the world map and the industry flow' },
  { value: 'facilities', label: 'Facilities', icon: 'network', title: 'Trace the modeled network around one plant. Modeled relationships, not shipments.' },
  { value: 'intel', label: 'Intelligence', icon: 'activity', title: 'Events, watchlist, companies, movers and capital' },
];

export default function NavRail({ view, setView, onHelp }) {
  return (
    <nav className="shell-rail" aria-label="Dashboard views">
      <div className="rail-group">
        {VIEWS.map((v) => (
          <button
            key={v.value}
            type="button"
            className="rail-item"
            aria-current={view === v.value ? 'page' : undefined}
            onClick={() => setView(v.value)}
            title={v.title}
          >
            <Icon name={v.icon} size={20} />
            <span>{t(v.label)}</span>
          </button>
        ))}
      </div>
      <div className="rail-group">
        <a className="rail-item" href="docs.html" title="The documentation library: methodology, sources and every figure's derivation">
          <Icon name="book" size={20} />
          <span>Docs</span>
        </a>
        <button type="button" className="rail-item" onClick={onHelp} title="A short guided tour of the dashboard">
          <Icon name="help" size={20} />
          <span>{t('Help')}</span>
        </button>
      </div>
    </nav>
  );
}
