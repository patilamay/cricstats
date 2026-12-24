import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseMatch } from '../parse.js';
import { PlayerForm } from '../player-form.js';
import { fixtureMatch } from './fixture.js';

const bat = (id, runs, out = true) => ({ id, name: id, runs, balls: runs + 5, fours: 1, sixes: 0, out, how: out ? 'b X' : 'not out' });
const bowl = (id, wkts, runs) => ({ id, name: id, wkts, runs, balls: 24, maidens: 0 });
const inn = (team, opp, runs, batting, bowling = [], more = {}) => ({ team, opp, runs, wkts: 5, batting, bowling, ...more });
const match = (id, date, innings, more = {}) => ({ id, date, innings, outcome: { winner: 'A' }, pom: [], players: [{ id: 'p', team: 'A' }], ...more });
const run = (matches, comp = 'ipl', sure = () => true) => { const f = new PlayerForm(); for (const m of matches) f.add(m, comp); return f.file('p', sure); };
const days = (n, f) => Array.from({ length: n }, (_, i) => match(`m${i}`, `2026-01-${String(i + 1).padStart(2, '0')}`, f(i)));

test('newest ten innings, oldest first; matches newest first; whatever order the files come in', () => {
  const all = days(12, (i) => [inn('A', 'B', 150, [bat('p', 20 + i, i !== 11)])]);
  const f = run([...all].reverse());
  assert.deepEqual(f.last.ipl.bat.map((e) => e.bat[0]), [22, 23, 24, 25, 26, 27, 28, 29, 30, 31]);
  assert.equal(f.last.ipl.m[0].bat, '31*');
  assert.equal(f.last.ipl.m.length, 10);
  assert.equal(f.log.ipl.length, 12);
  assert.equal(f.last.ipl.bowl, undefined);
});

test('no full log unless the whole career is known, and no file without enough to chart', () => {
  const all = days(12, () => [inn('A', 'B', 150, [bat('p', 20)])]);
  assert.deepEqual(run(all, 'ipl', () => false).log, {});
  assert.deepEqual([run(all).few, run(all.slice(0, 7)).few, run(all.slice(0, 7)).log], [[], ['ipl'], {}]);
  assert.deepEqual(run(all.slice(0, 7), 'ipl', () => false).few, []);
  assert.equal(run(all.slice(0, 4)), null);
  assert.equal(run(days(12, () => [inn('A', 'B', 150, [bat('p', 2)])])), null);
});

test('limited overs: batting first, chasing (with a revised target) and defending', () => {
  const chase = (more) => run(days(5, () => [inn('B', 'A', 200, [], [bowl('p', 2, 30)]), inn('A', 'B', 180, [bat('p', 90, false)], [], more)])).last.ipl;
  assert.equal(chase({}).bat[0].x.tgt, 201);
  assert.equal(chase({ target: { runs: 175, overs: 15 } }).bat[0].x.tgt, 175);
  assert.equal(chase({}).bat[0].x.how, undefined);
  assert.deepEqual([chase({}).bowl[0].x.first, chase({}).bowl[0].x.tgt, chase({}).bowl[0].x.r], [true, undefined, 'W']);
});

test('a super over is not an innings', () => {
  const f = run(days(5, () => [inn('A', 'B', 150, [bat('p', 40)]), inn('B', 'A', 150, []), inn('A', 'B', 12, [bat('p', 12)], [], { superOver: true })]));
  assert.equal(f.last.ipl.bat.length, 5);
});

test('Tests: which innings, and the target only in the fourth', () => {
  const f = run(days(5, () => [inn('B', 'A', 300, []), inn('A', 'B', 250, [bat('p', 60)]), inn('B', 'A', 200, []), inn('A', 'B', 251, [bat('p', 80, false)])]), 'test-m');
  const [a, b] = f.last['test-m'].bat;
  assert.deepEqual([a.x.n, a.x.tgt, b.x.n, b.x.tgt], [1, undefined, 2, 251]);
  assert.equal(f.last['test-m'].m[0].bat, '60 & 80*');
});

test('follow-on: the side batting again third is in its second innings', () => {
  const f = run(days(5, () => [inn('B', 'A', 500, []), inn('A', 'B', 150, [bat('p', 60)]), inn('A', 'B', 300, [bat('p', 80)]), inn('B', 'A', 0, [])]), 'test-m');
  assert.deepEqual(f.last['test-m'].bat.slice(0, 2).map((e) => [e.x.n, e.x.tgt]), [[1, undefined], [2, undefined]]);
});

test('works on a parsed Cricsheet match, and counts matches under today\'s team name', () => {
  const f = new PlayerForm();
  const m = parseMatch(fixtureMatch, 'x1');
  f.add(m, 'ipl');
  assert.deepEqual(f.games.get(m.players[0].id), { 'Team A': 1 });
  f.add(match('y', '2026-01-01', [], { players: [{ id: 'q', team: 'Delhi Daredevils' }] }), 'ipl');
  assert.deepEqual(f.games.get('q'), { 'Delhi Capitals': 1 });
});
