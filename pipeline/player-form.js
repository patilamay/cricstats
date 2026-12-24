// The innings behind the player page's charts, one file per player (form/<id>.json):
//   last: { comp: { bat, bowl, m } }  the newest ten innings with bat and with ball, each with its story (x), and the newest ten
//                                     matches; for competitions where the player has done enough to chart
//   log:  { comp: [innings] }         every innings, oldest first; only where every match of the career is known
//   few:  [comp]                      known in full too, but under ten innings, so `last` already shows them all
// An innings is { d, vs, mid, bat: [runs, balls, not out], bowl: [wickets, runs, balls] }. x is described at `story`.
import { teamNow } from './teams.js';

const LAST = 10;
const ENOUGH = { inns: 5, runs: 100, wkts: 10 };
// Leagues where Cricsheet has every match ever played (checked against Wikipedia, December 2026).
export const WHOLE_LEAGUES = new Set(['ipl', 'wpl', 'sa20', 'hnd-m', 'hnd-w']);

const byDate = (a, b) => (a.d || '').localeCompare(b.d || '') || String(a.mid).localeCompare(String(b.mid));

function result(o, team) {
  if (o.winner) return o.winner === team ? 'W' : 'L';
  return o.draw ? 'D' : o.tie ? 'T' : o.noResult ? 'N' : undefined;
}

// n: the batting side's first or second innings; first: it was the match's first innings; tgt: the target, in a chase;
// wk: wickets that fell; r: result for the player's side; pom: player of the match.
// Batting: tot team total, f4, s6, how. Bowling: md maidens.
function story(m, innings, at, line, bat, isTest) {
  const inn = innings[at];
  const x = {
    n: innings.slice(0, at + 1).filter((i) => i.team === inn.team).length,
    first: at === 0 || undefined,
    r: result(m.outcome || {}, bat ? inn.team : inn.opp),
    pom: (m.pom || []).some((p) => p.id === line.id) || undefined,
    wk: inn.wkts,
  };
  if (isTest && at === 3) {
    const sum = (list) => list.reduce((s, i) => s + i.runs, 0);
    x.tgt = sum(innings.filter((i) => i.team !== inn.team)) - sum(innings.slice(0, at).filter((i) => i.team === inn.team)) + 1;
  } else if (!isTest && at === 1) x.tgt = (inn.target && inn.target.runs) || innings[0].runs + 1;
  if (bat) Object.assign(x, { tot: inn.runs, f4: line.fours || undefined, s6: line.sixes || undefined, how: line.out ? line.how : undefined });
  else x.md = line.maidens || undefined;
  return x;
}

export class PlayerForm {
  constructor() {
    this.players = new Map(); // id -> { comp: [match entries] }
    this.games = new Map(); // id -> { team (today's name): matches }
  }

  add(m, compId) {
    const isTest = compId.startsWith('test');
    for (const p of m.players) {
      const g = this.games.get(p.id) || {};
      const t = teamNow(p.team);
      g[t] = (g[t] || 0) + 1;
      this.games.set(p.id, g);
    }
    const innings = m.innings.filter((i) => !i.superOver && !i.forfeited);
    const lines = new Map();
    const entry = (id, vs) => {
      if (!lines.has(id)) lines.set(id, { d: m.date, mid: m.id, vs, bat: [], bowl: [] });
      return lines.get(id);
    };
    innings.forEach((inn, at) => {
      for (const b of inn.batting) entry(b.id, inn.opp).bat.push([[b.runs, b.balls, b.out ? 0 : 1], story(m, innings, at, b, true, isTest)]);
      for (const w of inn.bowling) entry(w.id, inn.team).bowl.push([[w.wkts, w.runs, w.balls], story(m, innings, at, w, false, isTest)]);
    });
    for (const [id, e] of lines) {
      if (!this.players.has(id)) this.players.set(id, {});
      const p = this.players.get(id);
      (p[compId] = p[compId] || []).push(e);
    }
  }

  // sure(compId): every match of this player's career there is known. Returns null when there is nothing to chart.
  file(id, sure) {
    const out = { last: {}, log: {}, few: [] };
    for (const [c, matches] of Object.entries(this.players.get(id) || {})) {
      matches.sort(byDate);
      const pick = (kind) => matches.flatMap((e) => e[kind].map(([v, x]) => ({ d: e.d, vs: e.vs, mid: e.mid, [kind]: v, x })));
      const total = (list, kind) => list.reduce((s, e) => s + e[kind][0], 0);
      const bat = pick('bat');
      const bowl = pick('bowl');
      const last = {};
      if (bat.length >= ENOUGH.inns && total(bat, 'bat') >= ENOUGH.runs) last.bat = bat.slice(-LAST);
      if (bowl.length >= ENOUGH.inns && total(bowl, 'bowl') >= ENOUGH.wkts) last.bowl = bowl.slice(-LAST);
      if (!last.bat && !last.bowl) continue;
      last.m = matches.slice(-LAST).reverse().map((e) => ({
        d: e.d, mid: e.mid, vs: e.vs,
        bat: e.bat.length ? e.bat.map(([v]) => `${v[0]}${v[2] ? '*' : ''}`).join(' & ') : undefined,
        bf: e.bat.length ? e.bat.reduce((s, [v]) => s + v[1], 0) : undefined,
        bowl: e.bowl.length ? e.bowl.map(([v]) => `${v[0]}/${v[1]}`).join(' & ') : undefined,
      }));
      out.last[c] = last;
      if (!sure(c)) continue;
      const log = matches.flatMap((e) => Array.from({ length: Math.max(e.bat.length, e.bowl.length) }, (_, k) => ({
        d: e.d, vs: e.vs, mid: e.mid, bat: e.bat[k] && e.bat[k][0], bowl: e.bowl[k] && e.bowl[k][0],
      })));
      if (log.length >= LAST) out.log[c] = log; else out.few.push(c);
    }
    return Object.keys(out.last).length ? out : null;
  }
}
