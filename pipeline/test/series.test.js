import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSeries, summarise } from '../series.js';
import { parseScore } from '../matchbox.js';
import { parseResult } from '../history.js';
import { isOfficial } from '../official.js';

const m = (id, c, date, teams, o = {}) => ({ id, c, date, teams, event: null, winner: teams[0], result: `${teams[0]} won`, ...o });
const byName = (list) => Object.fromEntries(list.map((s) => [s.id, s]));

test('Wikipedia-only matches join their World Cup and tour', () => {
  const cup = { event: 'ICC Cricket World Cup' };
  const out = byName(buildSeries([
    m('1', 'odi-m', '2023-10-05', ['England', 'New Zealand'], cup), m('2', 'odi-m', '2023-10-08', ['India', 'Australia'], cup),
    m('h3', 'odi-m', '2023-10-07', ['Bangladesh', 'Afghanistan'], { art: '2023 Cricket World Cup' }),
    m('h4', 'odi-m', '2023-10-15', ['Afghanistan', 'England'], { art: '2023 Cricket World Cup' }),
    m('h5', 'odi-m', '2023-10-15', ['England', 'India'], { art: '2023 Cricket World Cup Qualifier' }),
    m('6', 'odi-w', '2026-12-13', ['India', 'South Africa'], { event: 'India Women tour of South Africa' }), m('7', 'odi-w', '2026-12-16', ['India', 'South Africa'], { event: 'India Women tour of South Africa' }),
    m('h8', 'odi-w', '2026-12-22', ['India', 'South Africa'], { art: 'Indian women in South Africa' }), m('h9', 'odi-m', '2026-12-22', ['India', 'South Africa'], { art: 'x' }),
  ]));
  assert.deepEqual(out['icc-cricket-world-cup-2023'].ids, ['1', '2', 'h4']); // Afghanistan v Bangladesh: neither side is known from the other matches
  const tour = out['india-women-tour-of-south-africa-2026'];
  assert.deepEqual(tour.ids, ['6', '7', 'h8']);
  assert.equal(tour.r, 'India 3, South Africa 0');
});

test('a league stopped for months is one season, and back-to-back seasons are two', () => {
  const ipl = (id, date, sn) => m(id, 'ipl', date, ['A', 'B'], { event: 'Indian Premier League', sn });
  const out = buildSeries([ipl('1', '2020-11-10', '2020'), ipl('2', '2021-04-09', '2021'), ipl('3', '2021-05-02', '2021'), ipl('4', '2021-09-19', '2021'), ipl('5', '2021-10-15', '2021')]);
  assert.deepEqual(out.map((s) => [s.id, s.m]), [['indian-premier-league-2021', 4], ['indian-premier-league-2020', 1]]);
});

test('a tour with several formats has a score for each', () => {
  const t = ['South Africa', 'Bangladesh'];
  const g = (c, winner) => ({ c, teams: t, winner, date: '2026-01-01' });
  assert.equal(summarise([g('test-m', t[0]), g('test-m', t[0]), g('odi-m', t[0])]).text, 'South Africa: Tests 2–0, ODI 1–0');
  assert.equal(summarise([g('test-m', t[0]), g('odi-m', t[1]), g('odi-m', t[0]), g('t20i-m', null)]).text, 'Test: South Africa 1–0, ODIs: 1–1, T20I: no result');
});

test('Australian scores put wickets first, with or without a declaration', () => {
  const s = (v) => { const x = parseScore(v); return [x.r, x.w, x.dec]; };
  assert.deepEqual(s('8[[Declaration and forfeiture#Declaration|d]]/232 (110 overs)'), [232, 8, true]);
  assert.deepEqual(s('425/8d'), [425, 8, true]);
  assert.deepEqual(s('4/78 (29 overs)'), [78, 4, false]);
  assert.deepEqual(s('245 (60 overs)'), [245, 10, false]);
});

test('winners are found however the result names them', () => {
  const w = (text, ...teams) => parseResult(text, teams).winner;
  assert.equal(w('Australia Women won by 117 runs', 'Australia', 'England'), 'Australia');
  assert.equal(w('United States won by 3 wickets', 'Nepal', 'United States of America'), 'United States of America');
  assert.equal(w('Match tied (India won the Super Over)', 'India', 'Sri Lanka'), 'India');
  assert.equal(w('Match drawn', 'India', 'Sri Lanka'), null);
  assert.equal(w('Match tied', 'India', 'Sri Lanka'), null);
});

test('second elevens are not internationals', () => {
  const x = { date: '2026-02-15', teams: ['Pakistan', 'India'] };
  assert.equal(isOfficial('odi-w', { ...x, result: 'India A won by 8 wickets' }), false);
  assert.equal(isOfficial('odi-w', { ...x, result: 'India won by 8 wickets', article: '2017 ICC Champions Trophy warm-up matches' }), false);
  assert.equal(isOfficial('odi-w', { ...x, result: 'India won by 8 wickets' }), true);
});

test('one cup under two names is one series; its ground-only matches join too', () => {
  const g = (id, date, teams, o) => m(id, 't20i-m', date, teams, o);
  const out = buildSeries([
    g('1', '2024-06-01', ['USA', 'Canada'], { event: 'World T20' }), g('2', '2024-06-20', ['India', 'Australia'], { event: 'World T20' }),
    g('3', '2024-06-04', ['India', 'Canada'], { event: "ICC Men's T20 World Cup" }), g('4', '2024-06-05', ['Oman', 'Qatar'], { event: 'T20 World Cup Qualifier' }),
    g('h5', '2024-06-10', ['Afghanistan', 'India'], { art: 'Arnos Vale Stadium' }), g('h6', '2024-06-10', ['Italy', 'Oman'], { art: 'Rome Ground' }),
  ]);
  assert.deepEqual(out.map((s) => [s.n, s.ids.join()]), [['World T20', '1,3,h5,2'], ['T20 World Cup Qualifier', '4']]);
});
