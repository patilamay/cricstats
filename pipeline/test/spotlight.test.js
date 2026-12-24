import test from 'node:test';
import assert from 'node:assert/strict';
import { byCountry, inForm, role } from '../spotlight.js';

const COMPS = [{ id: 'odi-m', name: "Men's ODIs", short: 'ODIs', group: "Men's internationals", format: 'ODI', gender: 'male' }, { id: 'odi-w', name: "Women's ODIs", short: 'ODIs', group: "Women's internationals", format: 'ODI', gender: 'female' }];
const player = (n, recent, over = {}) => ({ n, comps: { 'odi-m': { m: recent.length, t: ['India'], b: { r: 0 }, w: null, f: { ct: 0, st: 0 } } }, recent, ...over });
const game = (d, bat, bowl, vs = 'England', team = 'India') => ({ d, c: 'odi-m', mid: d, team, vs, bat, bowl });

test('in form: the last two weeks only, strong sides count for more', () => {
  const people = new Map([
    ['a', player('A', [game('2026-12-20', '80*'), game('2026-12-10', '30', '2/40')])],
    ['old', player('Old', [game('2026-12-01', '200')])],
    ['soft', player('Soft', [game('2026-12-20', '150', undefined, 'Peru', 'Chile')])],
  ]);
  const f = inForm(people, COMPS, '2026-12-21');
  assert.deepEqual(f.rows.map((r) => r.id), ['a', 'soft']);
  assert.deepEqual([f.rows[0].best, f.rows[0].m, f.rows[0].r, f.rows[0].wk], ['80*', 2, 110, 2]);
});

test('roles', () => {
  assert.equal(role({ m: 538, r: 17266, wk: 1, ct: 634, st: 195 }), 'keep');
  assert.equal(role({ m: 300, r: 5000, wk: 300, ct: 80, st: 0 }), 'all');
  assert.equal(role({ m: 200, r: 600, wk: 400, ct: 40, st: 0 }), 'bowl');
  assert.equal(role({ m: 500, r: 24000, wk: 5, ct: 400, st: 14 }), 'bat');
});

test('by country: guest sides are not a country, most matches first', () => {
  const at = byCountry(new Map([['a', player('A', [game('2020-01-01', '1')])], ['b', player('B', [game('2021-01-01', '1'), game('2021-01-03', '1')])], ['x', player('X', [game('2020-01-01', '1')], { comps: { 'odi-m': { m: 1, t: ['Asia XI'] } } })]]), COMPS);
  assert.deepEqual([...at.keys()], ['india']);
  assert.deepEqual(at.get('india').rows.map((r) => [r[1], r[4], r[5]]), [['B', 'm', '2021-01-03'], ['A', 'm', '2020-01-01']]);
});
