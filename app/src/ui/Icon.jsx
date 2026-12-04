import { ICON_PATHS } from './icons.js';

/* An icon is decoration beside a word or inside a named control, never a
   label on its own — so it is always hidden from assistive technology. The
   path data is shared with the static documentation generator (icons.js). */
export default function Icon({ name, size = 16, strokeWidth = 1.8, style, className }) {
  const d = ICON_PATHS[name];
  if (!d) return null;
  return (
    <svg
      className={className ? `ico ${className}` : 'ico'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      style={{ flexShrink: 0, display: 'inline-block', verticalAlign: 'middle', ...style }}
    >
      <path d={d} />
    </svg>
  );
}
