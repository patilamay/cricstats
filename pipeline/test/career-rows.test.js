import assert from 'node:assert/strict';
import { test } from 'node:test';
import { careerTables } from '../../src/careerRows.js';

const COMPS = [{ id: 'test-m', group: "Men's internationals" }, { id: 'odi-m', group: "Men's internationals" }, { id: 'ipl', group: 'Leagues' }];
const bat = (r) => ({ inn: 10, no: 1, r, hs: 90, hsNo: true, avg: 40, sr: 80, c100: 0, c50: 2, f4: 9, s6: 1 });
const old = { src: 'w', m: 100, r: 5000, avg: 50, c100: 9, c50: 20, hs: 200, balls: 600, wk: 10, bavg: 30, econ: 3, w5: 0, bbi: '3/20', ct: 40, st: 0 };
const P = { career: { 'test-m': old, 'odi-m': { ...old, src: 'c', m: 12 } }, comps: { 'test-m': { m: 30, b: bat(900) }, 'odi-m': { m: 12, b: bat(400) }, ipl: { m: 11, b: bat(300), f: { ct: 3, st: 0, ro: 1 } } } };
const cols = (t) => t.cols.map(([k]) => k);

test('each competition is in one table; full career totals, never the part we have ball by ball', () => {
  const [intl, leagues] = careerTables(P, COMPS, 'bat');
  assert.deepEqual([intl.title, intl.rows.map((r) => r.comp.id), leagues.rows.map((r) => r.comp.id)], ['International', ['test-m', 'odi-m'], ['ipl']]);
  assert.deepEqual([intl.rows[0].v.r, intl.rows[0].v.m, intl.rows[0].v.sr], [5000, 100, undefined]);
  assert.deepEqual([intl.rows[1].v.r, intl.rows[1].v.sr], [400, 80]);
});

test('innings and not outs go when nobody can fill them; strike rate, fours, sixes and catches always show', () => {
  const only = { career: { 'test-m': old }, comps: {} };
  assert.deepEqual(cols(careerTables(only, COMPS, 'bat')[0]), ['m', 'r', 'hs', 'avg', 'sr', 'c100', 'c50', 'f4', 's6', 'ct', 'st']);
  assert.ok(cols(careerTables(P, COMPS, 'bat')[0]).includes('f4'));
});

test('catches: whole career, and zero rather than unknown', () => {
  const rows = careerTables(P, COMPS, 'bat').flatMap((x) => x.rows.map((r) => [r.v.ct, r.v.st]));
  assert.deepEqual(rows, [[40, 0], [0, 0], [3, 0]]);
  assert.deepEqual(careerTables({ comps: { ipl: { m: 3, f: { ct: 2, st: 0 } } } }, COMPS, 'bat')[0].rows[0].v.r, null);
});

test('a player with nothing of a kind gets no table for it', () => {
  assert.deepEqual(careerTables({ comps: { ipl: { m: 3, b: bat(5) } } }, COMPS, 'bowl'), []);
  assert.equal(careerTables(P, COMPS, 'bowl')[0].rows[0].v.sr, 60);
});
