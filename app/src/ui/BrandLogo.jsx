import { brandShapes, LAYOUTS, DEFAULT_TONES } from './brand.js';

/* The SSCIM logo, drawn from the geometry in brand.js (which also feeds the
   static documentation pages and the files in public/).

   The ink takes the text colour of wherever the logo sits, so it needs no
   filter in either theme; the two blue nodes and the chip's core take the
   accent. Pass `title` where the logo stands alone; leave it out inside a
   link or control that already carries the name, and it is hidden from
   assistive technology as decoration. */
export default function BrandLogo({
  variant = 'lockup', height = 26, accent = DEFAULT_TONES.accent, link = DEFAULT_TONES.link,
  title, className = 'brand-logo', style,
}) {
  const { width: w, height: h } = LAYOUTS[variant];
  const tones = { ink: DEFAULT_TONES.ink, link, accent };
  const a11y = title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true, focusable: 'false' };
  return (
    <svg
      className={className}
      viewBox={`0 0 ${w} ${h}`}
      width={+((height * w) / h).toFixed(3)}
      height={height}
      style={{ display: 'block', flexShrink: 0, ...style }}
      {...a11y}
    >
      {title && <title>{title}</title>}
      {brandShapes(variant).map((s, i) => (
        <path
          key={i}
          transform={s.at ? `translate(${s.at.x} ${s.at.y})` : undefined}
          fillRule={s.evenOdd ? 'evenodd' : undefined}
          fill={tones[s.role]}
          d={s.d}
        />
      ))}
    </svg>
  );
}
