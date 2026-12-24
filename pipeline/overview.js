// The front page of each competition: who leads each list, and a few facts about the teams.
import { places } from '../src/lists.js';
import { STEPS, bar } from '../src/qualify.js';
import { teamNow } from './teams.js';

const SHOWN = 3;
const bbi = (s) => { if (!s) return null; const [w, r] = s.split('/').map(Number); return w * 1000 - r; };

// A row of either table (whole careers, or matches with full data) in one shape.
const flat = (r) => (r.b || r.w || r.f ? {
  id: r.id, n: r.n, t: r.t, m: r.m, r: r.b?.r, avg: r.b?.avg, sr: r.b?.sr, c100: r.b?.c100, s6: r.b?.s6, hs: r.b?.hs, hsNo: r.b?.hsNo,
  wk: r.w?.wk, bavg: r.w?.avg, econ: r.w?.econ, bbi: r.w?.bbi, ct: r.f?.ct,
} : r);

const BOARDS = {
  r: ['batting', 'Most runs'], c100: ['batting', 'Most hundreds'], hs: ['batting', 'Highest score', { get: (r) => r.hs, show: (r) => `${r.hs}${r.hsNo ? '*' : ''}` }],
  avg: ['batting', 'Best batting average', { min: 'bat', dp: 2 }], sr: ['batting', 'Best strike rate', { min: 'bat', dp: 2 }], s6: ['batting', 'Most sixes'],
  wk: ['bowling', 'Most wickets'], bbi: ['bowling', 'Best bowling', { get: (r) => bbi(r.bbi), show: (r) => r.bbi }],
  bavg: ['bowling', 'Best bowling average', { min: 'bowl', dp: 2, low: true }], econ: ['bowling', 'Best economy', { min: 'bowl', dp: 2, low: true }],
  ct: ['fielding', 'Most catches'],
};
// Sixes and strike rates need every match ball by ball, which only the leagues have.
const CAREER = ['r', 'c100', 'avg', 'hs', 'wk', 'bavg', 'bbi', 'ct'];
const LEAGUE = ['r', 'sr', 's6', 'hs', 'wk', 'econ', 'bbi', 'ct'];

export function board(key, rows) {
  const [view, title, o = {}] = BOARDS[key];
  const get = o.get || ((r) => r[key]);
  const by = o.min === 'bat' ? 'r' : 'wk';
  const min = o.min ? bar(rows.map((r) => r[by] || 0), STEPS[o.min]) : 0;
  const list = rows.filter((r) => get(r) != null && get(r) > 0 && (!min || r[by] >= min))
    .sort((a, b) => (o.low ? get(a) - get(b) : get(b) - get(a)) || a.m - b.m);
  const at = places(list, get);
  return {
    key, view, title, ...(min && { min, of: o.min === 'bat' ? 'runs' : 'wickets' }),
    rows: list.slice(0, SHOWN).map((r, i) => ({ id: r.id, n: r.n, t: r.t[0], at: at[i], v: o.show ? o.show(r) : o.dp ? get(r).toFixed(o.dp) : get(r) })),
  };
}

function teamFacts(teams, records) {
  const facts = [];
  const total = (r) => `${r.runs}${r.allOut ? '' : `/${r.wkts}`}${r.declared ? 'd' : ''}`;
  const high = records.highestTotals[0];
  const low = records.lowestTotals[0];
  if (high) facts.push({ title: 'Highest total', v: total(high), team: high.team, opp: high.opp, match: high.match });
  if (low) facts.push({ title: 'Lowest total', v: String(low.runs), team: low.team, opp: low.opp, match: low.match });
  const wins = [...teams].sort((a, b) => b.w - a.w)[0];
  if (wins && wins.w) facts.push({ title: 'Most wins', v: wins.w, team: wins.team, sub: `in ${wins.m.toLocaleString('en-GB')} matches` });
  // A share of wins says little about a side that has hardly played.
  const min = [100, 50, 20, 10].find((s) => teams.filter((t) => t.m >= s).length >= 4) || 1;
  const best = teams.filter((t) => t.m >= min && t.pct != null).sort((a, b) => b.pct - a.pct)[0];
  if (best) facts.push({ title: 'Best win rate', v: `${Math.round(best.pct)}%`, team: best.team, sub: min > 1 ? `${min}+ matches` : `in ${best.m} matches` });
  return facts.map((f) => ({ ...f, team: teamNow(f.team), ...(f.opp && { opp: teamNow(f.opp) }) }));
}

// Some old matches are missing, so a famous innings can be too, though the player's career figures have it. Those are added, without a match to open.
export function withCareerBests(records, rows) {
  const add = (list, bests, order) => {
    const have = new Set(list.map((x) => `${x.id} ${x.runs} ${x.wkts ?? ''}`));
    const last = list[list.length - 1];
    const more = bests.filter((x) => (!last || order(x, last) <= 0) && !have.has(`${x.id} ${x.runs} ${x.wkts ?? ''}`));
    return [...list, ...more].sort(order).slice(0, Math.max(list.length, 25));
  };
  const who = (r) => ({ id: r.id, name: r.n, team: r.t[0] });
  return {
    ...records,
    highestScores: add(records.highestScores, rows.filter((r) => r.hs).map((r) => ({ ...who(r), runs: r.hs, no: !!r.hsNo })), (a, b) => b.runs - a.runs),
    bestFigures: add(records.bestFigures, rows.filter((r) => r.bbi).map((r) => { const [wkts, runs] = r.bbi.split('/').map(Number); return { ...who(r), wkts, runs }; }), (a, b) => b.wkts - a.wkts || a.runs - b.runs),
  };
}

// people: Map(id -> player), for photos and the short names printed on shirts.
export function overview(comp, { rows, teams, records, people }) {
  const all = rows.map(flat);
  const face = (r) => { const p = people.get(r.id); return { ...r, sn: (p && p.n) || r.n, ...(p && p.photo && { ph: p.photo.f }) }; };
  return {
    players: rows.length,
    boards: (comp.alltime ? CAREER : LEAGUE).map((k) => board(k, all)).filter((b) => b.rows.length).map((b) => ({ ...b, rows: b.rows.map((r, i) => (i ? r : face(r))) })),
    // Wins and lowest totals need every match played, and the internationals still have gaps.
    teams: comp.histMatches ? [] : teamFacts(teams, records),
  };
}
