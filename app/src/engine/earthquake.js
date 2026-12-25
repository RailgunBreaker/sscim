// Allen, Wald & Worden (2012), hypocentral-distance equation, active crust.
// https://doi.org/10.1007/s10950-012-9278-7 • see docs/EARTHQUAKE_SCREENING.md
import { evidence } from '../data/earthquakeEvidence.js';

export const BANDS = [
  { min: 7, label: 'VII+', color: '#ff7972', scenario: 10, action: 'Contact operators for holds, wafer losses and restart estimates. Check alternate supply.' },
  { min: 6, label: 'VI', color: '#ffa75b', scenario: 20, action: 'Verify tool stops, requalification, water and power status.' },
  { min: 5, label: 'V', color: '#f2d36c', scenario: 50, action: 'Check utility interruptions and shipment delays.' },
  { min: 4, label: 'IV', color: '#76ccef', scenario: 100, action: 'Monitor operator reports and regional transport.' },
];

export function shaking({ mw, depth }, distanceKm) {
  const r = Math.hypot(distanceKm, depth);
  const saturation = 2.042 * Math.exp(mw - 5) - 0.209;
  const mmi = 2.085 + 1.428 * mw - 1.402 * Math.log(Math.hypot(r, saturation))
    + 0.078 * Math.log(Math.max(1, r / 50));
  const sigma = 0.82 + 0.37 / (1 + (r / 22.9) ** 2);
  return { mmi, sigma };
}

export function earthquakeBands(event) {
  const { mw, depth, lat, lng } = event;
  if (![mw, depth, lat, lng].every(Number.isFinite) || mw < 5 || mw > 7.9 || depth < 0 || depth > 40 ||
      Math.abs(lat) > 85 || Math.abs(lng) > 180) throw new RangeError('Outside the earthquake screen');
  const limit = Math.sqrt(300 ** 2 - depth ** 2);
  return BANDS.filter(b => shaking(event, 0).mmi >= b.min).map(b => {
    // Invert the monotonically decreasing median. Stop at the study limit.
    let lo = 0, hi = limit;
    const capped = shaking(event, limit).mmi >= b.min;
    if (capped) lo = limit;
    while (hi - lo > 1e-7) {
      const mid = (hi + lo) / 2;
      if (shaking(event, mid).mmi >= b.min) lo = mid;
      else hi = mid;
    }
    return { ...b, radiusKm: lo, capped };
  });
}

// Median days to restart and full recovery for plants that stopped.
// Shimizu et al. (2026), https://www.oyo.co.jp/co-creation-lab/column/015.html
export const recoveryDays = {
  fab: { lower: [33, 73], upper: [56, 123] },
  assembly: { lower: [18, 40], upper: [31, 68] },
};

export function capacityAt(earthquake, facility, band) {
  const { day = 7, record, overrides = {}, stress = !record } = earthquake;
  const report = evidence[record?.id]?.observations?.find(o => o.site === facility.id && o.day === day);
  const choice = overrides[facility.id];
  if (report && choice == null) return { pct: report.pct, basis: report.approximate ? 'Operator · approximate' : 'Operator' };
  if (Number.isFinite(choice) && choice >= 0 && choice <= 100) return { pct: choice, basis: 'Site assumption' };
  const milestones = recoveryDays[facility.kind]?.[choice];
  if (Array.isArray(milestones)) {
    const [restart, full] = milestones;
    // Interpolation between published milestones is a scenario assumption.
    const pct = Math.max(0, Math.min(100, 100 * (day - restart) / (full - restart)));
    return { pct, basis: 'Illustrative ramp', restart, full };
  }
  if (stress && band && choice !== 'unknown') {
    return { pct: band.scenario, basis: 'Band assumption' };
  }
  return { pct: null, basis: 'Unassessed' };
}

export function fromRecord(row, map) {
  const [id, time, lat, lng, depth, mag, type, place] = row;
  const mw = /^mw/i.test(type) ? mag : null;
  const eligible = mw != null && mw >= 5 && mw <= 7.9 && Number.isFinite(depth) && depth >= 0 && depth <= 40 && Math.abs(lat) <= 85;
  const observations = evidence[id]?.observations;
  return {
    lat, lng, depth, mw, record: { id, time, mag, type, place },
    method: map ? 'grid' : eligible ? 'radial' : 'distance', map,
    day: observations?.some(o => o.day === 7) ? 7 : observations?.[0]?.day ?? 7,
  };
}

export function quakeLabel(quake) {
  const { record } = quake;
  if (!record) return 'Mw ' + quake.mw;
  if (record.mag == null) return 'Magnitude unknown';
  return 'M ' + record.mag + ' ' + record.type;
}
