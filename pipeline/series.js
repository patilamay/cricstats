// Series and tournaments for the Results page's "Series" tab.
//
// Cricsheet names each match's event ("West Indies tour of India", "ICC Men's T20 World Cup",
// "Indian Premier League") but the same name comes back every tour or season. A series is
// therefore one event name plus one continuous run of matches: a gap of more than GAP_DAYS
// between matches with the same name starts a new series. That keeps cross-year events such as
// an Ashes in Nov-Jan together, and splits the IPL into seasons.
//
// Leagues are split by season instead: IPL 2021 stopped for four months and is still one IPL.
//
// Wikipedia's matches carry no event name. The recent ones fill gaps in series Cricsheet has (it withholds
// Afghanistan's matches, so World Cups would come up short), and join them by teams and dates.

const GAP_DAYS = 45;
const DAY = 86400000;

export const FULL_MEMBERS = new Set(['Afghanistan', 'Australia', 'Bangladesh', 'England', 'India', 'Ireland',
  'New Zealand', 'Pakistan', 'South Africa', 'Sri Lanka', 'West Indies', 'Zimbabwe']);
const baseTeam = (t) => String(t || '').replace(/\s+Women$/i, '');
const MINOR_EVENT = /qualif|sub[- ]?regional|\bregion(al)? final|challenge league|league 2\b|cwc league|division|pathway|emerging|\bA tour\b|\bA team\b|under[- ]?19|u19|associate/i;

const days = (a, b) => (Date.parse(b) - Date.parse(a)) / DAY;
const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function seasonLabel(from, to) {
  const a = from.slice(0, 4);
  const b = to.slice(0, 4);
  return a === b ? a : `${a}-${b.slice(2)}`;
}

// Is this series one most fans would look for? (ICC events, leagues, full members' series.)
export function isMajor({ name, comps, teams, leagueComps }) {
  if (comps.some((c) => leagueComps.has(c))) return true;
  if (MINOR_EVENT.test(name)) return false;
  if (/^ICC\b|world cup|champions trophy|world test championship|asia cup/i.test(name)) return true;
  const full = teams.filter((t) => FULL_MEMBERS.has(baseTeam(t)));
  return full.length >= 2 || (teams.length === 2 && full.length === 1);
}

// A tour with several formats gets a score for each: "South Africa: Tests 2–0, ODIs 3–0".
const FORMATS = [['test', 'Tests', 'Test'], ['odi', 'ODIs', 'ODI'], ['t20i', 'T20Is', 'T20I']];
function tallyByFormat(matches, [a, b], short) {
  const parts = [];
  for (const [key, many, one] of FORMATS) {
    const list = matches.filter((m) => new RegExp(`^${key}-`).test(m.c || ''));
    if (!list.length || short.includes(list[0].c)) continue;
    const wins = [a, b].map((t) => list.filter((m) => m.winner === t).length);
    parts.push({ name: list.length === 1 ? one : many, hi: Math.max(...wins), lo: Math.min(...wins), empty: key === 'test' ? 'drawn' : 'no result', lead: wins[0] === wins[1] ? null : wins[0] > wins[1] ? a : b });
  }
  if (parts.length < (short.length ? 1 : 2)) return null;
  const leads = new Set(parts.map((p) => p.lead));
  const score = (p) => (p.hi + p.lo ? `${p.hi}–${p.lo}` : p.empty);
  if (leads.size === 1 && !leads.has(null)) return { kind: 'tally', text: `${[...leads][0]}: ${parts.map((p) => `${p.name} ${score(p)}`).join(', ')}`, leader: [...leads][0] };
  return { kind: 'tally', text: parts.map((p) => `${p.name}: ${p.lead ? `${p.lead} ` : ''}${score(p)}`).join(', '), leader: null };
}

// Result line: a final's winner for tournaments, a win tally for two-team series.
// short: formats with matches missing, whose score would be wrong.
export function summarise(matches, short = []) {
  const teams = new Map();
  for (const m of matches) for (const t of m.teams) teams.set(t, (teams.get(t) || 0) + 1);
  const names = [...teams.keys()];
  const final = [...matches].reverse().find((m) => /^final$/i.test(String(m.stage || '').trim()));
  if (final) {
    if (final.winner) return { kind: 'final', text: `${final.winner} won the final`, winner: final.winner };
    return { kind: 'final', text: final.result || 'Final: no result' };
  }
  if (names.length === 2 && matches.length > 1) {
    const formats = tallyByFormat(matches, names, short);
    if (formats) return formats;
    if (short.length) return null;
  }
  if (names.length === 2) {
    const wins = Object.fromEntries(names.map((t) => [t, 0]));
    let other = 0;
    for (const m of matches) { if (m.winner && m.winner in wins) wins[m.winner] += 1; else other += 1; }
    const [a, b] = names.sort((x, y) => wins[y] - wins[x]);
    const tally = `${a} ${wins[a]}, ${b} ${wins[b]}${other ? `, ${other} drawn or no result` : ''}`;
    if (matches.length === 1) return { kind: 'single', text: matches[0].result || '' };
    return { kind: 'tally', text: tally, leader: wins[a] > wins[b] ? a : null };
  }
  return null;
}

