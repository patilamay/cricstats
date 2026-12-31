// The title, description and address of every page, for search engines and link previews.
// Shared by the app (useSeo.js, as people move around) and the build (scripts/prerender.js, which
// writes them into each page's HTML), so the two always agree. Plain functions only: no React, no browser.

import { date, dec, num, score } from './format.js';

export const SITE = 'CricStats';
export const DEFAULT_SITE_URL = 'https://askcricstats.com';
const full = (title) => `${title} | ${SITE}`;
const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// Search results show about 155 characters, so whole sentences are added until they stop fitting.
function sentences(parts, max = 200) {
  let out = '';
  for (const p of parts.filter(Boolean)) {
    if (out && out.length + p.length + 1 > max) break;
    out += (out ? ' ' : '') + p;
  }
  return out;
}

export const PAGES = {
  '/': { title: `${SITE}: cricket records and player stats`, description: 'Career stats, leaderboards, records and scorecards for international cricket and the major T20 leagues, updated daily from ball-by-ball data.' },
  '/ask': { title: full('Ask a cricket stats question'), description: 'Ask a cricket question in plain English, like “How many sixes has Rohit Sharma hit in the IPL?”, and get the answer from ball-by-ball data.' },
  '/players': { title: full('Cricket players: search career stats'), description: 'Find any player’s career stats: Tests, ODIs, T20Is and the major T20 leagues, men’s and women’s.' },
  '/results': { title: full('Latest cricket results and scorecards'), description: 'Cricket results with full scorecards, by day, competition, series, team and year: internationals and the major T20 leagues.' },
  '/series': { title: full('Cricket series and tournaments'), description: 'Every international tour, World Cup and T20 league season since about 2002, with results and scorecards for each match.' },
  '/glossary': { title: full('Cricket glossary: terms and stats abbreviations'), description: 'Cricket terms and stats abbreviations explained in plain English.' },
  '/about': { title: full('About'), description: 'Where CricStats data comes from, how the stats are counted, and what is and isn’t covered.' },
  '/privacy': { title: full('Privacy and your data'), description: 'What CricStats stores if you sign in, and what it doesn’t.' },
  '/terms': { title: full('Terms of use'), description: 'The terms for using CricStats: accuracy, fair use, copyright and licences.' },
};
export const pageSeo = (path) => ({ path, ...PAGES[path] });
export const NOT_FOUND = { title: full('Page not found'), description: 'There’s nothing at this address.', noindex: true };

// Whole-career totals across competitions. Prefers full careers (Wikipedia + Cricsheet) where there are any.
export function playerTotals(p) {
  const career = p.career || {};
  const ids = [...new Set([...Object.keys(p.comps), ...Object.keys(career)])];
  const sum = (fromCareer, fromComp) => ids.reduce((a, id) => a + ((career[id] ? fromCareer(career[id]) : fromComp(p.comps[id])) || 0), 0);
  return {
    matches: sum((c) => c.m, (c) => c.m),
    runs: sum((c) => c.r, (c) => c.b && c.b.r),
    wickets: sum((c) => c.wk, (c) => c.w && c.w.wk),
    catches: sum((c) => c.ct, (c) => c.f && c.f.ct),
  };
}

export const playerName = (p) => p.fn || p.n;

// One line per competition: "Men's Tests: 123 matches, 9,230 runs at 46.85, 5 wickets at 20.10".
export function playerLines(p, competitions) {
  const career = p.career || {};
  return competitions.filter((c) => career[c.id] || p.comps[c.id]).map((c) => {
    const f = career[c.id];
    const s = p.comps[c.id];
    const [m, r, avg, wk, bavg] = f ? [f.m, f.r, f.avg, f.wk, f.bavg] : [s.m, s.b && s.b.r, s.b && s.b.avg, s.w && s.w.wk, s.w && s.w.avg];
    const at = (v) => (v == null ? '' : ` at ${dec(v)}`);
    return { comp: c, text: [plural(m, 'match', 'matches'), r ? `${plural(r, 'run')}${at(avg)}` : '', wk ? `${plural(wk, 'wicket')}${at(bavg)}` : ''].filter(Boolean).join(', ') };
  });
}

