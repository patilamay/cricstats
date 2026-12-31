import test from 'node:test';
import assert from 'node:assert/strict';
import { withCareerBests } from '../career-bests.js';
import { fromWiki } from '../careers.js';
import { parseInfobox } from '../infobox.js';

const man = (id, o) => ({ id, n: id, t: ['India'], m: 50, r: 0, wk: 0, ...o });

test('a career best from a missing match joins the records, once', () => {
  const records = { highestScores: [{ id: 'a', runs: 200, no: false }, { id: 'b', runs: 150, no: false }], bestFigures: [{ id: 'z', wkts: 7, runs: 12, match: '1' }, { id: 'y', wkts: 5, runs: 9 }] };
  const out = withCareerBests(records, [man('a', { hs: 200 }), man('anwar', { hs: 194 }), man('low', { hs: 20 }), man('vaas', { bbi: '8/19' }), man('z', { bbi: '7/12' })]);
  assert.deepEqual(out.highestScores.map((x) => x.id), ['a', 'anwar', 'b']);
  assert.deepEqual(out.bestFigures.map((x) => `${x.id} ${x.wkts}/${x.runs}`), ['vaas 8/19', 'z 7/12', 'y 5/9']);
});

test('catches typed into the wrong Wikipedia column are left out', () => {
  assert.equal(fromWiki({ m: 7, r: 1, ct: 250, st: 1 }).ct, null);
  assert.equal(fromWiki({ m: 4, r: 1, ct: 18, st: 0 }).ct, 18);
  assert.deepEqual([fromWiki({ m: 1, r: 1, ct: 5, st: 1 }).ct, fromWiki({ m: 2, r: 1, ct: 11, st: 0 }).ct], [5, null]); // Phil Emery's one Test
  const box = (test_, fc) => parseInfobox(`{{Infobox cricketer|name=A B|country=India|column1=[[Test cricket|Test]]|matches1=26|runs1=571|bat avg1=16.79|top score1=109|catches/stumpings1=${test_}|column2=[[First-class cricket|FC]]|matches2=110|runs2=3336|catches/stumpings2=${fc}}}`).formats['Test-m'].ct;
  assert.equal(box('68/–', '37/–'), null);
  assert.equal(box('6/–', '37/–'), 6);
  assert.equal(box('–', '37/–'), 0);
});
