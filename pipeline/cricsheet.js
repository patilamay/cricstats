// Gets the Cricsheet files ready in the cache folder: one zip per competition, plus people.csv.
//
// Most runs start from the saved copy in the "backups" release (see deploy.yml) and ask Cricsheet for
// as little as possible:
//   saved   nothing, unless a competition has no file yet (used when only our own rules changed)
//   recent  only the matches added lately, merged into the saved files (every night)
//   full    every file (weekly, because a match Cricsheet corrects or withdraws isn't in the recent file)
//
// If Cricsheet can't be reached, the saved copy is used and the run carries on. cricsheet.json records
// when Cricsheet last answered; deploy.yml raises an alarm when that is too long ago.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { COMPETITIONS, CRICSHEET_BASE } from './competitions.js';
import { checkZip, download } from './download.js';

const FULL_EVERY = 7; // days
// Recent files Cricsheet offers, with how old the saved copy may be to use each (a day or two of overlap).
const RECENT = [{ days: 5, zip: 'recently_added_7_json.zip' }, { days: 28, zip: 'recently_added_30_json.zip' }];
const PEOPLE = 'https://cricsheet.org/register/people.csv';
const MATCH_TYPE = { Test: 'Test', ODI: 'ODI', T20: 'T20' };

export const daysSince = (from, to) => (from ? Math.round((Date.parse(to) - Date.parse(from)) / 864e5) : Infinity);

// What to fetch, given what was asked for and the age of the saved copy.
export function plan(mode, state, today, complete = true) {
  if (mode === 'saved') return { mode };
  if (mode === 'full' || !complete || daysSince(state.full, today) >= FULL_EVERY) return { mode: 'full' };
  const file = RECENT.find((r) => daysSince(state.checked, today) <= r.days);
  return file ? { mode: 'recent', zip: file.zip } : { mode: 'full' };
}

// The competition a match from a mixed file belongs to, or null if the site doesn't cover it.
export function competitionOf({ info = {} }, comps = COMPETITIONS) {
  const club = info.team_type === 'club';
  const c = comps.find((x) => x.gender === info.gender && (club
    ? x.event && x.event === info.event?.name
    : !x.event && info.team_type === 'international' && MATCH_TYPE[info.match_type] === x.format));
  return c || null;
}

// Adds the matches in a mixed zip to each competition's own zip. Returns how many went where.
export function mergeRecent(zip, cacheDir, comps = COMPETITIONS) {
  const tmp = fs.mkdtempSync(path.join(cacheDir, 'recent-'));
  try {
    execFileSync('unzip', ['-q', '-o', zip, '-d', tmp]);
    const byComp = new Map();
    for (const f of fs.readdirSync(tmp)) {
      if (!f.endsWith('.json')) continue;
      const c = competitionOf(JSON.parse(fs.readFileSync(path.join(tmp, f), 'utf8')), comps);
      if (c) byComp.set(c, [...(byComp.get(c) || []), f]);
    }
    for (const [c, files] of byComp) execFileSync('zip', ['-q', path.resolve(cacheDir, c.zip), ...files], { cwd: tmp });
    return Object.fromEntries([...byComp].map(([c, files]) => [c.id, files.length]));
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

export async function prepare({ mode, cacheDir, comps = COMPETITIONS, today = new Date().toISOString().slice(0, 10), log = () => {}, get = download }) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const stateFile = path.join(cacheDir, 'cricsheet.json');
  const file = (name) => path.join(cacheDir, name);
  const state = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
  const missing = () => comps.filter((c) => !fs.existsSync(file(c.zip)));
  const complete = !missing().length && fs.existsSync(file('people.csv'));
  const todo = plan(mode, state, today, complete);

  // Everything is downloaded before anything is replaced, so a failure leaves the saved copy whole.
  const fetched = [];
  const fetchFile = async (url, name, check) => {
    log(`downloading ${name}`);
    const part = file(`${name}.part`);
    const ok = await get(url, part, { check, log });
    if (ok) fetched.push([part, file(name)]);
    else log(`  ${name} not found on Cricsheet${fs.existsSync(file(name)) ? ', keeping the saved one' : ''}`);
    return ok;
  };
  const people = () => fetchFile(PEOPLE, 'people.csv');
  const keep = () => { for (const [from, to] of fetched.splice(0)) fs.renameSync(from, to); };
  const all = async () => { for (const c of comps) await fetchFile(CRICSHEET_BASE + c.zip, c.zip, checkZip); await people(); keep(); };

  try {
    if (todo.mode === 'recent') {
      if (await fetchFile(CRICSHEET_BASE + todo.zip, todo.zip, checkZip)) {
        await people();
        keep();
        log(`recent matches added: ${JSON.stringify(mergeRecent(file(todo.zip), cacheDir, comps))}`);
        fs.rmSync(file(todo.zip));
      } else {
        todo.mode = 'full';
      }
    }
    if (todo.mode === 'full') { await all(); state.full = today; }
    if (todo.mode === 'saved') {
      log(`using the saved Cricsheet files${state.checked ? ` from ${state.checked}` : ''}`);
      for (const c of missing()) await fetchFile(CRICSHEET_BASE + c.zip, c.zip, checkZip);
      if (!fs.existsSync(file('people.csv'))) await people();
      keep();
    } else {
      state.checked = today;
    }
  } catch (err) {
    for (const f of fs.readdirSync(cacheDir)) if (f.endsWith('.part')) fs.rmSync(file(f));
    if (!complete) throw err; // nothing to fall back on
    todo.mode = 'saved';
    log(`Cricsheet can't be reached, using the saved files from ${state.checked || 'an earlier day'}: ${err.message}`);
    console.log(`::warning title=Cricsheet not reached::Published from the saved copy of ${state.checked || 'an earlier day'}. ${err.message.replace(/\n/g, ' ')}`);
  }
  fs.writeFileSync(stateFile, JSON.stringify(state));
  return { ...state, mode: todo.mode };
}