// Puts matches without an event name into the series they were part of.
const CUP = /world cup|champions trophy|asia cup|world twenty20|world t20|tri[- ]?(nation|series)/i;
const cupOf = (s) => { const m = CUP.exec(s || ''); return m ? m[0].toLowerCase().replace(/^world t.*/, 'world cup').replace(/^tri.*/, 'tri') : null; };
const QUALIFIER = /qualif|challenge|league|region|rising stars|east asia|asia pacific|afro/i;
const span = (r) => ({ r, from: r.run[0].date, to: r.run[r.run.length - 1].date, teams: new Set(r.run.flatMap((m) => m.teams)), comps: new Set(r.run.map((m) => m.c)), sides: new Set(r.run.map((m) => (m.c || '').slice(-2))) });

// One tournament under two names ("World T20" and, for a single match, "ICC World Twenty20") becomes one series.
export function joinNames(runs) {
  const cups = runs.filter((r) => cupOf(r.name) && cupOf(r.name) !== 'tri' && !QUALIFIER.test(r.name)).map(span).sort((a, b) => b.r.run.length - a.r.run.length);
  const gone = new Set();
  for (const small of [...cups].reverse()) {
    const big = cups.find((x) => x !== small && !gone.has(x) && x.r.name !== small.r.name && x.r.run.length > small.r.run.length && cupOf(x.r.name) === cupOf(small.r.name)
      && [...small.comps].every((c) => x.comps.has(c)) && [...small.teams].filter((n) => x.teams.has(n)).length >= 2 && days(small.to, x.from) <= 3 && days(x.to, small.from) <= 3);
    if (!big) continue;
    big.r.run.push(...small.r.run);
    big.r.run.sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
    gone.add(small);
    runs.splice(runs.indexOf(small.r), 1);
  }
}
export function adopt(loose, runs) {
  const spans = runs.map(span);
  const added = new Set();
  for (const m of loose) {
    let best = null;
    for (const s of spans) {
      const gap = Math.max(0, days(m.date, s.from), days(s.to, m.date));
      if (!s.sides.has((m.c || '').slice(-2)) || gap > 30) continue;
      const known = m.teams.filter((t) => s.teams.has(t)).length;
      const cup = cupOf(m.art) ? cupOf(m.art) === cupOf(s.r.name) && QUALIFIER.test(m.art) === QUALIFIER.test(s.r.name)
        // Known only from an article about its ground: during a World Cup its teams play nothing else.
        : !/\d{4}/.test(m.art || '') && gap === 0 && cupOf(s.r.name) === 'world cup' && !QUALIFIER.test(s.r.name);
      // A cup match belongs to its cup; any other belongs to the tour between the same two sides.
      const fits = s.teams.size > 2 ? cup && s.comps.has(m.c) && gap <= 10 && known >= (cupOf(m.art) === 'tri' ? 2 : 1) : !cupOf(m.art) && known === 2;
      if (fits && (!best || gap < best.gap)) best = { s, gap };
    }
    if (best) { best.s.r.run.push(m); added.add(best.s.r); }
  }
  for (const r of added) r.run.sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
}

