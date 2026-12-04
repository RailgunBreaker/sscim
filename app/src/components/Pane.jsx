import { C } from '../theme.js';
import { color, space, font, typeStyle } from '../ui/tokens.js';
import { t } from '../i18n/index.js';
import Icon from '../ui/Icon.jsx';

/* Pane headers used to read "LAYER 2 · INDUSTRY FLOW · TAP A STAGE FOR ITS
   SUBSECTION" — all caps, 10px, 2px of letter-spacing, in copper. Three
   problems at once: "Layer 2" is the internal architecture rather than
   anything a reader wants, the shouted setting made a title harder to scan
   than the body text beneath it, and the instruction was welded onto the
   name.

   The layer numbering stays in the developer documentation, where it is
   accurate and useful. Here a pane gets a name and, where an instruction
   genuinely helps, a separate line of ordinary prose. */

/* Each workspace pane is a card: a hairline boundary, rounded corners, a
   header strip with an icon, the name and — where it helps — one line of
   instruction. The body keeps the page's own dark field, because the map
   and graphs are drawn and contrast-checked against it. */
const ICONS = { 'World map': 'map', 'Facility network': 'network', 'Industry flow': 'flow', Intelligence: 'activity', 'Countries by exposure': 'globe' };

export default function Pane({ title, hint, children, id, highlight, icon, actions, headless, fill }) {
  const glyph = icon || ICONS[title];
  const cls = ['pane-card', highlight && 'tour-target', fill && 'pane-fill'].filter(Boolean).join(' ');
  return (
    /* minWidth: 0 lets this pane shrink below its content's intrinsic
       width, so a wide graph scrolls inside the pane rather than pushing
       the whole page into horizontal scrolling. */
    <section
      id={id}
      className={cls}
      aria-label={t(title)}
      style={{
        background: C.bg, display: 'flex', flexDirection: 'column', minWidth: 0, overflowX: 'hidden',
        border: `1px solid ${color.border.default}`, borderRadius: 12,
        boxShadow: '0 1px 2px rgba(0,0,0,.22)',
        ...(fill ? { flex: '1 1 auto', minHeight: 0 } : null),
      }}
    >
      {!headless && (
        <div
          style={{
            padding: `${space.sm + 2}px ${space.lg}px`,
            minHeight: 48,
            borderBottom: `1px solid ${color.border.subtle}`,
            background: C.panel2,
            display: 'flex',
            alignItems: 'center',
            gap: space.sm,
            flexWrap: 'wrap',
          }}
        >
          {glyph && (
            <span aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 26, height: 26, borderRadius: 8, background: 'rgba(127,163,216,.14)', color: C.copper, flexShrink: 0 }}>
              <Icon name={glyph} size={15} />
            </span>
          )}
          <h2 style={{ ...typeStyle.heading, fontSize: font.size.body, margin: 0 }}>{t(title)}</h2>
          {hint && <span style={{ ...typeStyle.meta, minWidth: 0 }}>{t(hint)}</span>}
          {actions && <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: space.sm }}>{actions}</div>}
        </div>
      )}
      <div style={{ flex: 1, minHeight: 0, minWidth: 0, ...(fill ? { display: 'flex', flexDirection: 'column' } : null) }}>{children}</div>
    </section>
  );
}
