// What a player can claim in one competition: picks the most striking of the feats found by the pipeline (pipeline/feats.js), their
// all-time places (pipeline/ranks.js) and quirks in their own innings, and puts them into words.
import { teamNow } from '../pipeline/teams.js';
import { dec, date, num } from './format.js';
import { LISTS, compWord, listLink, nth } from './lists.js';

const MOST = 6;
const WORDS = { r: 'runs', wk: 'wickets', c100: 'hundreds', c50: 'fifties', w5: 'five-wicket hauls', ct: 'catches', st: 'stumpings', m: 'matches' };
const ONE = { r: 'run', wk: 'wicket', c100: 'hundred', c50: 'fifty', w5: 'five-wicket haul', ct: 'catch', st: 'stumping', m: 'match' };
const count = (v, f) => `${num(v)} ${v === 1 ? ONE[f] : WORDS[f]}`;
const inComp = (comp) => (comp.group === 'Leagues' ? `the ${comp.short}` : comp.short);
const place = (n, most = 'most') => (n === 1 ? most[0].toUpperCase() + most.slice(1) : `${nth(n)} ${most}`);
// A high place means little when nobody has many: second for five-wicket hauls, with two.
const LEAST = { r: 500, wk: 25, c100: 3, c50: 10, w5: 4, ct: 25, st: 10 };
const LIMIT = { pair: 1, intl: 1 }; // of one kind; two of any other
const FEW = { 2: 'two', 3: 'three' };

// Each: feat -> { score, title, text, icon, n: place for the medal, uses: figures, gem: something people may not know, to }
const SAY = {
  lead: (x, { comp, v, id }) => ({ score: 100, icon: 'medal', n: 1, uses: [x.f], title: `Most ${compWord(comp)} ${WORDS[x.f]} ever`, text: `${num(v[x.f])}, ${num(x.by)} more than anyone else`, to: LISTS[x.f] && listLink(comp, x.f, id) }),
  rank: (x, { comp, v, id }) => ({ score: x.n === 1 ? 98 : x.n <= 3 ? 80 - x.n : x.n <= 10 ? 72 - x.n : 40 - x.n / 2, icon: 'medal', n: x.n, uses: [x.f], title: `${place(x.n)} ${compWord(comp)} ${WORDS[x.f]} ever`, text: count(v[x.f], x.f), to: listLink(comp, x.f, id) }),
  team: (x, { comp, id }) => ({ score: x.n === 1 ? (x.f === 'm' ? 62 : 74) : 48 - x.n, icon: 'medal', n: x.n, uses: [x.f], title: `${place(x.n)} ${compWord(comp)} ${WORDS[x.f]} for ${x.team}`, text: count(x.v, x.f), to: LISTS[x.f] && listLink(comp, x.f, id, x.team) }),
  pair: (x, { comp, v }) => ({
    score: x.n === 1 ? 95 : 82 - x.n, icon: 'star', gem: true, uses: ['pair'],
    title: `${x.n === 1 ? 'The only player' : `One of only ${FEW[x.n]} players`} with ${num(x.a[1])} ${WORDS[x.a[0]]} and ${num(x.b[1])} ${WORDS[x.b[0]]}`,
    text: `${count(v[x.a[0]], x.a[0])} and ${count(v[x.b[0]], x.b[0])} in ${inComp(comp)}`,
  }),
  best: (x) => {
    const who = `${num(x.min[1])} ${WORDS[x.min[0]]}`;
    const [title, text] = {
      avg: [`${place(x.n, 'highest batting average')} of anyone with ${who}`, `${dec(x.v)}, among ${x.of} players`],
      conv: [`${place(x.n, 'best')} at turning fifties into hundreds`, `${Math.round(x.v)}% of scores past fifty became hundreds, among ${x.of} players with ${who}`],
      bavg: [`${place(x.n, 'best bowling average')} of anyone with ${who}`, `${dec(x.v)} runs a wicket, among ${x.of} players`],
      econ: [`${place(x.n, 'most economical')} of anyone with ${who}`, `${dec(x.v)} runs an over, among ${x.of} players`],
      every: [`${place(x.n, 'fastest wicket-taker')} of anyone with ${who}`, `A wicket every ${dec(x.v, 1)} balls, among ${x.of} players`],
    }[x.f];
    return { score: x.n === 1 ? 90 : 72 - x.n, icon: 'medal', n: x.n, gem: true, uses: [x.f], title, text };
  },
  none: (x, { comp, v }) => ({
    score: x.n === 1 ? 97 : 76 - x.n, icon: 'medal', n: x.n, gem: true, uses: [x.lack],
    title: `${place(x.n)} ${compWord(comp)} ${WORDS[x.f]} without a ${ONE[x.lack]}`,
    text: `${count(x.v, x.f)}${x.f === 'r' && v.hs ? `, with a best of ${v.hs}${v.hsNo ? '*' : ''}` : x.f === 'wk' && v.bbi ? `, with a best of ${v.bbi}` : ''}`,
  }),
  field: (x, { comp }) => ({ score: x.n === 1 ? 88 : 68 - x.n, icon: 'medal', n: x.n, gem: true, uses: ['ct'], title: `${place(x.n)} ${compWord(comp)} catches by a fielder`, text: `${num(x.v)}, leaving out anyone with a stumping` }),
  near: (x, { comp }) => ({ score: 92, icon: 'target', gem: true, uses: [x.v === 99 ? 'c100' : 'hs'], title: `One run short of ${{ 99: 'a hundred', 199: 'a double hundred', 299: 'a triple hundred' }[x.v]}`, text: `Highest ${compWord(comp)} score: ${x.v}` }),
  short: (x, { comp, v }) => ({ score: x.f === 'wk' || x.by <= 10 ? 84 : 73, icon: 'target', gem: true, uses: [x.f], title: `${count(x.by, x.f)} short of ${num(x.to)}`, text: `${count(v[x.f], x.f)} in ${inComp(comp)}` }),
  intl: (x) => ({ score: x.n === 1 ? 87 : x.n <= 3 ? 70 - x.n : 50 - x.n, icon: 'medal', n: x.n, uses: [`intl-${x.f}`], title: `${place(x.n)} international ${WORDS[x.f]} ever`, text: `${num(x.v)} across Tests, ODIs and T20Is` }),
  three: (x, { comp }) => ({ score: x.n <= 10 ? 86 : x.n <= 25 ? 66 : 56, icon: 'star', gem: true, uses: [`three-${x.f}`], title: `${x.f === 'c100' ? 'Hundreds' : 'Five-wicket hauls'} in all three formats`, text: `One of ${x.n} ${/^Women/.test(comp.name) ? 'women' : 'men'} with one in Tests, ODIs and T20Is` }),
};

