import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COMPANY_TICKERS } from '../src/tickers.js';
import { statements } from '../src/financials.js';

function series(type, raw, currencyCode = 'JPY', asOfDate = '2025-12-31') {
  return { meta: { type: [type] }, [type]: [null, { asOfDate, currencyCode,
    periodType: type.startsWith('annual') ? '12M' : '3M', reportedValue: { raw } }] };
}
const base = [series('annualNetIncome', 0), series('annualEBIT', -10), series('annualPbRatio', 0.5, null)];
const annual = items => statements([...base, ...items], 'annual', '2026-01-01')[0];

test('EBITDA needs matching dates, currencies and frequencies', () => {
  assert.equal(annual([series('annualDepreciationAndAmortization', 3)]).EBITDA, -7);
  assert.equal(annual([series('annualReconciledDepreciation', 2)]).EBITDA, -8);
  assert.equal(annual([series('annualEBITDA', 0), series('annualReconciledDepreciation', 2)]).EBITDA, 0);
  assert.equal(annual([series('quarterlyReconciledDepreciation', 5),
    series('annualReconciledDepreciation', 2, 'JPY', '2024-12-31')]).EBITDA, undefined);
  assert.throws(() => annual([series('annualReconciledDepreciation', 2, 'USD')]), /Mixed currency/);
});
test('missing fields, ratios and zero earnings stay distinct', () => {
  const row = annual([series('annualOperatingRevenue', 23, 'JPY', '2026-03-31')]);
  assert.equal(row.NetIncome, 0);
  assert.equal(row.PbRatio, 0.5);
  assert.equal(row.OperatingRevenue, undefined);
});

test('the published snapshot covers the ticker register and keeps ratios and amounts distinct', () => {
  const read = relative => JSON.parse(fs.readFileSync(new URL(relative, import.meta.url)));
  const { byId, issuers } = read('../../app/public/financials.json');
  const suppliers = read('../src/supplier-tickers.json');
  const { companies } = read('../../app/src/data/publicSupplierTiers.json');
  for (const [id, symbol] of Object.entries({ ...COMPANY_TICKERS, ...suppliers })) {
    if (symbol == null) continue;
    assert.ok(COMPANY_TICKERS[id] || companies[id], id);
    assert.equal(byId[id], symbol);
    assert.ok(issuers[symbol]?.issuer, symbol);
  }
  for (const [id, company] of Object.entries(companies)) {
    if (company.vaultId) assert.equal(byId[id], byId[company.vaultId], id);
  }
  for (const [symbol, record] of Object.entries(issuers)) {
    for (const rows of [record.annual, record.quarterly]) {
      assert.ok(rows.length <= 4);
      rows.forEach((row, i) => {
        assert.ok(row.date <= record.asOf && (!i || row.date < rows[i - 1].date), symbol);
        assert.match(row.currency, /^[A-Z]{3}$/);
        if (row.derivedEBITDA) {
          assert.equal(row.EBITDA, row.EBIT + (row.DepreciationAndAmortization ?? row.ReconciledDepreciation), symbol);
        }
      });
    }
  }
});
