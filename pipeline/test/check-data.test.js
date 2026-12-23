import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareData } from '../check-data.js';

const player = (i, extra = {}) => ({ id: `p${i}`, n: `Player ${i}`, m: 100, r: 5000 - i, avg: 40, c100: 10, c50: 20, hs: 150, wk: 50, bavg: 30, ct: 40, ...extra });
const data = ({ players = 200, change = () => ({}), comps, totals } = {}) => ({
  meta: {
    totals: { matches: 1000, players: 5000, scorecards: 1000, ...totals },
    competitions: comps || [{ id: 'test-m', name: "Men's Tests", matches: 900, histMatches: 1700 }, { id: 'ipl', name: 'Indian Premier League', matches: 100 }],
  },
  careers: { 'test-m': Array.from({ length: players }, (_, i) => player(i, change(i))) },
});

test('normal growth and small corrections pass', () => {
  assert.deepEqual(compareData(data(), data()), []);
  const grown = data({ totals: { matches: 1010, players: 4998 }, change: (i) => (i < 5 ? { avg: 39, r: 5100, ct: 20 } : {}) });
  assert.deepEqual(compareData(data(), grown), []);
});

test('a missing competition, lost matches or lost totals are reported', () => {
  const [tests, ipl] = data().meta.competitions;
  assert.deepEqual(compareData(data(), data({ comps: [tests] })), ['Indian Premier League is missing']);
  assert.deepEqual(compareData(data(), data({ comps: [tests, { ...ipl, matches: 90 }] })), ['Indian Premier League: 100 matches before, 90 now']);
  assert.deepEqual(compareData(data(), data({ comps: [{ ...tests, histMatches: 0 }, ipl] })), ["Men's Tests: 1700 older matches before, 0 now"]);
  assert.deepEqual(compareData(data(), data({ totals: { players: 4000 } })), ['players: 5000 before, 4000 now']);
});

test('career figures going blank, to zero or wild are reported', () => {
  const [avg, tons] = compareData(data(), data({ change: () => ({ avg: null, c100: 0 }) }));
  assert.match(avg, /batting average missing or wrong for 200 of 200 leading players, e\.g\. Player 0 \(40 before, blank now\)/);
  assert.match(tons, /hundreds missing or wrong/);
  assert.match(compareData(data(), data({ change: () => ({ avg: 15567 }) }))[0], /batting average/);
});

test('missing career tables and vanished players are reported', () => {
  assert.deepEqual(compareData(data(), { ...data(), careers: {} }), ["Men's Tests: career totals are missing"]);
  assert.match(compareData(data(), data({ players: 100 }))[0], /100 of 200 leading players are gone/);
});

test('older matches ruled unofficial may leave, but only that many and only once', () => {
  const [tests, ipl] = data().meta.competitions;
  const next = (histMatches, unofficial) => data({ comps: [{ ...tests, histMatches, unofficial }, ipl] });
  assert.deepEqual(compareData(data(), next(1575, 125)), []);
  assert.equal(compareData(data(), next(1500, 125)).length, 1);
  assert.equal(compareData(next(1700, 125), next(1575, 125)).length, 1);
});