function longest(list, good) {
  let best = [];
  let run = [];
  for (const x of list) { run = good(x) ? [...run, x] : []; if (run.length > best.length) best = run; }
  return best;
}
const span = (xs) => `${date(xs[0].d)} to ${date(xs[xs.length - 1].d)}`;

// Quirks in the player's own innings, where every one is known: said only when they're out of the ordinary.
export function quirks(log) {
  const out = [];
  const say = (score, uses, title, text) => out.push({ score, icon: 'spark', gem: true, uses: [uses], title, text });
  const bat = log.filter((e) => e.bat).map((e) => ({ d: e.d, vs: teamNow(e.vs), v: e.bat[0], out: !e.bat[2] }));
  const bowl = log.filter((e) => e.bowl && e.bowl[2] > 0).map((e) => ({ d: e.d, vs: teamNow(e.vs), v: e.bowl[0], runs: e.bowl[1] }));
  const sum = (xs, k = 'v') => xs.reduce((s, x) => s + x[k], 0);
  const by = (xs, key) => { const m = new Map(); for (const x of xs) m.set(key(x), [...(m.get(key(x)) || []), x]); return [...m]; };

  const hundreds = longest(bat, (x) => x.v >= 100);
  const fifties = longest(bat, (x) => x.v >= 50);
  if (hundreds.length >= 3) say(85, 'run', `Hundreds in ${hundreds.length} innings running`, span(hundreds));
  else if (fifties.length >= 4) say(60 + fifties.length * 2, 'run', `Passed fifty ${fifties.length} innings running`, span(fifties));
  const safe = longest(bat, (x) => x.v > 0 || !x.out);
  if (safe.length >= 40 && sum(bat) / bat.length >= 15) say(55 + Math.min(20, safe.length / 5), 'duck', `${safe.length} innings without a duck`, span(safe));
  const avg = (xs) => sum(xs) / Math.max(1, xs.filter((x) => x.out).length);
  if (sum(bat) >= 1000) {
    const [vs, xs] = by(bat, (x) => x.vs).filter(([, l]) => l.length >= 8 && sum(l) >= 300).sort((a, b) => avg(b[1]) - avg(a[1]))[0] || [];
    if (vs && avg(xs) >= avg(bat) * 1.35) say(54 + Math.min(16, (avg(xs) / avg(bat) - 1) * 20), 'vs', `Averages ${dec(avg(xs))} against ${vs}`, `${dec(avg(bat))} overall`);
  }
  const wickets = longest(bowl, (x) => x.v > 0);
  if (wickets.length >= 12) say(56 + Math.min(20, wickets.length / 2), 'wrun', `A wicket in ${wickets.length} innings running`, span(wickets));
  if (sum(bowl) >= 50) {
    const cost = (xs) => sum(xs, 'runs') / sum(xs);
    const [vs, xs] = by(bowl, (x) => x.vs).filter(([, l]) => l.length >= 6 && sum(l) >= 15).sort((a, b) => cost(a[1]) - cost(b[1]))[0] || [];
    if (vs && cost(xs) <= cost(bowl) * 0.7) say(54 + Math.min(16, (1 - cost(xs) / cost(bowl)) * 30), 'wvs', `A wicket every ${dec(cost(xs), 1)} runs against ${vs}`, `Every ${dec(cost(bowl), 1)} overall`);
  }
  for (const [list, unit, enough] of [[bat, 'runs', 1000], [bowl, 'wickets', 50]]) {
    const [year, xs] = by(list, (x) => x.d.slice(0, 4)).sort((a, b) => sum(b[1]) - sum(a[1]))[0] || [];
    if (year && sum(xs) >= enough) say(58 + Math.min(14, (sum(xs) / enough - 1) * 20), `year-${unit}`, `${num(sum(xs))} ${unit} in ${year}`, `The best year, from ${xs.length} innings`);
  }
  return out;
}

