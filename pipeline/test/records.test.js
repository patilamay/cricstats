import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ranks, TOP } from '../ranks.js';
import { playerRecords } from '../../src/records.js';

const e = (d, vs, bat, bowl) => ({ d, vs, mid: d, bat, bowl });

test('ranks: level players share a place, zeros have none, only the top places', () => {
  const r = ranks([{ id: 'a', r: 10, wk: 0 }, { id: 'b', r: 30 }, { id: 'c', r: 10 }, { id: 'd', r: 5 }]);
  assert.deepEqual(['a', 'b', 'c', 'd'].map((x) => r.get(x).r), [2, 1, 2, 4]);
  assert.equal(r.get('a').wk, undefined);
  const many = ranks(Array.from({ length: 80 }, (_, i) => ({ id: `${i}`, b: { r: 100 - i } })));
  assert.equal(many.size, TOP);
  assert.equal(many.get('0').r, 1);
});

test('batting records', () => {
  const r = playerRecords([e('2020-01-01', 'Delhi Daredevils', [50, 40, 0]), e('2020-02-01', 'Delhi Capitals', [60, 40, 1]), e('2021-01-01', 'X', [60, 30, 0]), e('2021-02-01', 'X', [0, 1, 0]), e('2021-03-01', 'X', undefined, [2, 10, 24])], false);
  assert.deepEqual([r.top[0].v, r.top[0].no, r.top.length], [60, 1, 4]);
  assert.equal(r.year.name, '2020');
  assert.equal(r.streak.length, 3);
  assert.equal(r.bestAvg, null); // nobody met five times
  // one team under both its names
  assert.deepEqual([r.teams[0].name, r.teams[0].v, r.teams[0].avg, r.teams[0].rate], ['Delhi Capitals', 110, 110, 137.5]);
});

test('bowling records: fewer runs wins between equal wickets; no bowling, no records', () => {
  const r = playerRecords([e('2020-01-01', 'X', null, [5, 40, 60]), e('2020-01-05', 'X', null, [5, 20, 60]), e('2020-01-09', 'Y', null, [0, 9, 6])], true);
  assert.deepEqual([r.top[0].runs, r.teams[0].avg, r.teams[0].big, r.teams[1].avg, r.streak.length], [20, 6, 2, null, 2]);
  assert.equal(playerRecords([e('2020-01-01', 'X', [5, 5, 0])], true), null);
});
