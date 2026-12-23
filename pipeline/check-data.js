#!/usr/bin/env node
// Compares freshly built site data with the data that is live now, and fails if something has gone
// missing. Cricket records only grow, so a real drop means a source broke: a competition's file is
// gone, Wikipedia renamed a field, and so on. The workflow runs this before publishing anything, so a
// failure keeps the current site up and GitHub emails the owner.
//
//   node pipeline/check-data.js <live data dir> <new data dir>
//
// Small corrections are normal (a match withdrawn, a duplicate player merged), so each rule has some slack.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const MATCH_SLACK = 0.02; // a competition may lose 2% of its matches (at least 2)
const TOTAL_SLACK = 0.01; // site-wide totals may drop by 1%
const TOP = 300; // established careers compared in each format
const CAREER_SLACK = 0.05; // up to 5% of those may lose a figure
const CAREER_KEYS = { m: 'matches', r: 'runs', avg: 'batting average', c100: 'hundreds', c50: 'fifties', hs: 'highest score', wk: 'wickets', bavg: 'bowling average', ct: 'catches' };
const RATES = new Set(['avg', 'bavg']); // these go up and down, so only a missing or wild value counts

const lost = (key, was, now) => {
  if (!was) return false; // nothing to lose
  if (now == null) return true;
  return RATES.has(key) ? now > was * 2 || now < was / 2 : now < was * 0.9;
};

// Returns a list of plain-English problems; empty means the new data looks right.
export function compareData(live, next) {
  const problems = [];
  const a = live.meta;
  const b = next.meta;
  for (const key of ['matches', 'players', 'scorecards']) {
    if (b.totals[key] < a.totals[key] * (1 - TOTAL_SLACK)) problems.push(`${key}: ${a.totals[key]} before, ${b.totals[key]} now`);
  }
  for (const c of a.competitions) {
    const n = b.competitions.find((x) => x.id === c.id);
    if (!n) { problems.push(`${c.name} is missing`); continue; }
    for (const [key, label] of [['matches', 'matches'], ['histMatches', 'older matches']]) {
      const was = c[key] || 0;
      const now = n[key] || 0;
      // older matches newly left out because they weren't official or belong to another format
      const ruledOut = key === 'histMatches' ? Math.max(0, (n.leftOut || 0) - (c.leftOut || 0)) : 0;
      if (was - now - ruledOut > Math.max(2, was * MATCH_SLACK)) problems.push(`${c.name}: ${was} ${label} before, ${now} now`);
    }
  }
  for (const [id, rows] of Object.entries(live.careers)) {
    const name = (a.competitions.find((c) => c.id === id) || { name: id }).name;
    if (!next.careers[id]) { problems.push(`${name}: career totals are missing`); continue; }
    const now = new Map(next.careers[id].map((r) => [r.id, r]));
    const top = new Set([...[...rows].sort((x, y) => y.r - x.r).slice(0, TOP), ...[...rows].sort((x, y) => y.wk - x.wk).slice(0, TOP)]);
    const allowed = Math.max(3, top.size * CAREER_SLACK);
    const gone = [...top].filter((r) => !now.has(r.id));
    if (gone.length > allowed) problems.push(`${name}: ${gone.length} of ${top.size} leading players are gone, e.g. ${gone[0].n}`);
    for (const [key, label] of Object.entries(CAREER_KEYS)) {
      const bad = [...top].filter((r) => now.has(r.id) && lost(key, r[key], now.get(r.id)[key]));
      if (bad.length > allowed) {
        const e = bad[0];
        problems.push(`${name}: ${label} missing or wrong for ${bad.length} of ${top.size} leading players, e.g. ${e.n} (${e[key]} before, ${now.get(e.id)[key] ?? 'blank'} now)`);
      }
    }
  }
  return problems;
}

export function loadData(dir) {
  const read = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const folder = path.join(dir, 'alltime');
  const files = fs.existsSync(folder) ? fs.readdirSync(folder).filter((f) => f.endsWith('.json')) : [];
  return { meta: read('meta.json'), careers: Object.fromEntries(files.map((f) => [f.slice(0, -5), read(`alltime/${f}`)])) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [liveDir, nextDir] = process.argv.slice(2);
  const problems = compareData(loadData(liveDir), loadData(nextDir));
  if (problems.length) {
    for (const p of problems) console.log(`::error title=Data check::${p}`);
    console.log('Not publishing: the current site stays up. If this drop is expected, run this workflow by hand with "accept a drop in the data" ticked.');
    process.exit(1);
  }
  console.log('Data check passed: nothing has gone missing since the last refresh.');
}
