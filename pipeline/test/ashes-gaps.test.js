import test from 'node:test';
import assert from 'node:assert/strict';
import { readGaps, dedupe } from '../history.js';

const gaps = readGaps();
const label = (m) => `${m.date} ${m.venue}`;

test('has the 32 missing Ashes Tests, once each', () => {
  assert.equal(gaps.length, 32);
  assert.equal(new Set(gaps.map((m) => m.cricinfo)).size, 32);
  assert.equal(dedupe(gaps).length, 32);
  for (const m of gaps) assert.deepEqual([...m.teams].sort(), ['Australia', 'England'], label(m));
});

test('innings totals agree with each result', () => {
  for (const m of gaps) {
    const sum = (t) => m.innings.filter((i) => i.team === t).reduce((a, i) => a + i.r, 0);
    const winner = m.teams.find((t) => m.result.startsWith(t));
    if (!winner) { assert.equal(m.result, 'Match drawn', label(m)); continue; }
    const lead = sum(winner) - sum(m.teams.find((t) => t !== winner));
    const last = m.innings.at(-1);
    const runs = /by (?:an innings and )?(\d+) runs/.exec(m.result);
    const wkts = /by (\d+) wickets/.exec(m.result);
    if (runs) assert.equal(lead, Number(runs[1]), label(m));
    else {
      // the winning hit can pass the target by at most five
      assert.ok(lead >= 1 && lead <= 6, `${label(m)}: lead ${lead}`);
      assert.equal(last.team, winner, label(m));
      assert.equal(10 - last.w, Number(wkts[1]), label(m));
    }
  }
});

test('top performers fit inside each innings', () => {
  for (const m of gaps) for (const i of m.innings) {
    assert.ok(i.bat.reduce((a, b) => a + b.runs, 0) <= i.r, label(m));
    assert.ok(i.bowl.reduce((a, b) => a + b.r, 0) <= i.r, label(m));
    assert.ok(i.bowl.reduce((a, b) => a + b.w, 0) <= i.w, label(m));
  }
});

test('a copy that returns to Wikipedia does not add the match twice', () => {
  const wiki = gaps.map((m) => ({ ...m, cricinfo: null, rev: undefined, innings: m.innings.map((i, k) => (k === 3 && i.r === 95 ? { ...i, r: 150 } : i)) }));
  const out = dedupe([...gaps, ...wiki]);
  assert.equal(out.length, 32);
  assert.ok(out.every((m) => m.cricinfo && m.rev));
});
