import test from 'node:test';
import assert from 'node:assert/strict';
import { fullNames, fullNamesInMatch } from '../names.js';
import { teamNow } from '../teams.js';
import { CompetitionAggregator } from '../aggregate.js';
import { isListPage } from '../wiki.js';
import { COMPETITIONS } from '../competitions.js';

const full = new Map([['a', 'Rohit Sharma'], ['b', 'Jasprit Bumrah'], ['c', 'Shahid Khan'], ['e', 'Mitch $& Marsh']]);

test('tables get full names, and keep the scorecard name where there is no other', () => {
  assert.deepEqual(fullNames([{ id: 'a', n: 'RG Sharma' }, { id: 'z', n: 'P Nobody' }], full).map((r) => r.n), ['Rohit Sharma', 'P Nobody']);
  assert.equal(fullNames(undefined, full), undefined);
});

test('scorecards get full names in dismissals, wickets and awards, without touching similar names', () => {
  const card = {
    id: '1', names: { 'RG Sharma': 'a', 'JJ Bumrah': 'b', Khan: 'c', 'A Khan': 'd', 'M Marsh': 'e' },
    pom: [{ id: 'b', name: 'JJ Bumrah' }],
    innings: [{
      batting: [
        { id: 'a', name: 'RG Sharma', how: 'c Khan b JJ Bumrah' },
        { id: 'd', name: 'A Khan', how: 'run out (RG Sharma/M Marsh)' },
        { id: 'c', name: 'Khan', how: 'c Khanna b Khan-Smith' },
      ],
      bowling: [{ id: 'b', name: 'JJ Bumrah' }], fow: [{ batter: 'RG Sharma' }, { batter: 'A Khan' }],
    }],
  };
  const m = fullNamesInMatch(card, full);
  assert.equal(m.names, undefined);
  assert.deepEqual(m.innings[0].batting.map((b) => [b.name, b.how]), [
    ['Rohit Sharma', 'c Shahid Khan b Jasprit Bumrah'], ['A Khan', 'run out (Rohit Sharma/Mitch $& Marsh)'], ['Shahid Khan', 'c Khanna b Khan-Smith'],
  ]);
  assert.deepEqual(m.innings[0].fow.map((f) => f.batter), ['Rohit Sharma', 'A Khan']);
  assert.equal(m.innings[0].bowling[0].name, 'Jasprit Bumrah');
  assert.equal(m.pom[0].name, 'Jasprit Bumrah');
});

test('a renamed franchise is one team, and wins under both names count', () => {
  const agg = new CompetitionAggregator({ id: 'x', format: 'T20', seasonBy: 'year' });
  const game = (id, date, teams, winner) => agg.add({ id, date, endDate: date, year: date.slice(0, 4), season: 'odd', teams, outcome: { winner }, players: [{ id: 'k', name: 'V Kohli', team: teams[0] }], innings: [] });
  game('1', '2020-10-01', ['Royal Challengers Bangalore', 'Kings XI Punjab'], 'Royal Challengers Bangalore');
  game('2', '2025-04-01', ['Royal Challengers Bengaluru', 'Punjab Kings'], 'Punjab Kings');
  const out = agg.finalize();
  assert.deepEqual(out.teams.map((t) => [t.team, t.m, t.w, t.l]), [['Royal Challengers Bengaluru', 2, 1, 1], ['Punjab Kings', 2, 1, 1]]);
  assert.deepEqual(out.rows[0].t, ['Royal Challengers Bengaluru']);
  assert.deepEqual(out.seasons.map((s) => s.key), ['2025', '2020']);
  assert.equal(teamNow('Deccan Chargers'), 'Deccan Chargers');
});

test('IPL, WPL and PSL seasons go by calendar year', () => {
  for (const id of ['ipl', 'wpl', 'psl']) assert.equal(COMPETITIONS.find((c) => c.id === id).seasonBy, 'year');
  for (const id of ['bbl', 'wbbl', 'sa20', 'ilt20']) assert.equal(COMPETITIONS.find((c) => c.id === id).seasonBy, 'season');
});

test("a list of a team's players is never taken for a player", () => {
  assert.ok(isListPage('List of Jersey women Twenty20 International cricketers'));
  assert.ok(!isListPage('Liston Smith'));
});