export function playerSeo(id, p, competitions) {
  const name = playerName(p);
  const lines = playerLines(p, competitions);
  const team = p.country || (lines.length && ((p.comps[lines[0].comp.id] || {}).t || [])[0]);
  const t = playerTotals(p);
  const tally = [t.runs ? plural(t.runs, 'run') : '', t.wickets ? plural(t.wickets, 'wicket') : ''].filter(Boolean).join(' and ');
  return {
    path: `/player/${id}`,
    title: full(`${name}${team ? ` (${team})` : ''} career stats`),
    description: sentences([`${name}: ${plural(t.matches, 'match', 'matches')}${tally ? `, ${tally}` : ''}.`, ...lines.map((l) => `${l.comp.name}: ${l.text}.`)]),
  };
}

export const inningsLine = (i) => `${i.team} ${i.total ?? score({ r: i.runs, w: i.wkts, dec: i.declared })}${i.overs ? ` (${i.overs} ov)` : ''}`;
export const matchInnings = (m) => (m.full || m.innings || []).filter((i) => !i.forfeited && !i.superOver);

export function matchSeo(m, comp) {
  const day = date(m.date);
  return {
    path: `/match/${m.id}`,
    title: full(`${m.teams.join(' v ')} scorecard, ${comp ? `${comp.name}, ` : ''}${day}`),
    description: sentences([
      m.result ? `${m.result}.` : `${m.teams.join(' v ')}.`,
      `${matchInnings(m).map(inningsLine).join(', ')}.`.replace(/^\.$/, ''),
      m.venue && `${m.venue}, ${day}.`,
      m.event && m.event !== m.teams.join(' v ') && `${m.event}.`,
    ]),
  };
}

export const seriesName = (s) => (s.s ? `${s.n} ${s.s}` : s.n);

// A match count is only shown where we have every match: a tour, or a league season. World Cups can be a match or two short
// (Cricsheet withholds some), and x marks a series known to have matches missing.
export const counted = (s) => (s.nt <= 2 && !s.x) || s.g === 'Leagues';

export function seriesSeo(s) {
  return {
    path: `/series/${s.id}`,
    title: full(`${seriesName(s)}: results and scorecards`),
    description: sentences([
      `${seriesName(s)}: ${counted(s) ? `${plural(s.m, 'match', 'matches')}, ` : ''}${s.from === s.to ? date(s.from) : `${date(s.from)} to ${date(s.to)}`}.`,
      s.r && `${s.r}.`,
      s.nt > 4 ? !s.x && `${s.nt} teams.` : `Teams: ${s.t.join(', ')}.`,
      'Results and full scorecards.',
    ]),
  };
}

export const STATS_TABS = [
  ['batting', 'Batting'],
  ['bowling', 'Bowling'],
  ['fielding', 'Fielding'],
  ['records', 'Records'],
  ['teams', 'Teams'],
  ['seasons', 'Seasons'],
  ['results', 'Results'],
];
// Tables built only from matches with full player data are hidden where some matches lack it, because a
// season table or a most-sixes list with matches missing gives wrong answers.
export const isComplete = (comp) => !comp.histMatches;
// League seasons where Cricsheet lacks matches that were played (checked against Wikipedia, December 2026).
const SHORT_SEASONS = {
  wbbl: ['2015/16', '2016/17', '2017/18', '2019/20', '2020/21'],
  bbl: ['2011/12', '2012/13', '2015/16'],
  cpl: ['2013', '2014'],
};
export const completeSeasons = (comp, seasons) => seasons.filter((s) => !SHORT_SEASONS[comp.id]?.includes(s.key));
export const statsTabs = (comp) => STATS_TABS.filter(([t]) => isComplete(comp) || (t !== 'seasons' && t !== 'teams'));
const STATS_TEXT = {
  batting: ['batting stats: most runs, averages and centuries', 'most runs, best averages, centuries and highest scores'],
  bowling: ['bowling stats: most wickets and averages', 'most wickets, best averages, economy rates and best figures'],
  fielding: ['fielding stats: most catches and stumpings', 'most catches and stumpings'],
  records: ['records', 'highest team totals, best individual scores and best bowling figures'],
  teams: ['team records: wins and losses', 'matches, wins, losses and win percentage for every team'],
  seasons: ['stats by season', 'leading run-scorers and wicket-takers for every season'],
  results: ['results and scorecards', 'every result, with scorecards'],
};
// /stats/x shows the same table as /stats/x/batting, so both point at the shorter address.
export function statsSeo(comp, tab) {
  const [title, text] = STATS_TEXT[tab];
  return {
    path: `/stats/${comp.id}${tab === 'batting' ? '' : `/${tab}`}`,
    title: full(`${comp.name} ${title}`),
    description: `${cap(comp.name)}: ${text}. Updated daily.`,
  };
}
