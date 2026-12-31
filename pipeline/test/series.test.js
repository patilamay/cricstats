import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSeries, summarise } from '../series.js';
import { parseScore } from '../matchbox.js';
import { cleanResult, parseResult, tourDate } from '../history.js';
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

test('a tour filed under two names is one series with the true score', () => {
  const t = ['India', 'Australia'];
  const g = (id, date, event, winner, city, o) => m(id, 'test-m', date, t, { event, winner, city, ...o });
  const old = m('0', 'test-m', '2010-10-01', t, { event: 'Australia tour of India', city: 'Bangalore' });
  const out = buildSeries([old,
    g('1', '2017-02-23', 'Australia in India Test Series', 'Australia', 'Pune'), g('2', '2017-03-04', 'Border-Gavaskar Trophy', 'India', 'Bangalore'),
    g('3', '2017-03-16', 'Border-Gavaskar Trophy', null, 'Ranchi'), g('4', '2017-03-25', 'Border-Gavaskar Trophy', 'India', 'Dharamsala'),
    g('5', '2017-04-10', 'India tour of Australia', 'Australia', 'Perth')]);
  const s = out.find((x) => x.ids.includes('1'));
  assert.deepEqual(s.ids, ['1', '2', '3', '4']);
  assert.equal(s.r, 'India 2, Australia 1, 1 drawn or no result');
});

test('a joined tour is not named after one of its formats', () => {
  const g = (id, c, date, event) => m(id, c, date, ['South Africa', 'Pakistan'], { event, city: 'Durban' });
  assert.deepEqual(buildSeries([g('1', 'odi-m', '2013-11-20', 'Pakistan in South Africa ODI Series'), g('2', 'odi-m', '2013-11-24', 'Pakistan in South Africa ODI Series'), g('3', 't20i-m', '2013-11-28', 'Pakistan in South Africa T20I Series')]).map((s) => s.n), ['Pakistan in South Africa']);
});

test('no score when the match numbers show some are missing', () => {
  const t = ['Bangladesh', 'Zimbabwe'];
  const g = (id, c, mn, winner) => m(id, c, `2005-01-${10 + Number(id)}`, t, { event: 'Zimbabwe tour of Bangladesh', winner, mn });
  const one = (list) => buildSeries(list)[0];
  assert.equal(one([g('1', 'odi-m', 1, t[1]), g('2', 'odi-m', 2, t[1]), g('3', 'odi-m', 5, t[0])]).r, null);
  assert.equal(one([g('1', 'test-m', 1, t[0]), g('2', 'test-m', 2, null), g('3', 'odi-m', 5, t[1])]).r, 'Bangladesh: Tests 1–0');
});

test('two tri-series at the same time stay apart', () => {
  const g = (id, teams, event) => m(id, 't20i-m', '2025-07-15', teams, { event });
  assert.equal(buildSeries([g('1', ['Rwanda', 'Bahrain'], 'Rwanda Tri-Nation T20I Series'), g('2', ['Bahrain', 'Malawi'], 'Rwanda Tri-Nation T20I Series'), g('3', ['Zimbabwe', 'South Africa'], 'Zimbabwe T20I Tri-Series')]).length, 2);
});

test('typos in dates and results from old articles are put right', () => {
  assert.equal(tourDate('Pakistani cricket team in New Zealand in 1988–89', '1979-02-24'), '1989-02-24');
  assert.equal(tourDate('2022 Asia Cup Qualifier', '2020-02-24'), '2020-02-24');
  assert.equal(tourDate('English cricket team in India in 1992–93', '1993-01-29'), '1993-01-29');
  const c = (result, a = 287, b = 288) => cleanResult({ result, innings: [{ team: 'India', r: a }, { team: 'South Africa', r: b }] });
  assert.equal(c('1928 won by 8 wickets'), 'South Africa won by 8 wickets');
  assert.equal(c('1982 won by 4 runs', 140, 136), 'India won by 4 runs');
  assert.equal(c('PAK won by41 runs'), 'Pakistan won by 41 runs');
});
