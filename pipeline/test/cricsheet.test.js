import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { COMPETITIONS } from '../competitions.js';
import { competitionOf, plan, prepare } from '../cricsheet.js';

const COMPS = COMPETITIONS.filter((c) => ['test-m', 'ipl'].includes(c.id));
const match = (match_type, team_type, gender, name) => ({ info: { match_type, team_type, gender, event: { name } } });

function makeZip(dest, files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cricstats-zip-'));
  for (const [f, v] of Object.entries(files)) fs.writeFileSync(path.join(dir, f), JSON.stringify(v));
  fs.rmSync(dest, { force: true });
  execFileSync('zip', ['-q', path.resolve(dest), ...Object.keys(files)], { cwd: dir });
  fs.rmSync(dir, { recursive: true });
}
const contents = (zip, f) => JSON.parse(execFileSync('unzip', ['-p', zip, f]));
const list = (zip) => execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).trim().split('\n').sort();

// A cache with a saved copy, and a stand-in for Cricsheet that serves `files` or refuses.
function setup(t, state, files = {}) {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cricstats-cs-'));
  t.after(() => fs.rmSync(cacheDir, { recursive: true, force: true }));
  if (state) {
    makeZip(path.join(cacheDir, 'tests_male_json.zip'), { '1.json': { v: 'old' } });
    makeZip(path.join(cacheDir, 'ipl_male_json.zip'), { '2.json': { v: 'old' } });
    fs.writeFileSync(path.join(cacheDir, 'people.csv'), 'old');
    fs.writeFileSync(path.join(cacheDir, 'cricsheet.json'), JSON.stringify(state));
  }
  const asked = [];
  const get = async (url, dest) => {
    const name = url.split('/').pop();
    asked.push(name);
    const f = files[name];
    if (f === 'blocked') throw new Error('not a valid zip');
    if (!f) return false;
    if (typeof f === 'string') fs.writeFileSync(dest, f); else makeZip(dest, f);
    return true;
  };
  return { asked, at: (f) => path.join(cacheDir, f), run: (mode, today) => prepare({ mode, cacheDir, comps: COMPS, today, get }) };
}

test('asks for as little as the age of the saved copy allows', () => {
  const s = (checked, full) => ({ checked, full });
  assert.deepEqual(plan('saved', {}, '2027-01-10'), { mode: 'saved' });
  assert.equal(plan('recent', s('2027-01-09', '2027-01-05'), '2027-01-10').zip, 'recently_added_7_json.zip');
  assert.equal(plan('recent', s('2027-01-09', '2027-01-03'), '2027-01-10').mode, 'full'); // weekly
  assert.equal(plan('recent', s('2027-01-04', '2027-01-04'), '2027-01-10').zip, 'recently_added_30_json.zip');
  assert.equal(plan('recent', {}, '2027-01-10').mode, 'full');
  assert.equal(plan('recent', s('2027-01-09', '2027-01-09'), '2027-01-10', false).mode, 'full');
});

test('sorts matches from a mixed file into the right competition', () => {
  const id = (...a) => competitionOf(match(...a))?.id ?? null;
  assert.equal(id('Test', 'international', 'male', 'The Ashes'), 'test-m');
  assert.equal(id('T20', 'international', 'female', 'x'), 't20i-w');
  assert.equal(id('T20', 'club', 'male', 'Indian Premier League'), 'ipl');
  assert.equal(id('T20', 'club', 'male', "The Hundred Men's Competition"), 'hnd-m');
  assert.equal(id('T20', 'club', 'male', 'Vitality Blast'), null);
  assert.equal(id('MDM', 'club', 'male', 'County Championship'), null);
  assert.equal(id('ODM', 'international', 'male', 'x'), null);
  for (const c of COMPETITIONS) assert.equal(!!c.event, c.group === 'Leagues', c.id);
});

test('recent matches are added to the saved files, replacing older versions', async (t) => {
  const s = setup(t, { checked: '2027-01-09', full: '2027-01-08' }, {
    'recently_added_7_json.zip': { '1.json': { v: 'new', ...match('Test', 'international', 'male') }, '3.json': match('Test', 'international', 'male'), '4.json': match('T20', 'club', 'male', 'Vitality Blast') },
    'people.csv': 'new',
  });
  const r = await s.run('recent', '2027-01-10');
  assert.deepEqual(r, { checked: '2027-01-10', full: '2027-01-08', mode: 'recent' });
  assert.deepEqual(s.asked, ['recently_added_7_json.zip', 'people.csv']);
  assert.deepEqual(list(s.at('tests_male_json.zip')), ['1.json', '3.json']);
  assert.equal(contents(s.at('tests_male_json.zip'), '1.json').v, 'new');
  assert.deepEqual(list(s.at('ipl_male_json.zip')), ['2.json']);
  assert.equal(fs.existsSync(s.at('recently_added_7_json.zip')), false); // or it would be saved as a source file
});

test('a saved run asks Cricsheet for nothing, except a new competition', async (t) => {
  const s = setup(t, { checked: '2026-11-01', full: '2026-11-01' }, { 'ipl_male_json.zip': { '9.json': {} } });
  assert.equal((await s.run('saved', '2027-01-10')).checked, '2026-11-01');
  assert.deepEqual(s.asked, []);
  fs.rmSync(s.at('ipl_male_json.zip'));
  await s.run('saved', '2027-01-10');
  assert.deepEqual(s.asked, ['ipl_male_json.zip']);
  assert.deepEqual(list(s.at('ipl_male_json.zip')), ['9.json']);
});

test('when Cricsheet refuses, the saved copy is left whole and used', async (t) => {
  const s = setup(t, { checked: '2027-01-09', full: '2027-01-01' }, { 'tests_male_json.zip': { '8.json': {} }, 'ipl_male_json.zip': 'blocked' });
  const r = await s.run('recent', '2027-01-10');
  assert.deepEqual(r, { checked: '2027-01-09', full: '2027-01-01', mode: 'saved' });
  assert.deepEqual(list(s.at('tests_male_json.zip')), ['1.json']); // not half replaced
  assert.equal(fs.existsSync(s.at('tests_male_json.zip.part')), false);
});

test('without a saved copy, a refusal stops the build', async (t) => {
  const s = setup(t, null, { 'tests_male_json.zip': 'blocked' });
  await assert.rejects(s.run('saved', '2027-01-10'), /not a valid zip/);
});

test('if the recent file is gone, everything is downloaded', async (t) => {
  const s = setup(t, { checked: '2027-01-09', full: '2027-01-08' }, { 'tests_male_json.zip': { '5.json': {} }, 'ipl_male_json.zip': { '6.json': {} }, 'people.csv': 'new' });
  assert.deepEqual(await s.run('recent', '2027-01-10'), { checked: '2027-01-10', full: '2027-01-10', mode: 'full' });
  assert.deepEqual(list(s.at('tests_male_json.zip')), ['5.json']);
});
