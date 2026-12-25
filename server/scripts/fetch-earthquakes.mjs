// Refresh the historical layer independently of the scored event pipeline.
import fs from 'node:fs';
import { evidence } from '../../app/src/data/earthquakeEvidence.js';
import { setTimeout as sleep } from 'node:timers/promises';

const endpoint = 'https://earthquake.usgs.gov/fdsnws/event/1/';
const end = new Date().toISOString();
const events = new Map();
const query = { eventtype: 'earthquake', minmagnitude: '5' };

async function request(route, params) {
  const url = endpoint + route + '?' + new URLSearchParams({ ...query, ...params });
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
      if (!response.ok) throw Error('HTTP ' + response.status + ' for ' + url);
      return await response.text();
    } catch (e) {
      if (attempt === 3) throw e;
      await sleep(3000 * attempt);
    }
  }
}

async function collect(starttime, endtime) {
  const params = { starttime, endtime };
  const count = Number(await request('count', params));
  if (!Number.isInteger(count)) throw Error('Invalid USGS count');
  if (count > 10000) {
    const mid = new Date((Date.parse(starttime) + Date.parse(endtime)) / 2).toISOString();
    await collect(starttime, mid);
    await collect(mid, endtime);
    return;
  }
  if (!count) return;
  // The CSV feed keeps transfer size down. Only 'place' can contain commas.
  const csv = await request('query', { ...params, format: 'csv' });
  const [header, ...lines] = csv.trim().split(/\r?\n/);
  if (!header.startsWith('time,latitude,longitude,depth,mag,magType,') || lines.length !== count)
    throw Error('Incomplete or changed USGS feed for ' + starttime + ' to ' + endtime);
  for (const line of lines) {
    const cols = line.split(',');
    const [time, lat, lng, depth, mag, type] = cols;
    const id = cols[11];
    const place = cols.slice(13, -8).join(',').replace(/^"|"$/g, '').replaceAll('""', '"');
    if (!id || !lat || !lng || !mag || cols.at(-8) !== 'earthquake' ||
        ![Date.parse(time), +lat, +lng, +mag, +depth].every(Number.isFinite)) throw Error('Invalid row ' + id);
    events.set(id, [id, time, +lat, +lng, depth ? +depth : null, +mag, type, place]);
  }
  console.log(starttime, count, 'events');
}

// Inclusive endpoints are deduplicated by USGS ID.
const start = '0001-01-01';
const dates = [start, '1900-01-01', '1950-01-01', '1965-01-01'];
for (let y = 1970; y <= Number(end.slice(0, 4)); y += 5) dates.push(y + '-01-01');
dates.push(end);
for (let i = dates.length - 1; i > 0; --i) await collect(dates[i - 1], dates[i]);
const rows = [...events.values()].sort((a, b) => b[1].localeCompare(a[1]) || a[0].localeCompare(b[0]));
const total = Number(await request('count', { starttime: start, endtime: end }));
if (!total || total !== rows.length) throw Error('USGS count changed. Retry refresh. ' + total + ' vs ' + rows.length);
const file = new URL('../../app/public/earthquakes.json', import.meta.url);
const tmp = new URL(file.href + '.tmp');
const meta = { end, minMagnitude: 5, source: endpoint, columns: ['id','time','lat','lng','depth','mag','type','place'] };
fs.writeFileSync(tmp, JSON.stringify({ ...meta, rows: [] }).slice(0, -2) + '\n' +
  rows.map(row => JSON.stringify(row)).join(',\n') + '\n]}\n');
const reports = rows.filter(row => evidence[row[0]]);
if (reports.length !== Object.keys(evidence).length) throw Error('Missing event for operator report');
fs.renameSync(tmp, file);
fs.writeFileSync(new URL('earthquake-index.json', file), JSON.stringify({ end, count: rows.length, reports }, null, 2) + '\n');
console.log(rows.length, 'unique events');
