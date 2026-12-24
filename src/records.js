// A player's own records in one competition, worked out from every innings (log, oldest first, as in form/<id>.json).
import { teamNow } from '../pipeline/teams.js';

const better = (bowl) => (a, b) => (bowl ? b.v - a.v || a.runs - b.runs : b.v - a.v || b.no - a.no);

function longest(list, good) {
  let best = [];
  let run = [];
  for (const x of list) { run = good(x) ? [...run, x] : []; if (run.length > best.length) best = run; }
  return best;
}

export function playerRecords(log, bowl) {
  const list = log.filter((e) => (bowl ? e.bowl : e.bat)).map((e) => ({
    d: e.d, mid: e.mid, vs: teamNow(e.vs),
    ...(bowl ? { v: e.bowl[0], runs: e.bowl[1], balls: e.bowl[2] } : { v: e.bat[0], balls: e.bat[1], no: e.bat[2] }),
  }));
  if (!list.length) return null;
  const groups = (key) => {
    const m = new Map();
    for (const x of list) m.set(key(x), [...(m.get(key(x)) || []), x]);
    return [...m].map(([name, xs]) => {
      const v = xs.reduce((s, x) => s + x.v, 0);
      const balls = xs.reduce((s, x) => s + x.balls, 0);
      const top = [...xs].sort(better(bowl))[0];
      const g = { name, inn: xs.length, v, balls, top };
      if (bowl) {
        const runs = xs.reduce((s, x) => s + x.runs, 0);
        return { ...g, runs, avg: v ? runs / v : null, rate: balls ? (runs * 6) / balls : null, big: xs.filter((x) => x.v >= 5).length };
      }
      const outs = xs.filter((x) => !x.no).length;
      return { ...g, avg: outs ? v / outs : null, rate: balls ? (v * 100) / balls : null, big: xs.filter((x) => x.v >= 100).length, fifties: xs.filter((x) => x.v >= 50 && x.v < 100).length };
    }).sort((a, b) => b.v - a.v);
  };
  const teams = groups((x) => x.vs);
  return {
    top: [...list].sort(better(bowl)).slice(0, 5),
    year: groups((x) => x.d.slice(0, 4))[0],
    teams,
    // against sides met at least five times, and (bowling) for at least five wickets
    bestAvg: teams.filter((t) => t.avg != null && t.inn >= 5 && (!bowl || t.v >= 5)).sort((a, b) => (bowl ? a.avg - b.avg : b.avg - a.avg))[0] || null,
    streak: longest(list, (x) => (bowl ? x.v > 0 : x.v >= 50)),
  };
}
