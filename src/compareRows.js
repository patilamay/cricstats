// The rows of a comparison: which side is better, and how long each side's bar is.
// [key, label, which way is better: 1 more, -1 fewer, 0 neither]
const GROUPS = [
  ['Batting', 'bat', [['m', 'Matches', 0], ['r', 'Runs', 1], ['hs', 'Highest score', 1], ['avg', 'Average', 1], ['sr', 'Strike rate', 1], ['c100', 'Hundreds', 1], ['c50', 'Fifties', 1]]],
  ['Bowling', 'bowl', [['wk', 'Wickets', 1], ['bbi', 'Best bowling', 1], ['avg', 'Average', -1], ['econ', 'Economy', -1], ['w5', 'Five-wicket hauls', 1]]],
  ['Fielding', 'bat', [['ct', 'Catches', 1], ['st', 'Stumpings', 1]]],
];
const ENOUGH = 10; // an average or economy from fewer wickets than this beats nobody

// Best bowling as a number: more wickets first, then fewer runs.
const best = (s) => { const [w, r] = s.split('/').map(Number); return w * 1000 - r; };
const size = (k, v) => (v == null ? 0 : k === 'bbi' ? Number(v.split('/')[0]) : v);

// of(player number, part): that player's figures for 'bat' or 'bowl', or null.
// -> [{ title, rows: [{ key, label, low, lead: 1 first is better, -1 second, 0 level or no contest, bars: [0-1, 0-1] }], a, b }]
export function compareRows(of) {
  return GROUPS.map(([title, part, all]) => {
    const [a, b] = [of(0, part) || {}, of(1, part) || {}];
    const rows = all.filter(([k]) => (a[k] != null || b[k] != null) && !(k === 'st' && !a.st && !b.st)).map(([key, label, way]) => {
      const [x, y] = [a[key], b[key]];
      const fair = way > 0 || (a.wk >= ENOUGH && b.wk >= ENOUGH);
      const value = key === 'bbi' ? best : (v) => v;
      const lead = way && fair && x != null && y != null ? Math.sign((value(x) - value(y)) * way) : 0;
      const max = Math.max(size(key, x), size(key, y)) || 1;
      return { key, label, low: way < 0, lead, bars: [size(key, x) / max, size(key, y) / max] };
    });
    return { title, rows, a, b };
  }).filter((g) => g.rows.length && !(g.title === 'Bowling' && !g.a.wk && !g.b.wk));
}
