import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useMeta } from '../App.jsx';
import { playerShard, useData } from '../data.js';
import { date, num } from '../format.js';
import { NOT_FOUND, playerSeo, playerTotals } from '../seo.js';
import { useSeo } from '../useSeo.js';
import CareerChart, { ChartFilters, LastTen, NoCareerChart, TooFew, TypeFilter } from '../components/CareerChart.jsx';
import { teamColours } from '../teamColours.js';
import { firstChoice, playerTeams } from '../playerTeams.js';
import { Teams } from '../components/Bits.jsx';
import { careerTables } from '../careerRows.js';
import CareerTables from '../components/CareerTables.jsx';
import Compare from '../components/Compare.jsx';
import Claims from '../components/Claims.jsx';
import { careerFigures } from '../claims.js';
import Records from '../components/Records.jsx';
import Shirt from '../components/Shirt.jsx';
import Avatar, { commonsPage } from '../components/Avatar.jsx';

// Keyed by player, so the chart and table choices start fresh for each one.
export default function Player() {
  const { id } = useParams();
  return <PlayerPage key={id} id={id} />;
}

// Photo, name, teams and totals. The full team list opens in a row of its own below them, so the photo and numbers never move or resize.
function Head({ p, teams, totals, onCompare }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="kit-head">
      <div className="kit-photo"><Avatar photo={p.photo && p.photo.f} size="lg"><Shirt name={p.fn || p.n} short={p.n} team={teams.all[0]} /></Avatar></div>
      <div className="kit-trim" aria-hidden="true">{teamColours(teams.all[0]).map((c, i) => <span key={i} style={{ background: c }} />)}</div>
      <div className="kit-body">
        <h1>{p.fn || p.n}</h1>
        <p className="kit-teams"><Teams list={teams.shown} />{teams.more > 0 && <> <button type="button" className="kit-more" aria-expanded={open} aria-controls="kit-all" onClick={() => setOpen(!open)}>{open ? 'Less' : `+${teams.more} more`}<span className="visually-hidden"> teams</span></button></>}</p>
        <dl className="kit-totals">
          {totals.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{num(v)}</dd></div>)}
        </dl>
        {onCompare && <p className="kit-act"><button type="button" className="kit-more" onClick={onCompare}>Compare with another player</button></p>}
      </div>
      {teams.more > 0 && (
        <dl className="kit-all" id="kit-all" hidden={!open}>
          {teams.groups.map((g) => <div key={g.name}><dt>{g.name}</dt><dd><Teams list={g.teams} /></dd></div>)}
        </dl>
      )}
    </header>
  );
}

