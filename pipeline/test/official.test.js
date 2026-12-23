import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOfficial } from '../official.js';
import { sortFormats } from '../history-merge.js';

const check = (comp, date, a, b) => isOfficial(comp, { date, teams: [a, b] });

test('Tests: only between Test nations, plus the 2005 Super Test', () => {
  assert.ok(check('test-m', '1877-03-15', 'Australia', 'England'));
  assert.ok(check('test-m', '1952-12-12', 'Pakistan', 'India'));
  assert.ok(check('test-m', '2005-10-14', 'Australia', 'ICC World XI'));
  assert.ok(!check('test-m', '1971-11-26', 'Australia', 'ICC World XI'));
  assert.ok(!check('test-m', '2013-09-22', 'United Arab Emirates', 'Namibia'));
  assert.ok(!check('test-m', '2013-12-10', 'Ireland', 'Afghanistan')); // before Test status
  assert.ok(!check('test-m', '1982-11-12', 'Zimbabwe', 'Sri Lanka'));
});

test('ODIs: both teams need ODI status that day', () => {
  assert.ok(check('odi-m', '1975-06-07', 'East Africa', 'New Zealand')); // World Cup
  assert.ok(check('odi-m', '1983-06-09', 'Zimbabwe', 'Australia'));
  assert.ok(check('odi-m', '2012-07-05', 'Kenya', 'Ireland'));
  assert.ok(!check('odi-m', '2015-07-05', 'Kenya', 'Ireland')); // Kenya lost status in 2014
  assert.ok(!check('odi-m', '2022-12-05', 'Jersey', 'Kenya')); // Challenge League
  assert.ok(check('odi-w', '1993-07-20', 'Denmark', 'England'));
  assert.ok(check('odi-w', '1973-06-30', 'Jamaica', 'Young England')); // first World Cup
  assert.ok(check('odi-w', '2003-07-21', 'Japan', 'Pakistan')); // IWCC Trophy
  assert.ok(!check('odi-w', '2008-02-18', 'Japan', 'Pakistan'));
  assert.ok(!check('odi-w', '2017-02-07', 'Thailand', 'India'));
});

test('T20Is: every member counts from 2019 (men) and July 2018 (women)', () => {
  assert.ok(check('t20i-m', '2019-03-29', 'Malta', 'Spain'));
  assert.ok(!check('t20i-m', '2018-08-29', 'Malta', 'Spain'));
  assert.ok(check('t20i-m', '2008-08-02', 'Ireland', 'Netherlands'));
  assert.ok(check('t20i-w', '2018-06-03', 'Thailand', 'Malaysia'));
  assert.ok(!check('t20i-w', '2015-11-28', 'China', 'Netherlands'));
});

test('T20 tournaments named "Asia Cup" move to the T20I lists', () => {
  const m = (article, date, r) => ({ comp: 'odi-m', article, date, teams: ['India', 'Pakistan'], innings: [{ team: 'India', r, w: 5, bat: [], bowl: [] }, { team: 'Pakistan', r: r - 1, w: 5, bat: [], bowl: [] }] });
  const { byComp, moved } = sortFormats(new Map([['odi-m', [m('2018 Asia Cup', '2018-09-19', 250), m('2025 Asia Cup', '2025-09-14', 130), m('2016 Twenty20 East Asia Cup', '2016-11-04', 120)]]]));
  assert.deepEqual(byComp.get('odi-m').map((x) => x.article), ['2018 Asia Cup']);
  assert.deepEqual(byComp.get('t20i-m').map((x) => [x.date, x.comp]), [['2016-11-04', 't20i-m'], ['2025-09-14', 't20i-m']]);
  assert.equal(moved['odi-m'], 2);
});
