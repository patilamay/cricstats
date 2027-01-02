import test from 'node:test';
import assert from 'node:assert/strict';
import { seriesScore } from '../../src/seriesScore.js';

const TODAY = '2026-12-31';
const text = (s, matches) => seriesScore({ c: ['odi-m'], g: "Men's internationals", to: '2026-12-30', ...s }, matches, TODAY).map((p) => [p.label, p.text].filter(Boolean).join(' '));
const m = (c, date) => ({ c, date });

test('a tour under way: finished formats have a winner, the current one a leader', () => {
  assert.deepEqual(text({ r: 'Test: drawn, ODIs: India 3–0, T20Is: South Africa 2–1' }, [m('t20i-w', '2026-12-30'), m('odi-w', '2026-12-21'), m('test-w', '2026-12-10')]),
    ['Test Drawn', 'ODIs India won 3–0', 'T20Is South Africa lead 2–1']);
  assert.deepEqual(text({ r: 'India: ODIs 2–1, T20Is 3–0' }, [m('t20i-m', '2026-12-27'), m('odi-m', '2026-12-18')]), ['ODIs India won 2–1', 'T20Is India lead 3–0']);
});
test('one format', () => {
  const t = { c: ['test-m'], to: '2026-12-26' };
  assert.deepEqual(text({ ...t, r: 'New Zealand 1, Australia 0, 2 drawn or no result' }, [m('test-m', '2026-12-26')]), ['New Zealand lead 1–0, 2 drawn']);
  assert.deepEqual(text({ ...t, r: 'England 1, South Africa 1' }, [m('test-m', '2026-12-26')]), ['Level 1–1']);
  assert.deepEqual(text({ ...t, to: '2026-12-01', r: 'England 1, South Africa 1' }), ['Drawn 1–1']);
  assert.deepEqual(text({ to: '2026-12-01', r: 'India 2, Sri Lanka 1' }), ['India won 2–1']);
  assert.deepEqual(text({ to: '2026-12-01', r: 'India 12, Sri Lanka 10' }), ['India won 12–10']);
});
test('long finished', () => {
  assert.deepEqual(text({ to: '2022-04-05', r: 'Tests: Australia 1–0, ODIs: Pakistan 2–1, T20I: Australia 1–0' }), ['Tests Australia won 1–0', 'ODIs Pakistan won 2–1', 'T20I Australia won']);
  assert.deepEqual(text({ to: '2023-01-05', r: 'Tests: 1–1, ODIs: India 2–1' }), ['Tests Drawn 1–1', 'ODIs India won 2–1']);
});
test('no claim without the dates', () => {
  assert.deepEqual(text({ r: 'India: ODIs 2–1, T20Is 3–0' }), ['ODIs India 2–1', 'T20Is India 3–0']);
});
test('finals, single matches and leagues', () => {
  assert.deepEqual(text({ r: 'Thailand won the final' }), ['Thailand won the final']);
  assert.deepEqual(text({ r: 'New Zealand won by an innings and 79 runs' }), ['New Zealand won by an innings and 79 runs']);
  assert.deepEqual(text({ r: null }), []);
  assert.deepEqual(text({ r: null, g: 'Leagues', c: ['bbl'], to: '2026-12-21' }), ['Still being played']);
  assert.deepEqual(text({ r: null, g: 'Leagues', c: ['bbl'], to: '2025-01-21' }), []);
});