// The ICC Women's Championship is a string of separate tours, not one series: split it by pair of teams.
function splitTours(runs) {
  for (const r of runs.filter((x) => /^ICC Women's Championship$/.test(x.name))) {
    const pairs = new Map();
    for (const m of r.run) { const k = [...m.teams].sort().join('|'); if (!pairs.has(k)) pairs.set(k, []); pairs.get(k).push(m); }
    runs.splice(runs.indexOf(r), 1, ...[...pairs.values()].map((run) => ({ name: r.name, run })));
  }
}

// A tour can be filed under several names: "Border-Gavaskar Trophy" and "Australia in India Test Series".
// Runs between the same two sides in the same country, at most 21 days apart, are one tour.
const NEAR = 21;
const hostIn = (name) => (/ tour of (.+?)(?: and |,|$)/.exec(name) || / in (.+?)(?: (?:Test|ODI|T20I?|One[- ]Day|Series|\d).*|$)/.exec(name) || [])[1] || null;
export function joinTours(runs) {
  const place = (m) => m.city || m.venue;
  const votes = new Map(); // ground or city -> country -> matches there on a tour of that country
  for (const r of runs) {
    const host = hostIn(r.name);
    if (!host || r.run.some((m) => m.teams.length !== 2)) continue;
    for (const m of r.run) {
      if (!m.teams.includes(host)) continue;
      const v = votes.get(place(m)) || votes.set(place(m), new Map()).get(place(m));
      v.set(host, (v.get(host) || 0) + 1);
    }
  }
  const top = (map) => [...map].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  const hostOf = (run) => {
    const n = new Map();
    for (const m of run) { const h = votes.has(place(m)) && top(votes.get(place(m))); if (h) n.set(h, (n.get(h) || 0) + 1); }
    return top(n);
  };
  const groups = new Map();
  for (const r of runs) {
    const x = span(r);
    if (x.teams.size !== 2 || x.sides.size !== 1 || cupOf(r.name)) continue;
    const host = hostOf(r.run) || hostIn(r.name);
    if (!host) continue;
    const k = [...x.teams].sort().join('|') + [...x.sides][0] + host;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(x);
  }
  for (const list of groups.values()) {
    list.sort((a, b) => a.from.localeCompare(b.from));
    let cur = null;
    for (const x of list) {
      if (!cur || days(cur.to, x.from) > NEAR) { cur = x; cur.lead = x.r.run.length; continue; }
      const tour = (n) => / tour of /.test(n);
      if ((tour(x.r.name) && !tour(cur.r.name)) || (tour(x.r.name) === tour(cur.r.name) && x.r.run.length > cur.lead)) { cur.r.name = x.r.name; cur.lead = x.r.run.length; }
      cur.r.run.push(...x.r.run);
      cur.r.run.sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
      if (new Set(cur.r.run.map((m) => m.c)).size > 1) cur.r.name = cur.r.name.replace(/ (?:Test|ODI|T20I?|Twenty20) Series$/, ''); // it's more than the ODIs now
      if (x.to > cur.to) cur.to = x.to;
      runs.splice(runs.indexOf(x.r), 1);
    }
  }
}

// Formats with matches we don't have: Cricsheet numbers a series' matches, and the numbers run past ours.
const missing = (run) => [...new Set(run.map((m) => m.c))].filter((c) => { const list = run.filter((m) => m.c === c); return Math.max(0, ...list.map((m) => m.mn || 0)) > list.length; });

// matches: every result (any competition), each with id, c, date, teams, event, stage, winner, result.
// compGroup: comp id -> group name; leagueComps: Set of comp ids that are leagues.
export function buildSeries(matches, { compGroup = {}, leagueComps = new Set() } = {}) {
  const byName = new Map();
  for (const m of matches) {
    if (!m.event || !m.date) continue;
    if (!byName.has(m.event)) byName.set(m.event, []);
    byName.get(m.event).push(m);
  }
  const runs = [];
  for (const [name, list] of byName) {
    list.sort((a, b) => a.date.localeCompare(b.date) || String(a.id).localeCompare(String(b.id)));
    let run = [];
    const flush = () => { if (run.length) runs.push({ name, run }); run = []; };
    for (const m of list) {
      const last = run[run.length - 1];
      if (last && (m.sn && last.sn ? m.sn !== last.sn : days(last.date, m.date) > GAP_DAYS)) flush();
      run.push(m);
    }
    flush();
  }
  splitTours(runs);
  joinNames(runs);
  adopt(matches.filter((m) => !m.event && m.date), runs);
  joinTours(runs);
  // One lone match of a cup isn't the cup.
  const lone = (r) => r.run.length === 1 && cupOf(r.name) && cupOf(r.name) !== 'tri' && !QUALIFIER.test(r.name) && !/^final$/i.test(r.run[0].stage || '');
  const out = runs.filter((r) => !lone(r)).map((r) => make(r.name, r.run));

  function make(name, run) {
    const from = run[0].date;
    const to = run[run.length - 1].date;
    const comps = [...new Set(run.map((m) => m.c))];
    const teamCount = new Map();
    for (const m of run) for (const t of m.teams) teamCount.set(t, (teamCount.get(t) || 0) + 1);
    const teams = [...teamCount.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);
    const groups = new Map();
    for (const m of run) { const g = compGroup[m.c] || ''; groups.set(g, (groups.get(g) || 0) + 1); }
    const group = [...groups.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const season = seasonLabel(from, to);
    const league = comps.some((c) => leagueComps.has(c));
    const short = league ? [] : missing(run);
    const sum = summarise(run, short);
    return {
      id: null, n: name, s: /\b(19|20)\d{2}\b/.test(name) ? null : season, from, to, m: run.length,
      c: comps, g: group, t: teams.slice(0, 6), nt: teams.length,
      major: isMajor({ name, comps, teams, leagueComps }) ? 1 : 0,
      r: sum ? sum.text : null, x: short.length ? 1 : undefined,
      ids: run.map((m) => m.id),
    };
  }

  // Newest first; stable, readable ids ("west-indies-tour-of-india-2026").
  out.sort((a, b) => b.to.localeCompare(a.to) || a.n.localeCompare(b.n));
  const used = new Set();
  for (const s of out) {
    let id = `${slug(s.n)}-${seasonLabel(s.from, s.to)}`;
    for (let k = 2; used.has(id); k++) id = `${slug(s.n)}-${seasonLabel(s.from, s.to)}-${k}`;
    used.add(id);
    s.id = id;
  }
  return out;
}
