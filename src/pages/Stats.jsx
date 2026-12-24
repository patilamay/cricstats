import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, NavLink, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useComp, useMeta } from '../App.jsx';
import { useData } from '../data.js';
import { date, dec, num, overs } from '../format.js';
import { completeSeasons, isComplete, statsSeo, statsTabs } from '../seo.js';
import { useSeo } from '../useSeo.js';
import DataTable from '../components/DataTable.jsx';
import StatsOverview from '../components/StatsOverview.jsx';
import StatsTable from '../components/StatsTable.jsx';
import { initialName } from '../shortNames.js';
import { useNarrow } from '../useNarrow.js';
import { useTabScroll } from '../useTabScroll.js';
import { PlayerLink, Team } from '../components/Bits.jsx';
import { ResultItem } from '../components/ResultItem.jsx';
import { Seg } from '../components/CareerChart.jsx';

const PLAYER_TABS = ['batting', 'bowling', 'fielding'];

// One record at a time, ten rows, with the rest a tap away.
function Records({ comp }) {
  const { data, error } = useData(`comp/${comp.id}/records.json`);
  const [search, setSearch] = useSearchParams(); // in the address, so Back from a scorecard returns to the same list
  const [all, setAll] = useState(false);
  if (error) return <p className="notice">Records didn’t load. Refresh to try again.</p>;
  if (!data) return <p className="loading">Loading records…</p>;
  const side = (r) => <><Team name={r.team} /> <span className="muted">v {r.opp}</span></>;
  const player = (r, more) => <><PlayerLink id={r.id} name={r.name} /> <span className="muted">{more}{r.opp && `v ${r.opp}`}</span></>;
  const lists = {
    highestTotals: ['Highest totals', (r) => `${r.runs}${r.allOut ? '' : `/${r.wkts}`}${r.declared ? 'd' : ''}`, side],
    ...(isComplete(comp) && { lowestTotals: ['Lowest totals', (r) => r.runs, side] }), // a missing match could be the lowest
    highestScores: ['Highest scores', (r) => `${r.runs}${r.no ? '*' : ''}`, (r) => player(r, r.balls != null ? `${r.balls} balls ` : '')],
    bestFigures: ['Best bowling', (r) => `${r.wkts}/${r.runs}`, (r) => player(r, '')],
    ...(isComplete(comp) && { mostSixesInnings: ['Most sixes', (r) => r.sixes, (r) => player(r, `${r.runs}${r.no ? '*' : ''} off ${r.balls} `)] }),
  };
  const pick = lists[search.get('list')] ? search.get('list') : 'highestTotals';
  const choose = (k) => { setSearch(k === 'highestTotals' ? {} : { list: k }, { replace: true, preventScrollReset: true }); setAll(false); };
  const [title, value, who] = lists[pick];
  const rows = data[pick];
  return (
    <>
      <div className="stat-filters"><Seg label="Which record" value={pick} options={Object.entries(lists).map(([k, l]) => [k, l[0]])} onChange={choose} />
        <select className="narrow-pick" aria-label="Which record" value={pick} onChange={(e) => choose(e.target.value)}>{Object.entries(lists).map(([k, l]) => <option key={k} value={k}>{l[0]}</option>)}</select>
      </div>
      <h2 className="visually-hidden">{title}</h2>
      <ol className="rec-rows">
        {rows.slice(0, all ? rows.length : 10).map((r, i) => (
          <li key={i}><b>{value(r)}</b><span className="rr-who">{who(r)}</span>{r.match && <Link to={`/match/${r.match}`}>{date(r.date)}</Link>}</li>
        ))}
      </ol>
      {!all && rows.length > 10 && <button type="button" className="rec-all" onClick={() => setAll(true)}>Show top {rows.length}</button>}
    </>
  );
}

