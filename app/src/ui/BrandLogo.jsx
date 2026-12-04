import { STROKE, WAFER_PATH, TRACE_PATH, NODES, WORDMARK, LOCKUP } from './brand.js';

/* The SSCIM logo, drawn from the geometry in brand.js (which also feeds the
   static documentation pages and the files in public/).

   It takes the text colour of wherever it sits, so it needs no filter in
   either theme; only the reached node is coloured, in the accent. Pass
   `title` where the logo stands alone; leave it out inside a link or
   control that already carries the name, and it is hidden from assistive
   technology as decoration. */
export default function BrandLogo({
  variant = 'lockup', height = 26, accent = 'var(--accent, #7FA3D8)', title, className = 'brand-logo', style,
}) {
  const w = variant === 'mark' ? 32 : LOCKUP.width;
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true, focusable: 'false' };
  return (
    <svg
      className={className}
      viewBox={`0 0 ${w} 32`}
      width={+((height * w) / 32).toFixed(3)}
      height={height}
      fill="none"
      stroke="currentColor"
      strokeWidth={STROKE}
      strokeLinejoin="miter"
      strokeLinecap="butt"
      style={{ display: 'block', flexShrink: 0, ...style }}
      {...a11y}
    >
      {title && <title>{title}</title>}
      <path d={WAFER_PATH} />
      <path d={TRACE_PATH} />
      {NODES.map((n) => (
        <circle key={n.role} cx={n.x} cy={n.y} r={n.r} stroke="none" fill={n.role === 'reached' ? accent : 'currentColor'} />
      ))}
      {variant !== 'mark' && WORDMARK.letters.map((l, i) => (
        <path key={i} transform={`translate(${+(LOCKUP.wordX + l.x).toFixed(3)} ${LOCKUP.wordY})`} d={l.d} />
      ))}
    </svg>
  );
}
