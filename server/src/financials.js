export const fields = [
  'OperatingRevenue', 'CostOfRevenue', 'GrossProfit', 'ResearchAndDevelopment',
  'OperatingExpense', 'OperatingIncome', 'EBIT', 'DepreciationAndAmortization', 'ReconciledDepreciation', 'EBITDA',
  'PretaxIncome', 'TaxProvision', 'NetIncome', 'CashAndCashEquivalents', 'Inventory',
  'CurrentAssets', 'TotalAssets', 'CurrentLiabilities', 'TotalLiabilitiesNetMinorityInterest',
  'TotalDebt', 'StockholdersEquity', 'OperatingCashFlow', 'CapitalExpenditure',
  'InvestingCashFlow', 'FinancingCashFlow', 'FreeCashFlow', 'PbRatio', 'PeRatio',
];

// Match on frequency, provider period end and currency. Ratios are unitless.
// Never infer a missing amount from another quarter or a trailing figure.
export function statements(series, frequency, asOf) {
  const periods = new Map();
  for (const item of series) {
    const type = item.meta.type[0];
    if (!type.startsWith(frequency)) continue;
    const key = type.slice(frequency.length);
    for (const point of item[type] || []) {
      const date = point?.asOfDate;
      const value = point?.reportedValue?.raw;
      if (!date || date > asOf || !Number.isFinite(value)) continue;
      if (point.periodType !== (frequency === 'annual' ? '12M' : '3M')) continue;
      const row = periods.get(date) || { date };
      if (!key.endsWith('Ratio')) {
        if (!point.currencyCode) continue;
        if (row.currency && row.currency !== point.currencyCode) throw Error('Mixed currency ' + date);
        row.currency = point.currencyCode;
      }
      row[key] = value;
      periods.set(date, row);
    }
  }
  return [...periods.values()].filter(row => row.currency && row.NetIncome != null)
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).map(row => {
      const da = row.DepreciationAndAmortization ?? row.ReconciledDepreciation;
      if (row.EBITDA == null && row.EBIT != null && da != null) {
        row.EBITDA = row.EBIT + da;
        row.derivedEBITDA = row.DepreciationAndAmortization != null ? 'D&A' : 'reconciled depreciation';
      }
      return Object.fromEntries(Object.entries(row).sort(([a], [b]) => a.localeCompare(b)));
    });
}