// A player's whole-career figures in a competition, whichever kind of file they come from.
export function careerFigures(p, compId) {
  if (p.career && p.career[compId]) return p.career[compId];
  const { m, b, w, f } = p.comps[compId] || {};
  return { ...b, ...f, m, r: b && b.r, wk: w && w.wk, w5: w && w.w5, bbi: w && w.bbi };
}

// v: career figures { r, wk, c100, ..., hs, bbi }. feats: this competition's, plus the all-formats ones for internationals.
export function claims({ id, comp, v, rank = {}, feats = [], log }) {
  const led = new Set(feats.filter((x) => x.k === 'lead').map((x) => x.f));
  const top = new Set([...led, ...Object.keys(rank).filter((f) => rank[f] === 1)]);
  const all = [
    ...Object.entries(rank).filter(([f, n]) => !led.has(f) && v[f] >= LEAST[f] && (n <= 10 || !feats.some((x) => x.k === 'team' && x.f === f && x.n === 1))).map(([f, n]) => ({ k: 'rank', f, n })),
    ...feats.filter((x) => !(x.k === 'team' && (top.has(x.f) || (x.n > 1 && rank[x.f]))) && !(x.k === 'lead' && v[x.f] < LEAST[x.f]) && !(x.k === 'intl' && x.n > 5)),
  ].map((x) => ({ key: `${x.k}-${x.f || (x.a && x.a[0] + x.b[0]) || ''}`, kind: x.k, ...SAY[x.k](x, { id, comp, v }) }));
  for (const q of log ? quirks(log) : []) all.push({ key: `own-${q.uses[0]}`, kind: 'own', ...q });
  all.sort((a, b) => b.score - a.score);

  // The best few, without saying the same kind of thing over and over.
  const kinds = {};
  const used = new Set();
  const out = [];
  for (const c of all) {
    if (out.length === MOST) break;
    if ((kinds[c.kind] || 0) >= (LIMIT[c.kind] || 2) || c.uses.some((f) => used.has(f))) continue;
    kinds[c.kind] = (kinds[c.kind] || 0) + 1;
    for (const f of c.uses) used.add(f);
    out.push(c);
  }
  // Always one that people may not know, if there is one at all; the best of those is marked.
  if (!out.some((c) => c.gem)) { const g = all.find((c) => c.gem); if (g) out.splice(out.length === MOST ? MOST - 1 : out.length, 1, g); }
  const gem = out.find((c) => c.gem);
  return out.map((c) => ({ ...c, gem: c === gem }));
}
