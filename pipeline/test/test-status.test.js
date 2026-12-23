import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOfficialTest, FIRST_TEST } from '../test-status.js';

const m = (date, a, b) => ({ date, teams: [a, b] });

test('matches between Test nations count, from their very first Test', () => {
  assert.ok(isOfficialTest(m('1877-03-15', 'Australia', 'England')));
  for (const [team, date] of Object.entries(FIRST_TEST)) assert.ok(isOfficialTest(m(date, team, 'England')), team);
  assert.ok(isOfficialTest(m('1952-12-12', 'Pakistan', 'India')));
});

test('other multi-day matches do not count', () => {
  assert.ok(!isOfficialTest(m('2013-09-22', 'United Arab Emirates', 'Namibia')));
  assert.ok(!isOfficialTest(m('2013-12-10', 'Ireland', 'Afghanistan'))); // before Test status
  assert.ok(!isOfficialTest(m('1982-11-12', 'Zimbabwe', 'Sri Lanka')));
  assert.ok(!isOfficialTest(m('1948-11-26', 'Pakistan', 'West Indies')));
});

test('the 2005 Super Test is the one official match against a World XI', () => {
  assert.ok(isOfficialTest(m('2005-10-14', 'Australia', 'ICC World XI')));
  assert.ok(!isOfficialTest(m('1971-11-26', 'Australia', 'ICC World XI')));
});
