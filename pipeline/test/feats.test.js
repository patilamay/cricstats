import test from 'node:test';
import assert from 'node:assert/strict';
import { acrossFormats, feats } from '../feats.js';
import { claims, quirks } from '../../src/claims.js';

const TESTS = { id: 'test-m', name: "Men's Tests", short: 'Tests', group: 'International' };
const row = (id, x) => ({ id, n: id, t: ['India'], m: 50, r: 0, avg: null, c100: 0, c50: 0, hs: 0, balls: 0, wk: 0, bavg: null, econ: null, w5: 0, bbi: null, ct: 0, st: 0, ...x });
// Enough ordinary players that each half of a pair isn't rare by itself.
const crowd = [...Array(8)].flatMap((_, i) => [row(`bat${i}`, { r: 5000 + i * 100, c100: 9, c50: 20, hs: 180, avg: 40 }), row(`bowl${i}`, { r: 300, hs: 40, wk: 210 + i * 10, w5: 7, bavg: 28, balls: 12000, bbi: '6/40' })]);
const of = (map, id, k) => (map.get(id) || []).filter((x) => x.k === k);

test('the only player to do both, but not when one half is rare by itself', () => {
  const f = feats([...crowd, row('all', { r: 5200, c100: 8, c50: 20, hs: 170, wk: 220, w5: 6, bbi: '6/50', balls: 12000 })]);
  const p = of(f, 'all', 'pair').find((x) => x.a[0] === 'r' && x.b[0] === 'wk');
  assert.equal(p.n, 1);
  assert.ok(p.a[1] <= 5200 && p.b[1] <= 220);
  const alone = feats([...crowd, row('great', { r: 5200, c100: 8, wk: 700 })]);
  for (const x of of(alone, 'great', 'pair')) assert.ok(x.b[1] <= 250); // never "and 700 wickets": that alone is the record
});

test('most ever says by how many, and a shared record is not claimed', () => {
  assert.deepEqual(of(feats([row('a', { r: 900 }), row('b', { r: 700 })]), 'a', 'lead').filter((x) => x.f === 'r'), [{ k: 'lead', f: 'r', by: 200 }]);
  assert.equal(of(feats([row('a', { r: 900 }), row('b', { r: 900 })]), 'a', 'lead').filter((x) => x.f === 'r').length, 0);
});

test('without a hundred, one short, and just short of a landmark', () => {
  const f = feats([...crowd, row('w', { r: 3154, hs: 99 }), row('d', { r: 6996, c100: 29, hs: 334 }), row('j', { r: 10, wk: 98 })]);
  assert.deepEqual(of(f, 'w', 'none'), [{ k: 'none', f: 'r', n: 1, v: 3154, lack: 'c100' }]);
  assert.deepEqual(of(f, 'w', 'near'), [{ k: 'near', v: 99 }]);
  assert.deepEqual(of(f, 'd', 'short'), [{ k: 'short', f: 'r', by: 4, to: 7000 }]);
  assert.deepEqual(of(f, 'j', 'short'), [{ k: 'short', f: 'wk', by: 2, to: 100 }]);
});

test('places for a country leave out guest sides and players with two countries', () => {
  const kenya = [...Array(20)].map((_, i) => row(`k${i}`, { t: ['Kenya'], r: 400 + i }));
  const f = feats([...kenya, row('star', { t: ['Kenya', 'Africa XI'], r: 3000 }), row('moved', { t: ['Kenya', 'England'], r: 4000 })], { international: true });
  assert.deepEqual(of(f, 'star', 'team').find((x) => x.f === 'r'), { k: 'team', f: 'r', n: 1, v: 3000, team: 'Kenya' });
  assert.equal(of(f, 'moved', 'team').length, 0);
});

test('all formats together', () => {
  const f = acrossFormats([{ id: 'a', formats: [row('a', { c100: 1, st: 9 }), row('a', { c100: 2, st: 5 }), row('a', { c100: 1 })] }, { id: 'b', formats: [row('b', { c100: 9 }), null, null] }]);
  assert.deepEqual(of(f, 'a', 'three'), [{ k: 'three', f: 'c100', n: 1 }]);
  assert.equal(of(f, 'b', 'three').length, 0);
  assert.equal(of(f, 'a', 'intl').find((x) => x.f === 'st').v, 14);
});

test('claims: worded, varied, one gem, and a small total is no claim', () => {
  const v = { r: 3154, hs: 99, wk: 708, w5: 2, ct: 125, c100: 0 };
  const list = claims({ id: 'x', comp: TESTS, v, rank: { wk: 2, w5: 2 }, feats: [{ k: 'none', f: 'r', n: 1, v: 3154, lack: 'c100' }, { k: 'near', v: 99 }] });
  assert.deepEqual(list.map((c) => c.title), ['Most Test runs without a hundred', '2nd most Test wickets ever']);
  assert.equal(list[0].text, '3,154 runs, with a best of 99');
  assert.deepEqual(list.map((c) => c.gem), [true, false]);
  assert.equal(list[1].to, '/stats/test-m/bowling?sort=wk&player=x');
  assert.deepEqual(claims({ id: 'x', comp: TESTS, v: {} }), []);
});

test('quirks in a player’s own innings', () => {
  const inns = (n, runs, vs = 'Kenya', year = 2010) => [...Array(n)].map((_, i) => ({ d: `${year}-01-${String((i % 28) + 1).padStart(2, '0')}`, vs, mid: String(i), bat: [runs, 50, 0] }));
  const titles = quirks([...inns(30, 20), ...inns(3, 120, 'Kenya', 2011), ...inns(12, 90, 'Ireland', 2012)]).map((q) => q.title);
  assert.ok(titles.includes('Hundreds in 3 innings running'));
  assert.ok(titles.includes('45 innings without a duck'));
  assert.ok(titles.includes('Averages 90.00 against Ireland'));
  assert.deepEqual(quirks(inns(20, 12)), []);
});

test('where few reach fifty stumpings, a lower mark is used', () => {
  const keepers = [...Array(6)].map((_, i) => row(`k${i}`, { r: 900, st: 22 + i, ct: 90 }));
  const p = of(feats([...crowd, ...keepers, row('msd', { r: 4876, c100: 6, st: 38, ct: 256 })]), 'msd', 'pair').find((x) => x.a[0] === 'r' && x.b[0] === 'st');
  assert.deepEqual([p.b[1], p.n], [20, 1]);
});
