import test from 'node:test';
import assert from 'node:assert/strict';
import { compareRows } from '../../src/compareRows.js';
import { listLink, listTitle, places } from '../../src/lists.js';
import { ranks } from '../ranks.js';

const of = (a, b) => (i, part) => [a, b][i][part];
const row = (groups, title, key) => groups.find((g) => g.title === title).rows.find((r) => r.key === key);

test('the better side leads, and bars are in proportion', () => {
  const g = compareRows(of(
    { bat: { m: 445, r: 13430, avg: 32.36, ct: 123, st: 0 }, bowl: { wk: 323, bbi: '6/29', avg: 36.75, econ: 4.79, w5: 4 } },
    { bat: { m: 448, r: 12650, avg: 33.38, ct: 218, st: 0 }, bowl: { wk: 8, bbi: '2/56', avg: 70.38, econ: 5.7, w5: 0 } },
  ));
  assert.equal(row(g, 'Batting', 'm').lead, 0); // more matches isn't better
  assert.equal(row(g, 'Batting', 'r').lead, 1);
  assert.equal(row(g, 'Batting', 'r').bars[0], 1);
  assert.ok(Math.abs(row(g, 'Batting', 'r').bars[1] - 12650 / 13430) < 1e-9);
  assert.equal(row(g, 'Batting', 'avg').lead, -1);
  assert.equal(row(g, 'Bowling', 'bbi').lead, 1);
  assert.equal(row(g, 'Bowling', 'econ').lead, 0); // eight wickets is too few to compare
  assert.equal(row(g, 'Fielding', 'st'), undefined); // neither keeps wicket
});

test('fewer runs is better for a bowler, and for level best figures', () => {
  const g = compareRows(of({ bowl: { wk: 50, bbi: '5/20', avg: 21 } }, { bowl: { wk: 60, bbi: '5/31', avg: 25 } }));
  assert.equal(row(g, 'Bowling', 'avg').lead, 1);
  assert.equal(row(g, 'Bowling', 'bbi').lead, 1);
});

test('no bowling group when neither took a wicket, and a missing figure beats nobody', () => {
  const g = compareRows(of({ bat: { r: 10, sr: 80 }, bowl: { wk: 0 } }, { bat: { r: 10 }, bowl: null }));
  assert.deepEqual(g.map((x) => x.title), ['Batting']);
  assert.deepEqual([row(g, 'Batting', 'r').lead, row(g, 'Batting', 'sr').lead], [0, 0]);
  assert.deepEqual(row(g, 'Batting', 'sr').bars, [1, 0]);
});

test('a list numbers players the way their records do: level players share a place', () => {
  const rows = [{ id: 'a', c100: 9 }, { id: 'b', c100: 7 }, { id: 'c', c100: 7 }, { id: 'd', c100: 3 }];
  assert.deepEqual(places(rows, (r) => r.c100), [1, 2, 2, 4]);
  assert.deepEqual(rows.map((r) => ranks(rows).get(r.id).c100), [1, 2, 2, 4]);
  assert.deepEqual(places([{}, {}], () => null), [1, 2]);
});

test('list addresses and titles', () => {
  const odi = { id: 'odi-m', short: 'ODIs', group: 'International' };
  assert.equal(listLink(odi, 'c100', 'abc'), '/stats/odi-m/batting?sort=c100&player=abc');
  assert.equal(listTitle(odi, 'w5'), 'Most ODI five-wicket hauls');
});
