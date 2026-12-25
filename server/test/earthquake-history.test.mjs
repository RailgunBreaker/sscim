import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { evidence } from '../../app/src/data/earthquakeEvidence.js';
import { fromRecord } from '../../app/src/engine/earthquake.js';

const read = name => JSON.parse(fs.readFileSync(new URL('../../app/public/' + name + '.json', import.meta.url)));
const index = read('earthquake-index');
const maps = read('shakemaps');

test('worldwide records are unique, sorted, and agree with the lightweight index', () => {
  const { rows, end } = read('earthquakes');
  assert.equal(index.end, end);
  assert.equal(index.count, rows.length);
  assert.equal(new Set(rows.map(r => r[0])).size, rows.length);
  assert.deepEqual(index.reports, rows.filter(r => evidence[r[0]]));
  for (const [i, [id, time, lat, lng, depth, mag]] of rows.entries()) {
    assert.ok(id && time <= (i ? rows[i-1][1] : end) && Number.isFinite(Date.parse(time)), id);
    assert.ok(Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && mag >= 5, id);
    assert.ok(depth === null || Number.isFinite(depth), id);
  }
});

test('every report has an event, operator source, usable map and correctly linked site', () => {
  assert.equal(index.reports.length, Object.keys(evidence).length);
  for (const row of index.reports) {
    const id = row[0];
    const event = fromRecord(row, maps[id]);
    assert.equal(event.method, 'grid');
    assert.ok(maps[id].lines.length);
    assert.ok(evidence[id].sources.length);
    for (const o of evidence[id].observations || []) {
      assert.ok(maps[id].samples[o.site].mmi >= 4);
      assert.ok(o.pct >= 0 && o.pct <= 100 && evidence[id].sources[o.source]);
    }
  }
});
