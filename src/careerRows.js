// Rows for the player page's career totals: International and Leagues, each for batting, bowling or fielding.
// Internationals use the full career totals (p.career). What only ball-by-ball data can tell (innings, strike rate, fours)
// is filled in where it covers every match of the career, and is left out otherwise rather than shown for some matches.

const HEAD = {
  bat: [['m', 'M', 'Matches'], ['inn', 'Inn', 'Innings'], ['no', 'NO', 'Not outs'], ['r', 'Runs'], ['hs', 'HS', 'Highest score'], ['avg', 'Avg', 'Average'], ['sr', 'SR', 'Strike rate'], ['c100', '100'], ['c50', '50'], ['f4', '4s'], ['s6', '6s']],
  bowl: [['m', 'M', 'Matches'], ['inn', 'Inn', 'Innings'], ['balls', 'Overs'], ['md', 'Mdns', 'Maidens'], ['r', 'Runs', 'Runs conceded'], ['wk', 'Wkts'], ['bbi', 'BBI', 'Best bowling in an innings'], ['avg', 'Avg', 'Average'], ['econ', 'Econ', 'Economy'], ['sr', 'SR', 'Strike rate'], ['w5', '5w', 'Five-wicket hauls']],
  fld: [['m', 'M', 'Matches'], ['ct', 'Catches'], ['st', 'Stumpings'], ['ro', 'Run outs']],
};

// comp's figures, or null if the player has none of that kind there.
function figures(p, id, part) {
  const car = p.career && p.career[id];
  const s = p.comps[id];
  if (!car || car.src === 'c') {
    const full = s && s[{ bat: 'b', bowl: 'w', fld: 'f' }[part]];
    return full ? { ...full, m: car ? car.m : s.m } : null;
  }
  if (part === 'bat') return car.hs == null && !car.r ? null : { m: car.m, r: car.r, hs: car.hs, hsNo: car.hsNo, avg: car.avg, c100: car.c100, c50: car.c50 };
  if (part === 'bowl') return car.balls || car.wk ? { m: car.m, balls: car.balls || null, wk: car.wk, bbi: car.bbi, avg: car.bavg, econ: car.econ, sr: car.balls && car.wk ? car.balls / car.wk : null, w5: car.w5 } : null;
  return car.ct || car.st ? { m: car.m, ct: car.ct, st: car.st } : null;
}

// -> [{ title, cols: [[key, label, title]], rows: [{ comp, v }] }]. Columns no row can fill are dropped.
export function careerTables(p, competitions, part) {
  const groups = [['International', (c) => c.group !== 'Leagues'], ['Leagues', (c) => c.group === 'Leagues']];
  return groups.map(([title, mine]) => {
    const rows = competitions.filter((c) => mine(c) && (p.comps[c.id] || (p.career && p.career[c.id])))
      .map((comp) => ({ comp, v: figures(p, comp.id, part) })).filter((r) => r.v);
    // avg, best and strike rate stay even when blank: a dash there means "no wickets yet", not "unknown"
    return { title, rows, cols: HEAD[part].filter(([k]) => ['hs', 'avg', 'bbi', 'sr'].includes(k) && !(k === 'sr' && part === 'bat') ? true : rows.some((r) => r.v[k] != null)) };
  }).filter((t) => t.rows.length);
}
