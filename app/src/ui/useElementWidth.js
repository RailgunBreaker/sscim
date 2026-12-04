import { useEffect, useRef, useState } from 'react';

/* The width an element is actually given, in CSS pixels, kept current as
   the panel around it is resized.

   The graphs used to draw into a fixed viewBox and let the browser scale
   the picture to fit, which scaled the text with it: an 11px label in a
   1220-unit drawing shown 860px wide is a 7.8px label. Laying a graph out
   to the width it really has keeps its text at the size it was written.

   `fallback` is what is returned before the first measurement, and
   wherever ResizeObserver does not exist (jsdom). */
export default function useElementWidth(fallback = 960) {
  const ref = useRef(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    let raf = 0;
    const read = () => {
      const w = Math.round(el.getBoundingClientRect().width);
      if (w > 0) setWidth((prev) => (Math.abs(prev - w) >= 1 ? w : prev));
    };
    read();
    const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(read); });
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);
  return [ref, width];
}

/* A width estimate for a run of UI sans text, good to a few percent, so a
   label can be wrapped to fit a box without a canvas (which jsdom lacks).
   Units are em; multiply by the font size. */
const NARROW = new Set([...'iljtfr.,:;!|\'"()[]/ I1']);
const WIDE = new Set([...'mwMW@%&']);
export function textWidth(str, size = 12, weight = 400) {
  let em = 0;
  for (const ch of String(str)) {
    if (NARROW.has(ch)) em += 0.3;
    else if (WIDE.has(ch)) em += 0.86;
    else if (ch >= 'A' && ch <= 'Z') em += 0.66;
    else if (ch >= '0' && ch <= '9') em += 0.58;
    else em += 0.54;
  }
  return em * size * (weight >= 600 ? 1.04 : 1);
}

/* Break a label into at most `maxLines` lines that each fit `maxW`
   pixels, on word boundaries, with an ellipsis if it still does not fit. */
export function wrapLabel(str, maxW, { size = 12, weight = 400, maxLines = 2 } = {}) {
  const words = String(str).split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const next = cur ? `${cur} ${words[i]}` : words[i];
    if (textWidth(next, size, weight) <= maxW || !cur) { cur = next; continue; }
    lines.push(cur);
    cur = words[i];
    if (lines.length === maxLines - 1) {
      cur = words.slice(i).join(' ');
      break;
    }
  }
  if (cur) lines.push(cur);
  const last = lines.length - 1;
  if (textWidth(lines[last], size, weight) > maxW) {
    let s = lines[last];
    while (s.length > 1 && textWidth(`${s}…`, size, weight) > maxW) s = s.slice(0, -1);
    lines[last] = `${s.trimEnd()}…`;
  }
  return lines;
}
