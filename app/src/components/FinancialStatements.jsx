import { useEffect, useState } from 'react';
import { ProfileStress, BillExposure } from './ExportControls.jsx';
import { C } from '../theme.js';

const sections = [
  ['Income statement', {
    OperatingRevenue: 'Operating revenue', CostOfRevenue: 'Cost of revenue', GrossProfit: 'Gross profit',
    ResearchAndDevelopment: 'R&D', OperatingExpense: 'Operating expenses', OperatingIncome: 'Operating income',
    EBIT: 'EBIT', DepreciationAndAmortization: 'Depreciation & amortization',
    ReconciledDepreciation: 'Reconciled depreciation', EBITDA: 'EBITDA', PretaxIncome: 'Pretax income',
    TaxProvision: 'Tax provision', NetIncome: 'Net income',
  }],
  ['Balance sheet', {
    CashAndCashEquivalents: 'Cash & equivalents', Inventory: 'Inventory', CurrentAssets: 'Current assets',
    TotalAssets: 'Total assets', CurrentLiabilities: 'Current liabilities',
    TotalLiabilitiesNetMinorityInterest: 'Liabilities excl. minority interest',
    TotalDebt: 'Total debt', StockholdersEquity: 'Stockholders’ equity',
  }],
  ['Cash flows', {
    OperatingCashFlow: 'Operations', InvestingCashFlow: 'Investing', FinancingCashFlow: 'Financing',
    CapitalExpenditure: 'Capital expenditure', FreeCashFlow: 'Free cash flow',
  }],
  ['Period valuation', { PbRatio: 'Price to book (PBR)', PeRatio: 'Price to earnings (P/E)' }],
];
const summary = { OperatingRevenue: 'Operating revenue', EBITDA: 'EBITDA', PbRatio: 'PBR' };
const compact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumSignificantDigits: 4 });
const exact = new Intl.NumberFormat('en-US', { maximumFractionDigits: 4 });
function amount(value, key, short = false) {
  if (!Number.isFinite(value)) return '—';
  if (key.endsWith('Ratio')) return value.toFixed(2) + '×';
  return (short ? compact : exact).format(value);
}

// The large historical dataset is fetched once on the first company view.
// Keep it out of the dashboard's startup bundle, including on static Pages.
let pending;
function loadStatements() {
  pending ??= fetch('./financials.json').then(response => {
    if (!response.ok) throw Error('Financial snapshot unavailable');
    return response.json();
  }).catch(error => { pending = null; throw error; });
  return pending;
}

export function StatementView({ symbol, record }) {
  const [period, setPeriod] = useState(0);
  const periods = [...record.annual, ...record.quarterly];
  const row = periods[period] || periods[0];
  const control = { color: C.text, background: C.panel, border: '1px solid ' + C.line,
    borderRadius: 6, font: 'inherit', padding: '6px', maxWidth: '100%' };
  return (
    <section className="financials" aria-label="Financial statements" style={{ marginTop: 14, background: C.panel2,
      border: '1px solid ' + C.line, padding: 12, borderRadius: 10, color: C.dim, fontSize: 13, lineHeight: 1.55 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <strong style={{ color: C.text }}>Financial statements</strong>
        <select aria-label="Reporting period" value={period} onChange={e => setPeriod(Number(e.target.value))} style={control}>
          {periods.map((p, i) => <option value={i} key={i}>{i < record.annual.length ? 'Annual' : 'Quarter'} · {p.date}</option>)}
        </select>
      </div>
      <div style={{ marginTop: 6 }}>Issuer totals · {record.issuer} ({symbol}) · {row.currency}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, margin: '10px 0' }}>
        {Object.entries(summary).map(([key, label]) => (
          <div key={key} style={{ flex: '1 0 auto' }}>
            <div style={{ fontSize: 12 }}>{label}</div>
            <b className="mono" style={{ fontSize: 16, color: C.text }} title={amount(row[key], key)}>
              {amount(row[key], key, true)}
            </b>
          </div>
        ))}
      </div>
      {row.derivedEBITDA && <div>EBITDA calculated as EBIT + {row.derivedEBITDA}.</div>}
      {record.market && <div>Quote PBR · {record.market.date} · {amount(record.market.pb, 'PbRatio')}</div>}
      <ProfileStress key={period} symbol={symbol} row={row} record={record} />
      <details>
        <summary style={{ color: C.copper, cursor: 'pointer', padding: '8px 0' }}>Statement lines in {row.currency} and ratios</summary>
        {sections.map(([label, entries]) => (
          <div key={label}>
            <b style={{ display: 'block', margin: '10px 0 4px', color: C.text }}>{label}</b>
            {Object.entries(entries).map(([key, name]) => (
              <div key={key} style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap',
                gap: 4, padding: '4px 0', borderBottom: '1px solid ' + C.line }}>
                <span>{name}</span><span className="mono" style={{ color: C.text }}>{amount(row[key], key)}</span>
              </div>
            ))}
          </div>
        ))}
        <a href="./financials.json" download="sscim-financials.json" style={{ color: C.copper, display: 'block', padding: '10px 0' }}>
          Download all issuers (JSON)
        </a>
      </details>
      <div style={{ fontSize: 12 }}>
        <a style={{ color: C.copper }} href={`https://finance.yahoo.com/quote/${encodeURIComponent(symbol)}/financials/`}
          target="_blank" rel="noreferrer">Yahoo Finance</a> · collected {record.asOf} · — unavailable.
        {' '}Group figures include other divisions. Periods follow the provider and stay fixed during history review.
      </div>
    </section>
  );
}

export default function FinancialStatements({ id, openCompany }) {
  const [data, setData] = useState(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    loadStatements().then(d => { if (active) setData(d); }, () => { if (active) setData(false); });
    return () => { active = false; };
  }, [retry]);
  if (openCompany && data) return <BillExposure data={data} openCompany={openCompany} />;
  const symbol = data?.byId?.[id];
  const record = data?.issuers?.[symbol];
  if (record) return <StatementView key={symbol} symbol={symbol} record={record} />;
  return (
    <div style={{ fontSize: 13, marginTop: 10, color: C.dim }}>
      Financial statements · {data === null ? 'Loading…' : data === false
        ? <button className="ui-button" onClick={() => { setData(null); setRetry(n => n + 1); }}>Retry loading</button>
        : symbol ? 'No data for ' + symbol : 'No verified listing linked to this profile.'}
    </div>
  );
}
