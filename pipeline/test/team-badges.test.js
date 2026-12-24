import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CLUB_NAMES, clubColours } from '../../src/teamColours.js';
import { shortTeam } from '../../src/shortNames.js';

const lum = (hex) => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

test('every team badge can be read', () => {
  for (const name of CLUB_NAMES) {
    const [a, b] = clubColours(name).map(lum).sort((x, y) => y - x);
    assert.ok((a + 0.05) / (b + 0.05) >= 4.5, `${name}: contrast ${((a + 0.05) / (b + 0.05)).toFixed(2)}`);
    assert.ok(shortTeam(name).length >= 2 && shortTeam(name).length <= 4, `${name}: ${shortTeam(name)}`);
  }
});

test('teams in one league never share a short name', () => {
  const ipl = ['Chennai Super Kings', 'Delhi Capitals', 'Delhi Daredevils', 'Gujarat Lions', 'Gujarat Titans', 'Kings XI Punjab', 'Kochi Tuskers Kerala', 'Kolkata Knight Riders', 'Lucknow Super Giants', 'Mumbai Indians', 'Pune Warriors', 'Punjab Kings', 'Rajasthan Royals', 'Rising Pune Supergiant', 'Royal Challengers Bengaluru', 'Sunrisers Hyderabad', 'Deccan Chargers'];
  assert.equal(new Set(ipl.map((n) => shortTeam(n))).size, ipl.length);
  const bbl = ['Adelaide Strikers', 'Brisbane Heat', 'Hobart Hurricanes', 'Melbourne Renegades', 'Melbourne Stars', 'Perth Scorchers', 'Sydney Sixers', 'Sydney Thunder'];
  assert.equal(new Set(bbl.map((n) => shortTeam(n))).size, bbl.length);
});

test('country names shorten, women\'s sides too', () => {
  assert.equal(shortTeam('West Indies Women'), 'WI');
  assert.equal(shortTeam('Sri Lanka'), 'SL');
});
