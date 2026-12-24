import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useData } from '../data.js';
import { dec, num, overs } from '../format.js';
import { compWord } from '../lists.js';
import { RATES, STEPS, bar } from '../qualify.js';
import { Flag, PlayerLink, Team } from './Bits.jsx';
import { Seg } from './CareerChart.jsx';
import { initialName, shortTeam } from '../shortNames.js';
import { useNarrow } from '../useNarrow.js';
import DataTable from './DataTable.jsx';

const VIEWS = [['batting', 'Batting'], ['bowling', 'Bowling'], ['fielding', 'Fielding']];
const MAIN = { batting: 'r', bowling: 'wk', fielding: 'dis' };
const TITLES = {
  r: (w) => `Most ${w} runs`, c100: (w) => `Most ${w} hundreds`, c50: (w) => `Most ${w} fifties`, hs: (w) => `Highest ${w} scores`, avg: (w) => `Best ${w} batting averages`,
  sr: (w) => `Best ${w} strike rates`, s6: (w) => `Most ${w} sixes`, f4: (w) => `Most ${w} fours`, wk: (w) => `Most ${w} wickets`, w5: (w) => `Most ${w} five-wicket hauls`,
  bbi: (w) => `Best ${w} bowling figures`, bavg: (w) => `Best ${w} bowling averages`, econ: (w) => `Best ${w} economy rates`, ct: (w) => `Most ${w} catches`, st: (w) => `Most ${w} stumpings`,
};
// Sort key for "5/23": more wickets first, then fewer runs.
const bbiValue = (s) => { if (!s) return null; const [wk, r] = s.split('/').map(Number); return wk * 1000 - r; };

// Under the name on a phone: long names become RCB or NZ, so a row is two lines at most.
const teamUnder = (r) => <><Flag name={r.t[0]} />{r.t[0].length > 10 ? shortTeam(r.t[0]) : r.t[0]}{r.t.length > 1 && ` +${r.t.length - 1}`}</>;
const mainTeam = (r) => <span title={r.t.length > 1 ? r.t.join(', ') : undefined}><Team name={r.t[0]} />{r.t.length > 1 && <span className="muted"> +{r.t.length - 1}</span>}</span>;
const base = (narrow) => [
  { key: 'name', label: 'Player', text: true, get: (r) => r.n, render: (r) => <PlayerLink id={r.id} name={narrow ? initialName(r.n) : r.n} /> },
  { key: 'team', label: 'Team', text: true, under: teamUnder, get: (r) => r.t.join(', '), render: mainTeam },
  { key: 'm', label: 'M', title: 'Matches', get: (r) => r.m },
];

// Whole careers (internationals) have fewer figures than matches with full data (leagues), so each table shows what it has.
// `at` reads a figure: a.b('r') is r.r in one and r.b.r in the other.
function columns(view, comp, full, narrow) {
  const b = (f) => (r) => (full ? r.b[f] : r[f]);
  const w = (f, career = f) => (r) => (full ? r.w[f] : r[career]);
  const f = (k) => (r) => (full ? r.f[k] : r[k]) || 0;
  const only = (on, c) => (on ? [c] : []);
  const test = comp.format === 'Test';
  if (view === 'batting') {
    return [...base(narrow),
      ...only(full, { key: 'inn', label: 'Inn', title: 'Innings', get: b('inn') }),
      ...only(full, { key: 'no', label: 'NO', title: 'Not outs', get: b('no') }),
      { key: 'r', label: 'Runs', get: b('r'), render: (r) => num(b('r')(r)) },
      { key: 'avg', label: 'Avg', title: 'Batting average: runs per dismissal', get: b('avg'), render: (r) => dec(b('avg')(r)) },
      ...only(full, { key: 'sr', label: 'SR', title: 'Strike rate: runs per 100 balls', get: b('sr'), render: (r) => dec(r.b.sr) }),
      { key: 'c100', label: '100', title: 'Hundreds', get: b('c100') },
      { key: 'c50', label: '50', title: 'Fifties', get: b('c50') },
      { key: 'hs', label: 'HS', title: 'Highest score (* = not out)', get: b('hs'), render: (r) => (b('hs')(r) == null ? '–' : `${b('hs')(r)}${b('hsNo')(r) ? '*' : ''}`) },
      ...only(full, { key: 'd', label: '0', title: 'Ducks', get: b('d') }),
      ...only(full, { key: 'f4', label: '4s', title: 'Fours', get: b('f4') }),
      ...only(full, { key: 's6', label: '6s', title: 'Sixes', get: b('s6') }),
    ];
  }
  if (view === 'bowling') {
    return [...base(narrow),
      ...only(full, { key: 'inn', label: 'Inn', title: 'Innings bowled in', get: w('inn') }),
      { key: 'balls', label: comp.ballsOnly ? 'Balls' : 'Overs', get: w('balls'), render: (r) => overs(w('balls')(r), comp.ballsOnly) },
      ...only(full, { key: 'conceded', label: 'Runs', title: 'Runs conceded', get: w('r'), render: (r) => num(r.w.r) }),
      { key: 'wk', label: 'Wkts', title: 'Wickets', get: w('wk') },
      { key: 'bavg', label: 'Avg', title: 'Bowling average: runs per wicket', get: w('avg', 'bavg'), render: (r) => dec(w('avg', 'bavg')(r)), desc: false },
      { key: 'econ', label: 'Econ', title: 'Economy: runs per six balls', get: w('econ'), render: (r) => dec(w('econ')(r)), desc: false },
      ...only(full, { key: 'bsr', label: 'SR', title: 'Strike rate: balls per wicket', get: w('sr'), render: (r) => dec(r.w.sr, 1), desc: false }),
      { key: 'bbi', label: 'Best', title: 'Best bowling in an innings', get: (r) => bbiValue(w('bbi')(r)), render: (r) => w('bbi')(r) || '–' },
      ...only(full, { key: 'w4', label: '4w', title: 'Four wickets in an innings', get: w('w4') }),
      { key: 'w5', label: '5w', title: 'Five or more wickets in an innings', get: w('w5') },
      ...only(test, { key: 'w10', label: '10w', title: 'Ten or more wickets in a match', get: w('w10') }),
    ];
  }
  return [...base(narrow),
    { key: 'dis', label: 'Dis', title: 'Dismissals: catches plus stumpings', get: (r) => f('ct')(r) + f('st')(r) },
    { key: 'ct', label: 'Ct', title: 'Catches', get: f('ct') },
    { key: 'st', label: 'St', title: 'Stumpings', get: f('st') },
    ...only(full, { key: 'ro', label: 'RO', title: 'Run outs involved in', get: f('ro') }),
  ];
}

