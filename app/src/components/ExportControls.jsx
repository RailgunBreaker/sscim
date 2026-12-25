import { useState } from 'react';
import { C } from '../theme.js';
import { BILL_TEXT, channels, disclosures } from '../data/exportControls.js';
import { matchDisclosure, stressStatement } from '../engine/exportControls.js';

const format = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 4 });
const amount = n => Number.isFinite(n) ? format.format(n || 0) : '—';
const percent = n => Number.isFinite(n) ? (n || 0).toFixed(2) + '%' : '—';
const link = { color: C.copper };
const panel = { marginTop: 10, border: '1px solid ' + C.line, borderRadius: 9, padding: 12,
  background: C.panel2, color: C.dim, fontSize: 13, lineHeight: 1.55, overflowWrap: 'anywhere' };

function Slider({ label, value, onChange }) {
  return <label style={{ display: 'block', marginTop: 8 }}>
    {label} <b className="mono" style={{ color: C.text }}>{value}%</b>
    <input type="range" min="0" max="100" step="1" aria-label={label} value={value}
      onChange={e => onChange(e.target.valueAsNumber)}
      style={{ display: 'block', width: '100%', height: 32, margin: 0, accentColor: C.copper }} />
  </label>;
}

function Result({ row, item, affected, replaced, openCompany }) {
  if (!row) return <p>{item.name} · Matching annual statement unavailable.</p>;
  const base = item ? item.base ?? row.OperatingRevenue * item.share : row.OperatingRevenue;
  const result = stressStatement(row, base, affected, replaced);
  if (!result) return <p>Positive revenue and a reporting currency are required.</p>;
  const { lostSales, revenueAfter, ebitdaAfter, ebitdaDelta, ebitdaChangePct, margin } = result;
  return <div style={{ borderTop: '1px solid ' + C.line, marginTop: 10, paddingTop: 9 }}>
    {openCompany && <button className="ui-button" onClick={() => openCompany(item.id)}>{item.name} →</button>}
    <div>{row.date} · {row.currency}</div>
    {item && <a href={item.source} style={link} target="_blank" rel="noreferrer">{item.label} ↗</a>}
    <div>Sales base <b>{amount(base)}</b> · {percent(base / row.OperatingRevenue * 100)} of issuer</div>
    <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: '2px 8px', marginTop: 5 }}>
      <span>Revenue</span><b className="mono" style={{ color: C.text, textAlign: 'right' }}>{amount(row.OperatingRevenue)} → {amount(revenueAfter)}</b>
      <span>EBITDA</span><b className="mono" style={{ color: C.text, textAlign: 'right' }}>{amount(row.EBITDA)} → {amount(ebitdaAfter)}</b>
    </div>
    <div style={{ marginTop: 4, color: C.amber }}>Sales lost {amount(lostSales)} · EBITDA Δ {amount(ebitdaDelta)} ({percent(ebitdaChangePct)})</div>
    <div>Issuer gross margin {percent(margin === null ? null : margin * 100)}</div>
  </div>;
}

function Scenario({ entries, openCompany }) {
  const custom = !entries[0].item;
  const [affected, setAffected] = useState(custom ? 0 : 1);
  const [replaced, setReplaced] = useState(0);
  return <>
    <Slider label={custom ? 'Issuer sales affected' : 'Share of sales base affected'} value={affected} onChange={setAffected} />
    <Slider label="Affected sales replaced" value={replaced} onChange={setReplaced} />
    {entries.map(({ row, item }) =>
      <Result key={item?.symbol || 'custom'} row={row} item={item} affected={affected} replaced={replaced} openCompany={openCompany} />)}
    <div style={{ marginTop: 10 }}>
      Assumptions only. Lost sales equal the affected amount less replacements.
      EBITDA falls by the lost sales times the issuer gross margin, holding overhead and depreciation fixed.
      A dash means unavailable. Percentage changes require positive starting EBITDA.
      {' '}<a style={link} href="docs/EXPORT_CONTROLS.md.html">Method and limits</a>
    </div>
  </>;
}

export function ProfileStress({ symbol, row, record }) {
  const item = disclosures.find(d => d.symbol === symbol && matchDisclosure(record, d) === row);
  return <details style={{ marginTop: 8 }}>
    <summary style={{ ...link, cursor: 'pointer', paddingBlock: 7 }}>S. 6088 · Export control stress test</summary>
    {item ? <div>{channels[item.channel]}. The disclosed base includes unrelated business.
      The initial 1% is illustrative.</div>
      : <div>No matching filing split for this period. Set a hypothetical share of total sales. Exposure is unknown.</div>}
    <Scenario entries={[{ row, item }]} />
  </details>;
}

export function BillExposure({ data, openCompany }) {
  return <section aria-label="S. 6088 financial scenarios" style={panel}>
    <strong style={{ color: C.text }}>Company exposure · S. 6088</strong>
    <p>As of December 25, 2026, Congress had passed the <a style={link} href={BILL_TEXT} target="_blank" rel="noreferrer">bill</a>.
      {' '}The <a style={link} href="https://www.axios.com/2026/12/24/trump-chip-export-control-veto-nvidia" target="_blank" rel="noreferrer">December 24 report</a> described a plan to sign. Enactment remains unverified here.</p>
    <p>Test an incremental restriction beyond existing rules. Each group starts at 1% of its sales base with no replacement.
      These scenarios leave the chain index unchanged.</p>
    {Object.entries(channels).map(([key, label]) => {
      const entries = disclosures.filter(d => d.channel === key).map(item =>
        ({ item, row: matchDisclosure(data.issuers[item.symbol], item) }));
      return <details key={key} open={key === 'chips'} style={{ ...panel, background: C.panel }}>
        <summary style={{ ...link, cursor: 'pointer', fontWeight: 600 }}>{label} ({entries.length})</summary>
        <div style={{ marginTop: 5 }}>{key === 'cloud'
          ? 'Worldwide segments include unrelated services. No restricted customer share is disclosed here.'
          : 'China sales include products outside the bill. Reporting locations differ by issuer.'}</div>
        <Scenario entries={entries} openCompany={openCompany} />
      </details>;
    })}
  </section>;
}
