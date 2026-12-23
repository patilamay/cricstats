import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toDelete } from '../backups.js';

const day = (start, n) => new Date(Date.parse(start) + n * 864e5).toISOString().slice(0, 10);
const files = (dates) => dates.flatMap((d) => [`${d}-site.zip`, `${d}-raw.zip`]);
const keptDates = (names) => { const gone = new Set(toDelete(names)); return [...new Set(names.filter((n) => !gone.has(n)).map((n) => n.slice(0, 10)))].sort(); };

test('keeps the last 7 backups and the first of each of the last 12 months', () => {
  const all = Array.from({ length: 500 }, (_, i) => day('2026-01-01', i)); // to 2027-05-15
  const kept = keptDates(files(all));
  assert.deepEqual(kept.slice(-7), all.slice(-7));
  assert.deepEqual(kept.slice(0, -7), ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05'].map((m) => `${m}-01`));
});

test('running it every day gives the same result as running it once', () => {
  let store = [];
  for (let i = 0; i < 500; i++) { store = files([...new Set([...keptDates(store), day('2026-01-01', i)])]); const gone = new Set(toDelete(store)); store = store.filter((n) => !gone.has(n)); }
  assert.equal(keptDates(store).length, 19);
  assert.ok(keptDates(store).includes('2026-06-01'));
});

test('old backups are kept when nothing newer exists, and other files are never touched', () => {
  assert.deepEqual(toDelete(files(['2020-01-05', '2020-01-06'])), []);
  const names = [...files(Array.from({ length: 30 }, (_, i) => day('2026-03-01', i))), 'README.md', '2026-03-10-notes.txt'];
  assert.ok(!toDelete(names).some((n) => /README|notes/.test(n)));
});
