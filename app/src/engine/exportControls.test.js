import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { disclosures, BILL_EVENT } from '../data/exportControls.js';
import { stressStatement, matchDisclosure } from './exportControls.js';
import { getEventAssumption } from './event-assumptions.js';
import snapshot from '../data/vault-snapshot.json';

const data = JSON.parse(readFileSync(new URL('../../public/financials.json', import.meta.url), 'utf8'));
const row = { OperatingRevenue: 1000, GrossProfit: 400, EBITDA: 150, currency: 'USD' };

describe('export control scenarios', () => {
  it('keeps passage in the feed without turning financial assumptions into a supply disruption', () => {
    const event = snapshot.events.find(e => e.id === BILL_EVENT);
    expect(event).toMatchObject({ type: 'Export Control', provenance: 'ai', sev: 1 });
    expect(getEventAssumption(event.id).operational).toBe(false);
  });

  it('ties every split to one issuer, annual period, exact currency and revenue', () => {
    expect(new Set(disclosures.map(d => d.symbol)).size).toBe(10);
    for (const item of disclosures) {
      expect(data.byId[item.id]).toBe(item.symbol);
      expect(snapshot.companies.some(c => c.id === item.id)).toBe(true);
      const record = data.issuers[item.symbol];
      const annual = matchDisclosure(record, item);
      expect(annual, item.symbol).toBeDefined();
      for (const change of [{ date: '2021-12-31' }, { currency: 'XXX' }, { revenue: 0 }]) {
        expect(matchDisclosure(record, { ...item, ...change })).toBeUndefined();
      }
      const base = item.base ?? item.share * annual.OperatingRevenue;
      expect(stressStatement(annual, base, 1, 0).ebitdaAfter).toBeLessThan(annual.EBITDA);
    }
  });

  it('uses only the affected and unreplaced part of the base, at the issuer margin', () => {
    expect(stressStatement(row, 200, 50, 25)).toMatchObject({
      lostSales: 75, revenueAfter: 925, margin: 0.4, ebitdaDelta: -30, ebitdaAfter: 120, ebitdaChangePct: -20,
    });
    expect(stressStatement(row, 1000, 100, 0).ebitdaAfter).toBe(-250);
    expect(stressStatement(row, 1000, 100, 100).lostSales).toBe(0);
    expect(stressStatement(row, 1000, 0, 0).ebitdaAfter).toBe(150);
  });

  it('preserves missing values, undefined relative changes and bounds', () => {
    expect(stressStatement({ ...row, GrossProfit: null }, 50, 10, 0).ebitdaAfter).toBeNull();
    expect(stressStatement({ ...row, EBITDA: null }, 50, 10, 0).ebitdaAfter).toBeNull();
    expect(stressStatement({ ...row, EBITDA: -1 }, 50, 10, 0).ebitdaChangePct).toBeNull();
    for (const args of [[1001, 0, 0], [50, -1, 10], [50, 101, 0], [50, 100, NaN]]) {
      expect(stressStatement(row, ...args)).toBeNull();
    }
  });
});