function Teams({ comp }) {
  const { data, error } = useData(`comp/${comp.id}/teams.json`);
  if (error) return <p className="notice">Team results didn’t load. Refresh to try again.</p>;
  if (!data) return <p className="loading">Loading teams…</p>;
  const any = (k) => data.some((r) => r[k]);
  const cols = [
    { key: 'team', label: 'Team', text: true, get: (r) => r.team, render: (r) => <Team name={r.team} /> },
    { key: 'm', label: 'M', title: 'Matches', get: (r) => r.m, render: (r) => num(r.m) },
    { key: 'w', label: 'Won', get: (r) => r.w },
    { key: 'l', label: 'Lost', get: (r) => r.l },
    ...(any('t') ? [{ key: 't', label: 'Tied', get: (r) => r.t }] : []),
    ...(comp.format === 'Test' ? [{ key: 'd', label: 'Drawn', get: (r) => r.d }] : []),
    ...(any('nr') ? [{ key: 'nr', label: 'NR', title: 'No result', get: (r) => r.nr }] : []),
    { key: 'pct', label: 'Win %', title: 'Wins as a share of matches won or lost', get: (r) => r.pct, render: (r) => dec(r.pct, 1) },
  ];
  return <DataTable rows={data} columns={cols} pageSize={25} initialSort={{ key: 'w', desc: true }} rowKey={(r) => r.team} noun="teams" caption={`${comp.name} team results`} />;
}

const Step = ({ to, label, d, onClick }) => <button type="button" aria-label={label} disabled={!to} onClick={() => onClick(to.key)}><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></button>;

function Seasons({ comp }) {
  const { data, error } = useData(`comp/${comp.id}/seasons.json`);
  const [search, setSearch] = useSearchParams();
  const key = search.get('season');
  const setKey = (k) => setSearch({ season: k }, { replace: true, preventScrollReset: true });
  const [part, setPart] = useState('runs');
  const narrow = useNarrow();
  if (error) return <p className="notice">Seasons didn’t load. Refresh to try again.</p>;
  if (!data) return <p className="loading">Loading seasons…</p>;
  const seasons = completeSeasons(comp, data);
  const season = seasons.find((s) => s.key === key) || seasons[0];
  if (!season) return <p className="muted">No seasons yet.</p>;
  const at = seasons.indexOf(season);
  const head = (cols) => <thead><tr><th className="text stick">Player</th>{cols.map((c) => <th key={c} className="num">{c}</th>)}</tr></thead>;
  const row = (p, cells) => <tr key={p.id}><td className="text stick"><PlayerLink id={p.id} name={narrow ? initialName(p.n) : p.n} /></td>{cells.map((c, i) => <td key={i} className={`num${i === 0 ? ' sorted' : ''}`}>{c}</td>)}</tr>;
  return (
    <div className="seasons">
      <div className="season-top">
        <div className="season-step">
          <Step to={seasons[at + 1]} label="Season before" d="M12.5 4l-6 6 6 6" onClick={setKey} />
          <select aria-label="Season" value={season.key} onChange={(e) => setKey(e.target.value)}>{data.map((s) => { const whole = seasons.includes(s); return <option key={s.key} value={s.key} disabled={!whole}>{s.key}{whole ? '' : ' (incomplete)'}</option>; })}</select>
          <Step to={seasons[at - 1]} label="Season after" d="M7.5 4l6 6-6 6" onClick={setKey} />
        </div>
        <p>{season.champion ? <><span className="muted">Champions</span> <b>{season.champion}</b></> : <span className="muted">{num(season.matches)} matches played</span>}</p>
        <Seg label="Runs or wickets" value={part} options={[['runs', 'Most runs'], ['wickets', 'Most wickets']]} onChange={setPart} />
      </div>
      <div className={`season-grid show-${part}`}>
        <section className="s-runs">
          <h3>Most runs</h3>
          <div className="table-wrap"><table className="data compact">{head(['Runs', 'Inn', 'HS', 'Avg', 'SR'])}<tbody>{season.runs.map((p) => row(p, [num(p.r), p.inn, p.hs, dec(p.avg), dec(p.sr)]))}</tbody></table></div>
        </section>
        <section className="s-wickets">
          <h3>Most wickets</h3>
          <div className="table-wrap"><table className="data compact">{head(['Wkts', comp.ballsOnly ? 'Balls' : 'Overs', 'Avg', 'Econ'])}<tbody>{season.wickets.map((p) => row(p, [p.wk, overs(p.balls, comp.ballsOnly), dec(p.avg), dec(p.econ)]))}</tbody></table></div>
        </section>
      </div>
    </div>
  );
}

function CompResults({ comp }) {
  const { data, error } = useData(`comp/${comp.id}/results.json`);
  const [n, setN] = useState(18);
  if (error) return <p className="notice">Results didn’t load. Refresh to try again.</p>;
  if (!data) return <p className="loading">Loading results…</p>;
  return (
    <>
      <ul className="res-list">{data.slice(0, n).map((m) => <ResultItem key={m.id} m={m} showComp={false} showSeries={false} showDate />)}</ul>
      {data.length > n && <button type="button" className="rec-all" onClick={() => setN(n + 18)}>Show more results</button>}
    </>
  );
}

