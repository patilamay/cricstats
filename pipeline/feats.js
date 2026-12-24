// What makes a player stand out in one competition, found by comparing everyone's whole career. The words are in src/claims.js.
// Each feat is small data: k is its kind, f the figure it's about, n the place (or how many players share it), v the value.
//   lead  most of something ever, by how many                       { f, by }
//   team  top three for their country                               { f, n, v, team }
//   pair  one of at most three players with both of two things      { a: [figure, at least], b: [figure, at least], n }
//   best  top three for a rate, among those with enough             { f, n, v, min: [figure, at least], of }
//   none  top three for runs without a hundred, and the like        { f, n, v, lack }
//   field top five for catches among players without a stumping     { n, v }
//   near  a highest score one short of a landmark                   { v }
//   short just short of a career landmark                           { f, by, to }
//   intl  top ten across Tests, ODIs and T20Is together             { f, n, v }
//   three has done it in all three formats                          { f, n }

const add = (out, id, feat) => { if (!out.has(id)) out.set(id, []); out.get(id).push(feat); };
const round = (v) => Math.round(v * 100) / 100;

// A league's { id, m, b, w, f } as the flat row the all-time tables use, with the rates worked out.
export function flat(row) {
  const { b, w, f } = row;
  const r = b || w || f ? { id: row.id, m: row.m, t: row.t, r: 0, c100: 0, c50: 0, wk: 0, w5: 0, ...(b && { r: b.r, avg: b.avg, c100: b.c100, c50: b.c50, hs: b.hs, hsNo: b.hsNo }), ...(w && { balls: w.balls, wk: w.wk, bavg: w.avg, econ: w.econ, w5: w.w5 }), ct: (f && f.ct) || 0, st: (f && f.st) || 0 } : { ...row };
  const fifties = (r.c50 || 0) + (r.c100 || 0);
  r.conv = r.c100 && fifties ? (r.c100 * 100) / fifties : null;
  r.every = r.wk && r.balls ? r.balls / r.wk : null;
  return r;
}

const LADDER = {
  r: [1000, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 12000, 15000], wk: [50, 100, 150, 200, 250, 300, 400, 500, 600, 700],
  ct: [50, 100, 150, 200, 250, 300, 400], st: [50, 100, 150], c100: [5, 10, 20, 30, 40, 50], w5: [5, 10, 20, 30],
};
const LOW = new Set(['bavg', 'econ', 'every']); // fewer is better
const PAIRS = [['r', 'wk'], ['r', 'st'], ['r', 'ct'], ['r', 'w5'], ['c100', 'wk'], ['c100', 'w5'], ['c100', 'st'], ['wk', 'ct']];
const FEW = 3; // "one of three" is still worth saying
const COMMON = 6; // each half must be something at least this many have done, or the pair adds nothing to the half
const has = (row, f, t) => row[f] >= t;

function pairs(rows, out) {
  // Fifty stumpings is a fair mark in ODIs, but hardly anyone gets there in Tests or a league.
  const ladder = { ...LADDER, st: rows.filter((r) => r.st >= 50).length < COMMON ? [20, 30] : LADDER.st };
  const common = (f) => (f === 'st' ? 5 : COMMON); // keepers are few
  for (const [f, g] of PAIRS) {
    const best = new Map(); // id -> the pair of round numbers the player clears by most while still in rare company
    for (const s of ladder[f]) {
      const first = rows.filter((r) => has(r, f, s));
      if (first.length < COMMON) break;
      for (const t of ladder[g]) {
        if (rows.filter((r) => has(r, g, t)).length < common(g)) break;
        const both = first.filter((r) => has(r, g, t));
        if (!both.length) break;
        if (both.length > FEW) continue;
        for (const r of both) {
          const margin = Math.log(r[f] / s) + Math.log(r[g] / t);
          const old = best.get(r.id);
          if (!old || both.length < old.n || (both.length === old.n && margin > old.margin)) best.set(r.id, { k: 'pair', a: [f, s], b: [g, t], n: both.length, margin });
        }
      }
    }
    for (const [id, { margin, ...feat }] of best) add(out, id, feat);
  }
}

// Rows in order for a figure, with places; level players share one.
function placed(rows, f, low = LOW.has(f)) {
  const s = rows.filter((r) => r[f] != null && (low || r[f] > 0)).sort((a, b) => (low ? a[f] - b[f] : b[f] - a[f]));
  let n = 0;
  return s.map((r, i) => { if (!i || r[f] !== s[i - 1][f]) n = i + 1; return { r, n }; });
}
const top = (rows, f, most, fn) => { for (const { r, n } of placed(rows, f)) { if (n > most) break; fn(r, n); } };

