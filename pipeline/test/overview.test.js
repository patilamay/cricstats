import test from 'node:test';
import assert from 'node:assert/strict';
import { board, overview, withCareerBests } from '../overview.js';
import { STEPS, bar } from '../../src/qualify.js';
import { fromWiki } from '../careers.js';
import { parseInfobox } from '../infobox.js';
import { initialName } from '../../src/shortNames.js';

const man = (id, o) => ({ id, n: id, t: ['India'], m: 50, r: 0, wk: 0, ...o });

test('an average only counts over enough runs', () => {
  const regulars = Array.from({ length: 30 }, (_, i) => man(`p${i}`, { r: 2500, avg: 40 + i / 10 }));
  const b = board('avg', [...regulars, man('one-off', { m: 2, r: 288, avg: 144 }), ...Array.from({ length: 1000 }, (_, i) => man(`x${i}`, { r: 10, avg: 5 }))]);
  assert.equal(b.min, 2000);
  assert.equal(b.rows[0].id, 'p29');
});

test('a league needs fewer players over the bar, and a new one uses the lowest', () => {
  const few = [...Array(15).fill(60), ...Array(185).fill(2)];
  assert.equal(bar(few, STEPS.bowl), 50);
  assert.equal(bar([...few, ...Array(900).fill(2)], STEPS.bowl), 10);
});

test('level players share a place', () => {
  assert.deepEqual(board('ct', [man('a', { ct: 9 }), man('b', { ct: 7 }), man('c', { ct: 7 })]).rows.map((r) => r.at), [1, 2, 2]);
});

test('a career best from a missing match joins the records, once', () => {
  const records = { highestScores: [{ id: 'a', runs: 200, no: false }, { id: 'b', runs: 150, no: false }], bestFigures: [{ id: 'z', wkts: 7, runs: 12, match: '1' }, { id: 'y', wkts: 5, runs: 9 }] };
  const out = withCareerBests(records, [man('a', { hs: 200 }), man('anwar', { hs: 194 }), man('low', { hs: 20 }), man('vaas', { bbi: '8/19' }), man('z', { bbi: '7/12' })]);
  assert.deepEqual(out.highestScores.map((x) => x.id), ['a', 'anwar', 'b']);
  assert.deepEqual(out.bestFigures.map((x) => `${x.id} ${x.wkts}/${x.runs}`), ['vaas 8/19', 'z 7/12', 'y 5/9']);
});

test('no team facts where matches are missing', () => {
  const teams = [{ team: 'India', m: 10, w: 6, l: 4, pct: 60 }];
  const records = { highestTotals: [{ runs: 400, wkts: 5, team: 'India', opp: 'Nepal', match: '1' }], lowestTotals: [{ runs: 40, team: 'Nepal', opp: 'India', match: '1' }] };
  const args = { rows: [man('a', { r: 10 })], teams, records, people: new Map() };
  assert.equal(overview({ histMatches: 5, alltime: true }, args).teams.length, 0);
  assert.deepEqual(overview({}, args).teams.map((f) => f.v), ['400/5', '40', 6, '60%']);
});

test('catches typed into the wrong Wikipedia column are left out', () => {
  assert.equal(fromWiki({ m: 7, r: 1, ct: 250, st: 1 }).ct, null);
  assert.equal(fromWiki({ m: 4, r: 1, ct: 18, st: 0 }).ct, 18);
  const box = (test_, fc) => parseInfobox(`{{Infobox cricketer|name=A B|country=India|column1=[[Test cricket|Test]]|matches1=26|runs1=571|bat avg1=16.79|top score1=109|catches/stumpings1=${test_}|column2=[[First-class cricket|FC]]|matches2=110|runs2=3336|catches/stumpings2=${fc}}}`).formats['Test-m'].ct;
  assert.equal(box('68/–', '37/–'), null);
  assert.equal(box('6/–', '37/–'), 6);
  assert.equal(box('–', '37/–'), 0);
});

test('names shorten to an initial, except initials and single names', () => {
  assert.deepEqual(['Sachin Tendulkar', 'MS Dhoni', 'AB de Villiers', 'Inzamam-ul-Haq', 'Quinton de Kock'].map(initialName), ['S Tendulkar', 'MS Dhoni', 'AB de Villiers', 'Inzamam-ul-Haq', 'Q de Kock']);
});