// Men, women or leagues, then the competition. One tap each, and you stay on the same tab.
const SIDES = [['Men\'s internationals', 'Men'], ['Women\'s internationals', 'Women'], ['Leagues', 'Leagues']];
function Switch({ comp, tab }) {
  const { competitions } = useMeta();
  const strip = useRef(null);
  const { search } = useLocation();
  // The sort and the team come along; the table ignores what the next competition doesn't have.
  const kept = new URLSearchParams([...new URLSearchParams(search)].filter(([k]) => (PLAYER_TABS.includes(tab) ? ['sort', 'up', 'team'] : tab === 'records' ? ['list'] : []).includes(k))).toString();
  const to = (c) => `/stats/${c.id}${tab === 'overview' || !statsTabs(c).some(([t]) => t === tab) ? '' : `/${tab}${kept && `?${kept}`}`}`;
  const inSide = (g) => competitions.filter((c) => c.group === g);
  // Men's ODIs to women's ODIs, not to women's Tests.
  const twin = (g) => inSide(g).find((c) => c.format === comp.format) || inSide(g)[0];
  useEffect(() => {
    const box = strip.current;
    const on = box && box.querySelector('.on');
    if (on) box.scrollLeft = on.offsetLeft - (box.clientWidth - on.offsetWidth) / 2;
  }, [comp.id]);
  return (
    <nav className="comp-switch" aria-label="Choose a competition">
      <div className="cs-sides">{SIDES.filter(([g]) => inSide(g).length).map(([g, l]) => <Link key={g} to={to(comp.group === g ? comp : twin(g))} className={comp.group === g ? 'on' : ''} aria-current={comp.group === g || undefined}>{l}</Link>)}</div>
      <div className="cs-comps" ref={strip}>{inSide(comp.group).map((c) => <Link key={c.id} to={to(c)} title={c.name} className={c.id === comp.id ? 'on' : ''} aria-current={c.id === comp.id || undefined}>{c.short}</Link>)}</div>
    </nav>
  );
}

export default function Stats() {
  const meta = useMeta();
  const params = useParams();
  const comp = useComp(params.comp);
  const tab = params.tab || 'overview';
  const tabs = comp ? statsTabs(comp) : [];
  const known = tabs.some(([t]) => t === tab);
  useSeo(comp && known ? statsSeo(comp, tab) : null);
  const tabsRef = useTabScroll(`${comp && comp.id}/${tab}`);

  if (!comp) return <Navigate to={`/stats/${meta.competitions[0].id}`} replace />;
  if (tab === 'alltime') return <Navigate to={`/stats/${comp.id}/batting`} replace />; // old address
  if (!known) return <Navigate to={`/stats/${comp.id}`} replace />;
  const player = PLAYER_TABS.includes(tab);
  const links = [['', 'Leaders', tab === 'overview'], ['/batting', 'Players', player], ...tabs.filter(([t]) => t !== 'overview' && !PLAYER_TABS.includes(t)).map(([t, l]) => [`/${t}`, l, t === tab])];

  return (
    <div className="page stats-page">
      <header className="stats-band">
        <Switch comp={comp} tab={tab} />
        <div className={`sb-title${isComplete(comp) ? '' : ' said'}`}>
          <h1>{comp.name}</h1>
          {isComplete(comp) && <p>{num(comp.matches)} matches since {comp.from.slice(0, 4)}</p>}
        </div>
      </header>
      <nav className="tabs" ref={tabsRef} aria-label={`${comp.name} sections`}>
        {links.map(([to, label, on]) => <NavLink key={label} to={`/stats/${comp.id}${to}`} className={on ? 'active' : ''} aria-current={on ? 'page' : undefined} end>{label}</NavLink>)}
      </nav>
      <div className="tab-body" key={comp.id}>
        {tab === 'overview' && <StatsOverview comp={comp} />}
        {player && <StatsTable key={tab} comp={comp} view={tab} />}
        {tab === 'records' && <Records comp={comp} />}
        {tab === 'teams' && <Teams comp={comp} />}
        {tab === 'seasons' && <Seasons comp={comp} />}
        {tab === 'results' && <CompResults comp={comp} />}
      </div>
    </div>
  );
}
