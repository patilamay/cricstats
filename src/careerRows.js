// Rows for the player page's career totals: International and Leagues, each for batting or bowling, with catches.
// Internationals use the full career totals (p.career). What only ball-by-ball data can tell (innings, strike rate, fours)
// is filled in where it covers every match of the career, and is a dash otherwise, rather than a figure for some of the matches.

const CATCH = [['ct', 'Ct', 'Catches'], ['st', 'St', 'Stumpings']];
const HEAD = {
  bat: [['m', 'M', 'Matches'], ['inn', 'Inn', 'Innings'], ['no', 'NO', 'Not outs'], ['r', 'Runs'], ['hs', 'HS', 'Highest score'], ['avg', 'Avg', 'Average'], ['sr', 'SR', 'Strike rate'], ['c100', '100'], ['c50', '50'], ['f4', '4s'], ['s6', '6s'], ...CATCH],
  bowl: [['m', 'M', 'Matches'], ['inn', 'Inn', 'Innings'], ['balls', 'Overs'], ['md', 'Mdns', 'Maidens'], ['r', 'Runs', 'Runs conceded'], ['wk', 'Wkts'], ['bbi', 'BBI', 'Best bowling in an innings'], ['avg', 'Avg', 'Average'], ['econ', 'Econ', 'Economy'], ['sr', 'SR', 'Strike rate'], ['w5', '5w', 'Five-wicket hauls'], ...CATCH],
};
const OPTIONAL = new Set(['inn', 'no', 'md', 'r']); // dropped when no row has them; the rest always show

// One competition's figures, or null if the player has none. undefined: not known for the whole career; null: doesn't apply.
export function figures(p, id, part) {
  const car = p.career && p.career[id];
  const s = p.comps[id];
  if (!car && !s) return null;
  if (!car || car.src === 'c') {
    const { ct = 0, st = 0 } = (s && s.f) || {};
    const full = s && s[part === 'bat' ? 'b' : 'w'];
    if (!full) return part === 'bat' ? { m: car ? car.m : s.m, ...Object.fromEntries(HEAD.bat.slice(1).map(([k]) => [k, null])), ct, st } : null;
    return { ...full, m: car ? car.m : s.m, ct, st };
  }
  const { m, ct, st } = car;
  if (part === 'bat') return { m, r: car.r, hs: car.hs, hsNo: car.hsNo, avg: car.avg, c100: car.c100, c50: car.c50, ct, st };
  return car.balls || car.wk ? { m, balls: car.balls || null, wk: car.wk, bbi: car.bbi, avg: car.bavg, econ: car.econ, sr: car.balls && car.wk ? car.balls / car.wk : null, w5: car.w5, ct, st } : null;
}

// -> [{ title, cols: [[key, label, title]], rows: [{ comp, v }] }].
export function careerTables(p, competitions, part) {
  const groups = [['International', (c) => c.group !== 'Leagues'], ['Leagues', (c) => c.group === 'Leagues']];
  return groups.map(([title, mine]) => {
    const rows = competitions.filter(mine).map((comp) => ({ comp, v: figures(p, comp.id, part) })).filter((r) => r.v);
    return { title, rows, cols: HEAD[part].filter(([k]) => !OPTIONAL.has(k) || rows.some((r) => r.v[k] != null)) };
  }).filter((t) => t.rows.length);
}