export default function StatsTable({ comp, view }) {
  const full = !comp.alltime;
  const { data, error } = useData(full ? `comp/${comp.id}/stats.json` : `alltime/${comp.id}.json`);
  const [search, setSearch] = useSearchParams();
  const narrow = useNarrow();
  const navigate = useNavigate();
  const cols = useMemo(() => columns(view, comp, full, narrow), [view, comp, full, narrow]);
  const asked = cols.find((c) => c.key === search.get('sort'));
  const first = asked || cols.find((c) => c.key === MAIN[view]);
  const focus = search.get('player');
  const [q, setQ] = useState('');
  // Choices live in the address, so Back, a shared link and the next competition all keep them.
  const set = (patch) => {
    const n = new URLSearchParams(search);
    for (const [k, v] of Object.entries(patch)) { if (v == null || v === '') n.delete(k); else n.set(k, v); }
    setSearch(n, { replace: true, preventScrollReset: true });
  };
  const by = first.key;
  const min = search.has('min') ? Number(search.get('min')) || 0 : 'auto';

  const steps = view === 'batting' ? STEPS.bat : view === 'bowling' ? STEPS.bowl : null;
  const count = view === 'batting' ? (r) => (full ? r.b.r : r.r) || 0 : (r) => (full ? r.w.wk : r.wk) || 0;
  const people = useMemo(() => (data || []).filter((r) => (view === 'batting' ? !full || r.b : view === 'bowling' ? (full ? r.w : r.balls > 0) : full ? r.f && (r.f.ct || r.f.st || r.f.ro) : r.ct || r.st)), [data, view, full]);
  const teams = useMemo(() => [...new Set(people.flatMap((r) => r.t))].sort(), [people]);
  const team = teams.includes(search.get('team')) ? search.get('team') : ''; // a team that never played here is no filter
  const need = useMemo(() => (steps ? bar(people.map(count), steps) : 0), [people, view]); // eslint-disable-line react-hooks/exhaustive-deps
  const least = !steps ? 0 : min === 'auto' ? (RATES.has(by) ? need : 0) : min;
  const rows = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    return people.filter((r) => (!team || r.t.includes(team)) && (!least || count(r) >= least) && terms.every((t) => r.n.toLowerCase().includes(t)));
  }, [people, q, team, least]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <p className="notice">These figures didn’t load. Refresh to try again.</p>;
  if (!data) return <p className="loading">Loading {view}…</p>;
  const unit = view === 'batting' ? 'runs' : 'wickets';
  const above = (asked || focus) && ((key, row) => (
    <div className="list-head">
      {TITLES[key] && <h2>{TITLES[key](compWord(comp))}{team ? ` for ${team}` : ''}</h2>}
      {row && <p className="muted"><Link to={`/player/${row.id}`}>Back to {row.n}</Link></p>}
    </div>
  ));
  return (
    <>
      <div className="stat-filters">
        <Seg label="Batting, bowling or fielding" value={view} options={VIEWS} onChange={(v) => navigate(`/stats/${comp.id}/${v}${team ? `?team=${encodeURIComponent(team)}` : ''}`, { replace: true })} />
        <input type="search" aria-label="Find a player in this list" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a player" />
        <select aria-label="Team" value={team} onChange={(e) => set({ team: e.target.value })}>
          <option value="">All teams</option>
          {teams.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        {steps && (
          <select aria-label={`Fewest ${unit}`} value={least} onChange={(e) => set({ min: e.target.value })}>
            <option value="0">Any {unit}</option>
            {steps.map((s) => <option key={s} value={s}>{num(s)}+{narrow ? '' : ` ${unit}`}</option>)}
          </select>
        )}
      </div>
      <DataTable
        key={view} rows={rows} columns={cols} pageSize={narrow ? 15 : 25} noun="players" caption={`${comp.name} ${view}`} emptyText="No players match. Try another team or a lower minimum."
        initialSort={{ key: first.key, desc: search.has('up') ? search.get('up') !== '1' : first.desc !== false }} focus={focus} above={above}
        onSort={({ key, desc }) => { const c = cols.find((x) => x.key === key); set({ sort: key, up: desc === (c.desc !== false) ? null : desc ? '0' : '1' }); }}
      />
    </>
  );
}
