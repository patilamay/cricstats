#!/usr/bin/env node
// Prints a short data-quality report as GitHub Actions annotations, so each run's
// all-time figures can be checked at a glance (top 5s and some well-known careers).
import fs from 'node:fs';
import path from 'node:path';

const DATA = path.resolve(process.argv[2] || 'public/data');
const read = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8'));
const esc = (s) => s.replace(/%/g, '%25').replace(/\r/g, '').replace(/\n/g, '%0A');
const notice = (title, lines) => console.log(`::notice title=${title}::${esc(lines.join('\n'))}`);

const meta = read('meta.json');
if (!meta.wiki) {
  console.log('::warning title=Wikipedia::No Wikipedia career data in this build (step skipped or failed); site shows ball-by-ball stats only.');
}
notice('Summary', [
  `latest match ${meta.latestMatch}, ${meta.totals.matches} matches, ${meta.totals.players} players, ${meta.totals.scorecards} scorecards`,
  meta.wiki ? `Wikipedia: ${meta.wiki.players} articles parsed, ${meta.wiki.matched} linked to Cricsheet players, ${meta.wiki.wikiOnly} pre-Cricsheet players` : 'Wikipedia: none',
  meta.wiki ? `per format: ${JSON.stringify(meta.wiki.byComp)}` : '',
  meta.wiki ? `${meta.wiki.rejectedCount} infobox columns rejected by sanity checks; sample:` : '',
  ...((meta.wiki && meta.wiki.rejectedSample) || []).map((r) => `  ${r}`),
]);

const WATCH = {
  'test-m': ['Tendulkar', 'Bradman', 'Anderson', 'Muralitharan', 'Kohli', 'Joe Root', 'Kallis', 'Gavaskar'],
  'odi-m': ['Tendulkar', 'Kohli', 'Muralitharan', 'Viv Richards', 'Aarif Sheikh'],
  't20i-m': ['Kohli', 'Rohit Sharma', 'Babar Azam', 'Rashid Khan'],
  'test-w': ['Mithali', 'Ellyse Perry', 'Heyhoe Flint'],
  'odi-w': ['Mithali', 'Jhulan', 'Charlotte Edwards'],
  't20i-w': ['Suzie Bates', 'Mandhana'],
};
const fmt = (r) => `${r.n} (${r.t.slice(0, 1).join('')}): ${r.m}m ${r.r}r avg ${r.avg ?? '-'} ${r.c100}x100 hs ${r.hs ?? '-'}${r.hsNo ? '*' : ''} | ${r.wk}w avg ${r.bavg ?? '-'} bbi ${r.bbi ?? '-'} | ${r.ct}ct [${r.src}${r.asof ? ` as of ${r.asof}` : ''}]`;

for (const [comp, names] of Object.entries(WATCH)) {
  const file = path.join(DATA, 'alltime', `${comp}.json`);
  if (!fs.existsSync(file)) continue;
  const t = JSON.parse(fs.readFileSync(file, 'utf8'));
  const lines = [`${t.length} players`];
  lines.push('Top runs:');
  for (const r of [...t].sort((a, b) => b.r - a.r).slice(0, 5)) lines.push(`  ${fmt(r)}`);
  lines.push('Top wickets:');
  for (const r of [...t].sort((a, b) => b.wk - a.wk).slice(0, 5)) lines.push(`  ${fmt(r)}`);
  lines.push('Watched:');
  for (const n of names) {
    const hits = t.filter((r) => r.n.toLowerCase().includes(n.toLowerCase())).sort((a, b) => b.m - a.m);
    lines.push(`  ${n}: ${hits.length ? fmt(hits[0]) : 'NOT FOUND'}${hits.length ? ` id=${hits[0].id} teams=${hits[0].t.join('/')}` : ''}`);
    for (const h of hits.slice(1, 3)) lines.push(`      also: ${fmt(h)} id=${h.id} teams=${h.t.join('/')}`);
  }
  notice(`All-time ${comp}`, lines);
}