const RATES = [
  ['avg', 'r', [1000, 2000, 3000, 5000, 8000, 10000]], ['conv', 'r', [2000, 3000, 5000, 8000]],
  ['bavg', 'wk', [50, 100, 200, 300, 400]], ['econ', 'wk', [50, 100, 200, 300]], ['every', 'wk', [50, 100, 200, 300, 400]],
];
const ENOUGH = 20; // players a rate is compared with

function rates(rows, out) {
  for (const [f, by, mins] of RATES) {
    const best = new Map();
    for (const min of mins) {
      const pool = rows.filter((r) => r[by] >= min && r[f] != null);
      if (pool.length < ENOUGH) break;
      top(pool, f, 3, (r, n) => { const old = best.get(r.id); if (!old || n < old.n) best.set(r.id, { k: 'best', f, n, v: round(r[f]), min: [by, min], of: pool.length }); });
    }
    for (const [id, feat] of best) add(out, id, feat);
  }
}

const SIDES = /\bXI\b/; // Asia XI, World XI: guest sides, not a country
const TEAM = { r: 300, wk: 15, c100: 2, w5: 2, ct: 15, st: 5, m: 30 }; // too little to be a claim below these

function countries(rows, out) {
  const by = new Map();
  for (const r of rows) {
    const t = (r.t || []).filter((x) => !SIDES.test(x));
    if (t.length !== 1) continue; // played for two countries: the totals can't be split
    by.set(t[0], [...(by.get(t[0]) || []), r]);
  }
  for (const [team, list] of by) {
    if (list.length < 20) continue;
    for (const [f, min] of Object.entries(TEAM)) top(list, f, 3, (r, n) => { if (r[f] >= min) add(out, r.id, { k: 'team', f, n, v: r[f], team }); });
  }
}

const LANDMARKS = { r: [1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000, 12000, 15000], wk: [100, 200, 300, 400, 500, 600, 700, 800] };

// rows: every player's career in the competition. -> Map of id -> feats.
// international: rows carry a country, so places within it make sense.
export function feats(all, { international = false } = {}) {
  const rows = all.map(flat);
  const out = new Map();
  for (const f of ['r', 'wk', 'c100', 'c50', 'w5', 'ct', 'st', 'm']) {
    const [a, b] = placed(rows, f);
    if (a && b && b.n === 2) add(out, a.r.id, { k: 'lead', f, by: a.r[f] - b.r[f] });
  }
  pairs(rows, out);
  rates(rows, out);
  if (international) countries(rows, out);
  top(rows.filter((r) => !r.c100 && r.r >= 1000), 'r', 3, (r, n) => add(out, r.id, { k: 'none', f: 'r', n, v: r.r, lack: 'c100' }));
  top(rows.filter((r) => !r.w5 && r.wk >= 50), 'wk', 3, (r, n) => add(out, r.id, { k: 'none', f: 'wk', n, v: r.wk, lack: 'w5' }));
  top(rows.filter((r) => !r.st && r.ct >= 50), 'ct', 5, (r, n) => add(out, r.id, { k: 'field', n, v: r.ct }));
  for (const r of rows) {
    if ((r.hs === 99 && !r.c100) || r.hs === 199 || r.hs === 299) add(out, r.id, { k: 'near', v: r.hs });
    for (const [f, list] of Object.entries(LANDMARKS)) {
      const to = list.find((x) => x > r[f]);
      if (to && to - r[f] <= (f === 'wk' ? 3 : Math.max(20, to * 0.01))) add(out, r.id, { k: 'short', f, by: to - r[f], to });
    }
  }
  return out;
}

// careers: [{ id, formats: [Test row, ODI row, T20I row] }] (null where none), for men or for women. -> Map of id -> feats.
export function acrossFormats(careers) {
  const out = new Map();
  const rows = careers.map(({ id, formats }) => Object.assign({ id }, ...['r', 'wk', 'c100', 'w5', 'ct', 'st', 'm'].map((f) => ({ [f]: formats.reduce((s, x) => s + ((x && x[f]) || 0), 0) }))));
  for (const f of ['r', 'wk', 'c100', 'w5', 'ct', 'st', 'm']) top(rows, f, 10, (r, n) => add(out, r.id, { k: 'intl', f, n, v: r[f] }));
  for (const f of ['c100', 'w5']) {
    const did = careers.filter(({ formats }) => formats.every((x) => x && x[f] > 0));
    if (did.length <= 60) for (const { id } of did) add(out, id, { k: 'three', f, n: did.length });
  }
  return out;
}
