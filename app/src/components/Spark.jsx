import { useId } from 'react';
import { C } from '../theme.js';

/* The index's recent run, as a sparkline beside the number it explains.

   A 2px line with round ends over a soft fill, and one ringed marker at
   the latest reading. A sparkline has no axes, so its accessible name
   carries the numbers a reader would otherwise read off them. */
export default function Spark({ data, width = 112, height = 34, label = '21-day chain risk index' }) {
  const gid = useId().replace(/:/g, '');
  if (!data?.length) return null;
  const pad = 4;
  const min = Math.min(...data), max = Math.max(...data), rng = max - min || 1;
  const n = data.length;
  const x = (i) => pad + (i / Math.max(1, n - 1)) * (width - pad * 2);
  const y = (v) => height - pad - ((v - min) / rng) * (height - pad * 2);
  const line = data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const area = `${line}L${x(n - 1).toFixed(1)},${height}L${x(0).toFixed(1)},${height}Z`;
  const first = data[0], last = data[n - 1];
  return (
    <svg width={width} height={height} style={{ display: 'block', overflow: 'visible' }} role="img"
      aria-label={`${label}: ${first.toFixed(2)} to ${last.toFixed(2)}, low ${min.toFixed(2)}, high ${max.toFixed(2)}`}>
      <title>{`${label} · low ${min.toFixed(2)} · high ${max.toFixed(2)} · now ${last.toFixed(2)}`}</title>
      <defs>
        <linearGradient id={`sp-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={C.copper} stopOpacity="0.28" />
          <stop offset="1" stopColor={C.copper} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#sp-${gid})`} />
      <path d={line} fill="none" stroke={C.copper} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(n - 1)} cy={y(last)} r="3.5" fill={C.copper} stroke={C.panel} strokeWidth="2" />
    </svg>
  );
}