// Debug: full record for specific players, to investigate odd team labels.
for (const id of (process.env.REPORT_PLAYERS || '').split(',').filter(Boolean)) {
  const shard = /^w\d+$/.test(id) ? `w${Number(id.slice(1)) % 32}` : id.slice(0, 2);
  const f = path.join(DATA, 'players', `${shard}.json`);
  if (!fs.existsSync(f)) continue;
  const p = JSON.parse(fs.readFileSync(f, 'utf8'))[id];
  if (!p) continue;
  const comps = Object.entries(p.comps).map(([c, v]) => `${c}: m=${v.m} teams=${(v.t || []).join('/')}`);
  const career = Object.entries(p.career || {}).map(([c, v]) => `${c}: m=${v.m} src=${v.src}`);
  notice(`Player ${id}`, [`${p.n} / ${p.fn || ''} country=${p.country || ''} wiki=${p.wiki || ''}`, ...comps, ...career]);
}

// Historical matches (Wikipedia match summaries) and the resulting all-time records.
if (meta.history) {
  const lines = [`added per format: ${JSON.stringify(meta.history)}`];
  for (const comp of ['test-m', 'odi-m', 'test-w']) {
    const f = path.join(DATA, 'comp', comp, 'records.json');
    if (!fs.existsSync(f)) continue;
    const r = JSON.parse(fs.readFileSync(f, 'utf8'));
    lines.push(`${comp} highest totals: ${r.highestTotals.slice(0, 5).map((x) => `${x.team} ${x.runs}${x.allOut ? '' : `/${x.wkts}`} (${x.date?.slice(0, 4) ?? 'match missing'})`).join(', ')}`);
    lines.push(`${comp} lowest totals: ${r.lowestTotals.slice(0, 5).map((x) => `${x.team} ${x.runs} (${x.date?.slice(0, 4) ?? 'match missing'})`).join(', ')}`);
    lines.push(`${comp} highest scores: ${r.highestScores.slice(0, 6).map((x) => `${x.name} ${x.runs}${x.no ? '*' : ''} (${x.date?.slice(0, 4) ?? 'match missing'})`).join(', ')}`);
    lines.push(`${comp} best bowling: ${r.bestFigures.slice(0, 5).map((x) => `${x.name} ${x.wkts}/${x.runs} (${x.date?.slice(0, 4) ?? 'match missing'})`).join(', ')}`);
    const t = JSON.parse(fs.readFileSync(path.join(DATA, 'comp', comp, 'teams.json'), 'utf8'));
    lines.push(`${comp} team matches: ${t.slice(0, 6).map((x) => `${x.team} ${x.m} (W${x.w} L${x.l} D${x.d})`).join(', ')}`);
  }
  notice('History', lines);
} else {
  console.log('::warning title=History::No historical matches in this build.');
}

// Names and seasons: pages that aren't a player's own, one scorecard's names, and how league seasons are labelled.
{
  const index = read('players/index.json');
  const count = new Map();
  for (const r of index) count.set(r[1], (count.get(r[1]) || 0) + 1);
  const lines = [
    `not a player's name: ${index.filter((r) => /^list of |cricketers$/i.test(r[1])).map((r) => `${r[0]} ${r[1]}`).join(', ') || 'none'}`,
    `most shared names: ${[...count].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n, c]) => `${n} x${c}`).join(', ')}`,
  ];
  const comp = (id, f) => { const p = `comp/${id}/${f}.json`; return fs.existsSync(path.join(DATA, p)) ? read(p) : []; };
  for (const id of ['ipl', 'psl', 'wpl']) lines.push(`${id} seasons: ${comp(id, 'seasons').map((s) => `${s.key} (${s.matches}, ${s.champion})`).join(', ')}`);
  lines.push(`ipl teams: ${comp('ipl', 'teams').map((t) => `${t.team} ${t.m}`).join(', ')}`);
  const latest = comp('odi-m', 'results').find((m) => !m.hist && fs.existsSync(path.join(DATA, 'match', `${m.id}.json`)));
  const card = latest && read(`match/${latest.id}.json`);
  if (card && card.innings && card.innings[0]) lines.push(`latest ODI scorecard ${latest.id}: ${(card.innings[0].batting || []).map((b) => `${b.name} ${b.how}`).join('; ')}`);
  notice('Names and seasons', lines);
}
