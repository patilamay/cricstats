import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstChoice, playerTeams } from '../../src/playerTeams.js';

const comps = [{ id: 'test-m', short: 'Tests', group: 'International' }, { id: 't20i-m', short: 'T20Is', group: 'International' }, { id: 'ipl', short: 'IPL', group: 'Leagues' }, { id: 'bbl', short: 'BBL', group: 'Leagues' }];
const t = { 'test-m': ['South Africa'], 't20i-m': ['South Africa', 'ICC World XI'], ipl: ['Delhi Capitals', 'Chennai Super Kings'], bbl: ['Perth Scorchers'] };

test('a short list is shown in full', () => {
  const r = playerTeams({ country: 'India', comps: comps.slice(2), of: () => ['Mumbai Indians'] });
  assert.deepEqual(r.shown, ['India', 'Mumbai Indians']);
  assert.equal(r.more, 0);
});

test('a long list keeps the country and the two sides played for most', () => {
  const r = playerTeams({ country: 'South Africa', comps, of: (id) => t[id], games: { 'Chennai Super Kings': 100, 'Delhi Capitals': 9, 'Perth Scorchers': 12 } });
  assert.deepEqual(r.shown, ['South Africa', 'Chennai Super Kings', 'Perth Scorchers']);
  assert.equal(r.more, 2);
  assert.deepEqual(r.groups.map((g) => [g.name, ...g.teams]), [['International', 'South Africa', 'ICC World XI'], ['IPL', 'Chennai Super Kings', 'Delhi Capitals'], ['BBL', 'Perth Scorchers']]);
});

test('without a country, the three sides played for most', () => {
  const r = playerTeams({ comps: comps.slice(2), of: () => ['A', 'B', 'C', 'D', 'E'], games: { E: 5, D: 4, C: 3 } });
  assert.deepEqual(r.shown, ['E', 'D', 'C']);
});

test('charts open on the main format; a complete chart only wins when it is not a sideline', () => {
  const [tests, t20, ipl] = [{ id: 'test-m', group: "Men's internationals" }, { id: 't20i-m', group: "Men's internationals" }, { id: 'ipl', group: 'Leagues' }];
  const pick = (list, n, charts) => firstChoice(list, (c) => n[c.id], (c) => charts.includes(c.id))?.id;
  assert.equal(pick([tests, t20], { 'test-m': 300, 't20i-m': 19 }, ['t20i-m']), 'test-m');
  assert.equal(pick([tests, t20], { 'test-m': 100, 't20i-m': 60 }, ['t20i-m']), 't20i-m');
  assert.equal(pick([tests, ipl], { 'test-m': 10, ipl: 200 }, ['ipl']), 'test-m');
  assert.equal(pick([ipl], { ipl: 20 }, []), 'ipl');
  assert.equal(pick([], {}, []), undefined);
});