function PlayerPage({ id }) {
  const [picked, setPicked] = useState(null);
  const [type, setType] = useState(null);
  const [params, setParams] = useSearchParams();
  const [comparing, setComparing] = useState(false);
  const vs = params.get('vs'); // the player to compare with, in the address so a comparison can be shared
  const compareWith = (x) => setParams(x ? { vs: x } : {}, { replace: true, preventScrollReset: true });
  const meta = useMeta();
  const { data, error } = useData(`players/${playerShard(id)}.json`);
  const wantForm = !!(data && data[id] && data[id].form);
  const { data: form, error: formError } = useData(wantForm ? `form/${id}.json` : null);
  useSeo(data && (data[id] ? playerSeo(id, data[id], meta.competitions) : NOT_FOUND));

  if (error) return <div className="page"><p className="notice">This player could not be loaded. <Link to="/players">Search for a player</Link></p></div>;
  if (!data) return <div className="page"><p className="loading">Loading player…</p></div>;
  const p = data[id];
  if (!p) return <div className="page"><h1>Player not found</h1><p>There is no player with this ID. <Link to="/players">Search for a player</Link></p></div>;

  const comps = meta.competitions.filter((c) => p.comps[c.id]);
  const compById = Object.fromEntries(meta.competitions.map((c) => [c.id, c]));
  const career = p.career || {};
  const careerComps = meta.competitions.filter((c) => career[c.id]);
  const teams = playerTeams({ country: p.country, comps, of: (c) => p.comps[c].t, games: p.tm });
  const teamOf = (x) => playerTeams({ country: x.country, comps: meta.competitions.filter((c) => x.comps[c.id]), of: (c) => x.comps[c].t, games: x.tm }).all[0];
  const { matches, runs: totalRuns, wickets: totalWkts, catches: totalCt } = playerTotals(p);
  const wikiUrl = p.wiki ? `https://en.wikipedia.org/wiki/${encodeURIComponent(p.wiki.replace(/ /g, '_'))}` : null;
  const allBalls = careerComps.every((c) => career[c.id].src === 'c');

  const bowler = totalWkts * 20 > totalRuns;
  // Type drives the whole page; the competition filters drive what is below them.
  const types = [[false, 'Batting', 'bat'], [true, 'Bowling', 'bowl']].filter(([, , k]) => careerTables(p, meta.competitions, k).length);
  const wanted = type == null ? bowler : type;
  const bowl = types.some(([v]) => v === wanted) ? wanted : types.length > 0 && types[0][0];
  const kind = bowl ? 'bowl' : 'bat';
  const choices = meta.competitions.filter((c) => career[c.id] || p.comps[c.id]);
  const charted = Array.isArray(p.form) ? choices.filter((c) => p.form.includes(c.id)) : [];
  const inns = (c) => { const s = p.comps[c.id]; return s ? ((s.b || {}).inn || 0) + ((s.w || {}).inn || 0) : career[c.id].m; };
  const comp = choices.find((c) => c.id === picked) || firstChoice(charted.length ? charted : choices, inns, (c) => !!p.wiki && (career[c.id] || {}).src === 'c');
  // `last` holds the newest ten innings of each competition; `log` every innings, where we have them all.
  const { log = {}, last = {}, few = [] } = form || {};
  const known = (c) => !!log[c.id] || few.includes(c.id);
  const recent = last[comp.id] || null;
  // Players without charts get their latest matches instead.
  const matchRows = wantForm && !formError ? [] : p.recent || [];

  const filters = <ChartFilters comps={choices} comp={comp} onComp={setPicked} />;

  return (
    <div className="page player-page">
      <Head p={p} teams={teams} totals={[['Matches', matches], ['Runs', totalRuns], ['Wickets', totalWkts], ['Catches', totalCt]].filter(([, v]) => v > 0)} onCompare={vs || comparing ? null : () => setComparing(true)} />

      {(comparing || vs) && <Compare id={id} p={p} other={vs} comp={comp} comps={choices} teamOf={teamOf} onChoose={compareWith} onClose={() => { setComparing(false); compareWith(null); }} filters={filters} />}
      <TypeFilter bowl={bowl} onBowl={setType} types={types} />

      <CareerTables p={p} competitions={meta.competitions} part={kind}
        note={careerComps.length > 0 && <p className="section-note">{p.wiki ? 'Complete career figures' : 'From every match we have, though a few may be missing'}{allBalls && p.wiki ? ', from ball-by-ball data.' : '.'}{!allBalls && wikiUrl && <> Older matches from <a href={wikiUrl}>Wikipedia</a>, newer ones from ball-by-ball data.</>}</p>} />

      {(wantForm || p.rank || p.feats) && filters}
      {wantForm && !form && !formError ? <p className="loading cc-card cc-wait">Loading records and charts…</p> : (
        <>
          {recent && recent[kind] && <LastTen entries={recent[kind]} comp={comp} bowl={bowl} whole={known(comp)} />}
          {form && !(recent && recent[kind]) && <TooFew comp={comp} bowl={bowl} />}
          <Claims id={id} comp={comp} v={careerFigures(p, comp.id)} rank={(p.rank || {})[comp.id]} feats={[...((p.feats || {})[comp.id] || []), ...((comp.group !== 'Leagues' && (p.feats || {}).intl) || [])]} log={log[comp.id]} />
          <Records comp={comp} bowl={bowl} log={log[comp.id]} />
          {recent && recent[kind] && (log[comp.id] ? <CareerChart entries={log[comp.id]} comp={comp} bowl={bowl} /> : !known(comp) && <NoCareerChart comp={comp} />)}
        </>
      )}

      {matchRows.length > 0 && (
        <section className="player-section" aria-labelledby="p-recent">
          <h2 id="p-recent">Recent matches</h2>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th className="text" scope="col">Date</th><th className="text" scope="col">Competition</th><th className="text" scope="col">Opponent</th><th className="num" scope="col">Batting</th><th className="num" scope="col">Bowling</th><th className="text" scope="col"><span className="visually-hidden">Scorecard</span></th></tr></thead>
              <tbody>
                {matchRows.map((r) => (
                  <tr key={r.mid}>
                    <td className="text nowrap">{date(r.d)}</td>
                    <td className="text">{compById[r.c] ? compById[r.c].name : r.c}</td>
                    <td className="text">{r.vs}</td>
                    <td className="num">{r.bat ? `${r.bat}${r.bf != null ? ` (${r.bf})` : ''}` : 'Did not bat'}</td>
                    <td className="num">{r.bowl || '–'}</td>
                    <td className="text"><Link to={`/match/${r.mid}`}>Scorecard</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {p.photo && (
        <p className="photo-credit">
          Photo: <a href={commonsPage(p.photo.f)} target="_blank" rel="noopener noreferrer">{p.photo.a || 'Wikimedia Commons'}</a> ({p.photo.l})
        </p>
      )}
    </div>
  );
}
