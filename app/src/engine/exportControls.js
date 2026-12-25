// Financial sensitivity only. No incident intensity or physical capacity
// can be inferred from sales, and no cross-currency values are summed.
export function matchDisclosure(record, disclosure) {
  return record?.annual?.find(row =>
    row.date === disclosure.date && row.currency === disclosure.currency &&
    row.OperatingRevenue === disclosure.revenue);
}

export function stressStatement(row, base, affectedPct, replacedPct) {
  const revenue = row?.OperatingRevenue;
  if (!(Number.isFinite(revenue) && revenue > 0 && row.currency) ||
      !Number.isFinite(base) || base < 0 || base > revenue ||
      ![affectedPct, replacedPct].every(n => Number.isFinite(n) && n >= 0 && n <= 100)) return null;

  const lostSales = base * (affectedPct / 100) * (1 - replacedPct / 100);
  const margin = Number.isFinite(row.GrossProfit) ? row.GrossProfit / revenue : null;
  const ebitdaDelta = lostSales === 0 ? 0 : margin === null ? null : -lostSales * margin;
  const ebitda = Number.isFinite(row.EBITDA) ? row.EBITDA : null;
  return {
    base, lostSales, margin, revenueAfter: revenue - lostSales, ebitdaDelta,
    ebitdaAfter: ebitda === null || ebitdaDelta === null ? null : ebitda + ebitdaDelta,
    ebitdaChangePct: ebitda > 0 && ebitdaDelta !== null ? 100 * ebitdaDelta / ebitda : null,
  };
}
