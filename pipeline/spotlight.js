// What the Players page shows before anyone searches: who is in form, little-known facts, and players by country.
import { careerFigures, claims } from '../src/claims.js';
import { teamNow } from './teams.js';

export const FULL = new Set(['Afghanistan', 'Australia', 'Bangladesh', 'England', 'India', 'Ireland', 'New Zealand', 'Pakistan', 'South Africa', 'Sri Lanka', 'West Indies', 'Zimbabwe']);
const DAYS = 14;
const IN_FORM = 9;
const PER_COMP = 3; // so one busy series doesn't fill the list
const GEMS = 60;

const daysBefore = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) - n * 864e5).toISOString().slice(0, 10);
const women = (comp) => comp.gender === 'female';

// A hundred against a strong side counts for more than one against a side that rarely plays.
function weight(comp, a, b) {
  if (comp.group === 'Leagues') return comp.id === 'ipl' || comp.id === 'wpl' ? 0.9 : 0.7;
  const strong = [a, b].filter((t) => FULL.has(t)).length;
  return strong === 2 ? 1 : strong ? 0.5 : 0.2;
}
const RUN = { Test: 0.8, ODI: 1, T20: 1.4, Hundred: 1.5 };
const WICKET = { Test: 20, ODI: 24, T20: 25, Hundred: 25 };

const batted = (e) => (e.bat ? e.bat.split(' & ') : []).map((s) => ({ s, r: parseInt(s, 10) || 0, out: !s.endsWith('*') }));
const bowled = (e) => (e.bowl ? e.bowl.split(' & ') : []).map((s) => ({ s, w: Number(s.split('/')[0]), r: Number(s.split('/')[1]) }));

// Best players of the two weeks up to `to`, each with their best performance and what they did in all.
export function inForm(people, comps, to) {
  const byId = new Map(comps.map((c) => [c.id, c]));
  const from = daysBefore(to, DAYS - 1);
  const all = [];
  for (const [id, p] of people) {
    const games = p.recent.filter((e) => e.d >= from && e.d <= to && byId.has(e.c));
    if (!games.length) continue;
    const scored = games.map((e) => {
      const comp = byId.get(e.c);
      const bat = batted(e);
      const bowl = bowled(e);
      const k = weight(comp, e.team, e.vs);
      const runs = (x) => x.r * RUN[comp.format];
      const wkts = (x) => x.w * WICKET[comp.format];
      const parts = [...bat.map((x) => ({ s: x.s, bat: true, v: runs(x) })), ...bowl.filter((x) => x.w).map((x) => ({ s: x.s, bat: false, v: wkts(x) }))].sort((a, b) => b.v - a.v);
      return { e, comp, bat, bowl, best: parts[0], v: k * parts.reduce((s, x) => s + x.v, 0) };
    }).filter((x) => x.best).sort((a, b) => b.v - a.v);
    if (!scored.length) continue;
    const [top, ...rest] = scored;
    const bat = scored.flatMap((x) => x.bat);
    const bowl = scored.flatMap((x) => x.bowl);
    all.push({
      v: top.v + 0.35 * rest.reduce((s, x) => s + x.v, 0),
      comp: top.comp,
      row: {
        id, n: p.fn || p.n, sn: p.n, t: teamNow(top.e.team), ph: p.photo && p.photo.f, best: top.best.s, bat: top.best.bat, vs: top.e.vs, d: top.e.d, mid: top.e.mid, c: top.comp.id,
        m: games.length, r: bat.reduce((s, x) => s + x.r, 0), wk: bowl.reduce((s, x) => s + x.w, 0),
      },
    });
  }
  all.sort((a, b) => b.v - a.v);
  const out = [];
  const used = {};
  const take = (x) => { out.push(x); used[x.comp.id] = (used[x.comp.id] || 0) + 1; };
  for (const x of all) if (out.length < IN_FORM && (used[x.comp.id] || 0) < PER_COMP) take(x);
  // Men's cricket fills more of the calendar: keep room for the best three women, when they have played well.
  const best = all.filter((x) => women(x.comp) && x.v >= 50 && !out.includes(x)).slice(0, Math.max(0, 3 - out.filter((x) => women(x.comp)).length));
  for (const w of best) { const i = out.findLastIndex((x) => !women(x.comp)); if (i > 0) out[i] = w; }
  return { from, to, rows: out.sort((a, b) => b.v - a.v).map((x) => x.row) };
}

// Facts true of one player only, about players people have heard of. The page picks a few each day.
export function gems(people, comps) {
  const out = [];
  for (const [id, p] of people) {
    if (!p.feats) continue;
    let best = null;
    for (const comp of comps) {
      const own = (p.feats[comp.id] || []).filter((x) => x.n === 1 && ['pair', 'best', 'none', 'field'].includes(x.k));
      if (!own.length) continue;
      const v = careerFigures(p, comp.id);
      const c = claims({ id, comp, v, feats: own })[0];
      const fame = (v.m || 0) * (comp.format === 'Test' ? 2 : 1) * (FULL.has(p.country) || comp.group === 'Leagues' ? 1 : 0.4);
      if (c && (!best || c.score * Math.sqrt(fame) > best.v)) best = { v: c.score * Math.sqrt(fame), row: { id, n: p.fn || p.n, sn: p.n, t: p.country || (p.comps[comp.id] || { t: [] }).t[0], ph: p.photo && p.photo.f, c: comp.id, title: c.title, text: c.text, icon: c.icon } };
    }
    if (best) out.push(best);
  }
  return out.sort((a, b) => b.v - a.v).slice(0, GEMS).map((x) => x.row);
}

// Batter, bowler, all-rounder or keeper, going by what they've done in everything we have.
export function role(t) {
  if (!t.m) return 'bat';
  const wk = t.wk / t.m;
  if ((t.st >= 3 && t.st / t.m >= 0.07) || (t.m >= 5 && t.ct / t.m >= 1.3 && wk < 0.1)) return 'keep';
  if (wk >= 0.6) return t.r / t.m >= 15 ? 'all' : 'bowl';
  return 'bat';
}

const slug = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// -> Map of country slug -> { name, rows: [id, name, matches, role, 'm' | 'w', last played, photo] }, most matches first.
export function byCountry(people, comps) {
  const intl = comps.filter((c) => c.group !== 'Leagues');
  const out = new Map();
  for (const [id, p] of people) {
    const total = { m: 0, r: 0, wk: 0, ct: 0, st: 0 };
    const teams = new Map();
    let caps = 0;
    let sex = null;
    for (const c of comps) {
      if (!p.comps[c.id] && !(p.career && p.career[c.id])) continue;
      const v = careerFigures(p, c.id);
      for (const k of Object.keys(total)) total[k] += v[k] || 0;
      if (!intl.includes(c)) continue;
      caps += v.m || 0;
      sex = women(c) ? 'w' : 'm';
      for (const t of (p.comps[c.id] || {}).t || []) if (!/\bXI\b/.test(t)) teams.set(t, (teams.get(t) || 0) + p.comps[c.id].m);
    }
    if (!caps) continue;
    const country = p.country || [...teams].sort((a, b) => b[1] - a[1]).map((x) => x[0])[0];
    if (!country) continue;
    const key = slug(country);
    if (!out.has(key)) out.set(key, { name: country, rows: [] });
    const last = p.recent.reduce((s, e) => (e.d > s ? e.d : s), '');
    out.get(key).rows.push([id, p.fn || p.n, caps, role(total), sex, last, (p.photo && p.photo.f) || 0]);
  }
  for (const x of out.values()) x.rows.sort((a, b) => b[2] - a[2]);
  return out;
}
