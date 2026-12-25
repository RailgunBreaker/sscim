import { describe, expect, it } from 'vitest';
import { capacityAt, fromRecord, earthquakeBands, shaking } from './earthquake.js';
import { buildFacilityLayer, hazardFootprint, footprintToHazardScenario } from './facilities.js';

const EVENT = { lat: 0, lng: 0, mw: 6.9, depth: 21.9 };

describe('earthquake screening', () => {
  it('inverts the hypocentral equation, including its 50 km transition and 300 km limit', () => {
    const bands = earthquakeBands(EVENT);
    expect(bands.map(x => x.min)).toEqual([7, 6, 5, 4]);
    expect(bands[0].radiusKm).toBeCloseTo(22.05, 2);
    expect(bands[2].radiusKm).toBeCloseTo(147.63, 2);
    for (const b of bands.slice(0, 3)) expect(shaking(EVENT, b.radiusKm).mmi).toBeCloseTo(b.min, 5);
    expect(bands.at(-1).capped).toBe(true);
    expect(Math.hypot(bands.at(-1).radiusKm, EVENT.depth)).toBeCloseTo(300);
    expect(earthquakeBands({ ...EVENT, depth: 10 })[0].radiusKm).toBeGreaterThan(bands[0].radiusKm);
    expect(earthquakeBands({ ...EVENT, mw: 7.3 })[1].radiusKm).toBeGreaterThan(bands[1].radiusKm);
  });

  it('keeps each site in a single band and scales the operational scenario only once', () => {
    const layer = buildFacilityLayer([0, 0.4, 1, 2, 4].map((lat, i) => ({
      id: String(i), country: 'jp', company: 'c', lat, lng: 0, stages: ['fab'],
      status: 'operating', scale: 1,
    })));
    const center = { lat: 0, lng: 0 };
    const fp = hazardFootprint({ ...center, earthquake: EVENT }, layer);
    expect(fp.hits.map(h => h.band.min)).toEqual([7, 6, 5, 4]);
    expect(fp.hits.map(h => h.capacity.pct)).toEqual([10, 20, 50, 100]);
    expect(fp.stages[0].exposure).toBeCloseTo(2.2 / 5);
    expect(footprintToHazardScenario(fp).event.model.exposure.fab).toBeCloseTo(2.2 / 5);
    expect(hazardFootprint({ ...center, radiusKm: fp.radiusKm }, layer).stages[0].exposure).toBe(4 / 5);
    const weak = hazardFootprint({ ...center, earthquake: { mw: 5, depth: 40 } }, layer);
    expect(weak.hits.map(h => h.band.min)).toEqual([4]);
    const empty = hazardFootprint({ lat: 15, lng: 0, earthquake: { mw: 5, depth: 40 } }, layer);
    expect(footprintToHazardScenario(empty)).toBeNull();
  });

  it('rejects unsupported inputs', () => {
    for (const change of [{ mw: 8 }, { depth: -1 }, { depth: NaN }, { lng: 181 }, { lat: 90 }]) {
      expect(() => earthquakeBands({ ...EVENT, ...change })).toThrow(RangeError);
    }
  });
});

describe('operating capacity', () => {
  const site = { id: 'renesas_naka', lat: 36.458, lng: 140.531, kind: 'fab', stages: ['fab'], scale: 1, status: 'operating' };
  const other = { ...site, id: 'renesas_takasaki', lat: 36.32, lng: 139 };
  const layer = buildFacilityLayer([site, other]);
  const row = ['us6000h519', '2022-03-16T14:36:30Z', 37.7132, 141.5793, 41, 7.3, 'mww', 'Japan'];
  const event = fromRecord(row, { samples: {
    renesas_naka: { ...site, mmi: 5.1 }, renesas_takasaki: { ...other, mmi: 4.1 },
  } });
  function screen(changes) {
    return hazardFootprint({ lat: event.lat, lng: event.lng, earthquake: { ...event, ...changes } }, layer);
  }
  it('matches reports on exact day and site with no additional band discount', () => {
    const fp = screen({ day: 7 });
    expect(fp.hits.map(h => h.capacity.pct)).toEqual([50, 100]);
    expect(fp.stages[0].exposure).toBe(0.25);
    expect(fp.stages[0].sites).toEqual([site.id]);
    expect(screen({ day: 0 }).stages[0].exposure).toBe(1);
    expect(screen({ day: 4 }).hits.map(h => h.capacity.pct)).toEqual([null, null]);
    expect(screen({ day: 10 }).stages).toEqual([]);
    expect(screen({ day: 7, overrides: { renesas_naka: 10 } }).stages[0].exposure).toBe(0.45);
    expect(screen({ day: 4, stress: true }).stages[0].exposure).toBe(0.25);
  });
  it('limits interpolation to a selected process and local JMA scenario', () => {
    const available = (day, kind, value) => capacityAt({ day, overrides: { [site.id]: value } }, { ...site, kind }).pct;
    expect(available(32, 'fab', 'lower')).toBe(0);
    expect(available(53, 'fab', 'lower')).toBe(50);
    expect(available(73, 'fab', 'lower')).toBe(100);
    expect(available(68, 'assembly', 'upper')).toBe(100);
    expect(available(68, 'materials', 'upper')).toBeNull();
    expect(available(365, 'fab', 'upper')).toBe(100);
  });
  it('never substitutes a different magnitude type, clips depth, or invents observations', () => {
    expect(fromRecord(row).method).toBe('distance');
    const local = [...row];
    local[0] = 'other';
    local[4] = 5;
    local[6] = 'mb';
    expect(fromRecord(local).method).toBe('distance');
    local[6] = 'mww';
    expect(fromRecord(local).method).toBe('radial');
    expect(capacityAt(fromRecord(local), site, { scenario: 20 }).pct).toBeNull();
    local[4] = null;
    expect(fromRecord(local).method).toBe('distance');
  });
});
