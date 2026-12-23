import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { createBundleReader } from '../src/bundle-cache.js';

test('reuse unchanged JSON and invalidate on local and external changes', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'sscim-cache-'));
  const db = new Database(join(dir, 'vault.db'));
  db.pragma('journal_mode = WAL');
  const other = new Database(db.name);
  t.after(() => {
    other.close();
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  db.exec('CREATE TABLE events (id INTEGER)');
  let builds = 0;
  const read = createBundleReader(db, () => {
    builds++;
    return db.prepare('SELECT id FROM events ORDER BY id').pluck().all();
  });
  assert.deepEqual(JSON.parse(read()), []);
  assert.strictEqual(read(), read());
  assert.equal(builds, 1);
  db.exec('INSERT INTO events VALUES (1)');
  assert.deepEqual(JSON.parse(read()), [1]);
  other.exec('INSERT INTO events VALUES (2)');
  assert.deepEqual(JSON.parse(read()), [1, 2]);
  assert.equal(builds, 3);
  db.exec('BEGIN; INSERT INTO events VALUES (3)');
  assert.deepEqual(JSON.parse(read()), [1, 2, 3]);
  db.exec('ROLLBACK');
  assert.deepEqual(JSON.parse(read()), [1, 2]);
});
