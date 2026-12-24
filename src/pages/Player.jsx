import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMeta } from '../App.jsx';
import { playerShard, useData } from '../data.js';
import { date, dec, num, overs } from '../format.js';
import { NOT_FOUND, playerSeo, playerTotals } from '../seo.js';
import { useSeo } from '../useSeo.js';
import CareerChart, { ChartFilters, compWord, LastTen, NoCareerChart } from '../components/CareerChart.jsx';
import { teamColours } from '../teamColours.js';
import { firstChoice, playerTeams } from '../playerTeams.js';
import { Teams } from '../components/Bits.jsx';
import Shirt from '../components/Shirt.jsx';
import Avatar, { commonsPage } from '../components/Avatar.jsx';

// Keyed by player, so the chart and table choices start fresh for each one.
export default function Player() {
  const { id } = useParams();
  return <PlayerPage key={id} id={id} />;
}

// Photo, name, teams and totals. The full team list opens in a row of its own below them, so the photo and numbers never move or resize.
function Head({ p, teams, totals }) {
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
  const [detail, setDetail] = useState(null);
  const [picked, setPicked] = useState(null);
  const [type, setType] = useState(null);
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
  const whole = comps.filter((c) => !career[c.id] || career[c.id].src === 'c'); // every match has full data
  const batting = whole.filter((c) => p.comps[c.id].b);
  const bowling = whole.filter((c) => p.comps[c.id].w);
  const fielding = whole.filter((c) => p.comps[c.id].f);
  const { matches, runs: totalRuns, wickets: totalWkts, catches: totalCt } = playerTotals(p);
  const wikiUrl = p.wiki ? `https://en.wikipedia.org/wiki/${encodeURIComponent(p.wiki.replace(/ /g, '_'))}` : null;
  const allBalls = careerComps.every((c) => career[c.id].src === 'c');

  const bowler = totalWkts * 20 > totalRuns;
  // Charts: one tournament at a time. `last` holds the newest ten innings of each; `log` every innings, where we have them all.
  const { log = {}, last = {}, few = [] } = form || {};
  const known = (c) => !!log[c.id] || few.includes(c.id);
  const choices = meta.competitions.filter((c) => last[c.id]);
  const inns = (c) => ((p.comps[c.id].b || {}).inn || 0) + ((p.comps[c.id].w || {}).inn || 0);
  const comp = choices.find((c) => c.id === picked) || firstChoice(choices, inns, (c) => !!log[c.id]);
  const types = comp ? [[false, 'Batting', 'bat'], [true, 'Bowling', 'bowl']].filter(([, , k]) => last[comp.id][k]) : [];
  const wanted = type == null ? bowler : type;
  const bowl = types.some(([v]) => v === wanted) ? wanted : types.length > 0 && types[0][0];
  const parts = [['bat', 'Batting', batting], ['bowl', 'Bowling', bowling], ['fld', 'Fielding', fielding]].filter(([, , l]) => l.length > 0);
  const follow = (comp ? bowl : bowler) ? 'bowl' : 'bat'; // the tables follow the Type filter until another tab is picked
  const part = [detail, follow].find((k) => parts.some(([x]) => x === k)) || (parts.length ? parts[0][0] : null);
  const on = (c) => (comp && c.id === comp.id ? { className: 'row-on' } : {});
  // Matches follow the filters too: the newest ten in the chosen tournament.
  const matchRows = comp ? last[comp.id].m : p.recent || [];

  return (
    <div className="page player-page">
      <Head p={p} teams={teams} totals={[['Matches', matches], ['Runs', totalRuns], ['Wickets', totalWkts], ['Catches', totalCt]].filter(([, v]) => v > 0)} />

      {wantForm && !form && !formError && <p className="loading cc-card cc-wait">Loading charts…</p>}
      {comp && (
        <>
          <ChartFilters comps={choices} comp={comp} onComp={setPicked} bowl={bowl} onBowl={(v) => { setType(v); setDetail(null); }} types={types} />
          <LastTen entries={last[comp.id][bowl ? 'bowl' : 'bat']} comp={comp} bowl={bowl} whole={known(comp)} />
          {log[comp.id] ? <CareerChart entries={log[comp.id]} comp={comp} bowl={bowl} /> : !known(comp) && <NoCareerChart comp={comp} />}
        </>
      )}

      {careerComps.length > 0 && (
        <section className="player-section" aria-labelledby="p-career">
          <h2 id="p-career">International career</h2>
          <p className="section-note">{p.wiki ? 'Complete career figures' : 'From every match we have, though a few may be missing'}{allBalls && p.wiki ? ', from ball-by-ball data.' : '.'}{!allBalls && wikiUrl && <> Older matches from <a href={wikiUrl}>Wikipedia</a>, newer ones from ball-by-ball data.</>}</p>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th className="text stick" scope="col">Format</th>
                  <th className="num" scope="col" title="Matches">M</th><th className="num" scope="col">Runs</th>
                  <th className="num" scope="col" title="Batting average">Avg</th><th className="num" scope="col">100</th>
                  <th className="num" scope="col">50</th><th className="num" scope="col" title="Highest score">HS</th>
                  <th className="num" scope="col">Wkts</th><th className="num" scope="col" title="Bowling average">Bowl avg</th>
                  <th className="num" scope="col" title="Economy">Econ</th><th className="num" scope="col" title="Best bowling in an innings">BBI</th>
                  <th className="num" scope="col" title="Catches/stumpings">Ct/St</th>
                </tr>
              </thead>
              <tbody>
                {careerComps.map((c) => {
                  const r = career[c.id];
                  return (
                    <tr key={c.id} {...on(c)}>
                      <td className="text stick"><Link to={`/stats/${c.id}/batting`}>{c.name}</Link></td>
                      <td className="num">{r.m}</td><td className="num strong">{num(r.r)}</td><td className="num">{dec(r.avg)}</td>
                      <td className="num">{r.c100}</td><td className="num">{r.c50}</td><td className="num">{r.hs == null ? '–' : `${r.hs}${r.hsNo ? '*' : ''}`}</td>
                      <td className="num strong">{r.wk}</td><td className="num">{dec(r.bavg)}</td><td className="num">{dec(r.econ)}</td>
                      <td className="num">{r.bbi || '–'}</td><td className="num">{r.ct}/{r.st}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}


      {parts.length > 0 && (
        <div className="detail-head">
          <h2>By competition</h2>
          <div className="seg" role="group" aria-label="Show">{parts.map(([k, l]) => <button key={k} type="button" className={k === part ? 'on' : ''} aria-pressed={k === part} onClick={() => setDetail(k)}>{l}</button>)}</div>
        </div>
      )}
      {part === 'bat' && (
        <section className="player-section" aria-label="Batting by competition">
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th className="text stick" scope="col">Competition</th>
                  <th className="num" scope="col" title="Matches">M</th><th className="num" scope="col" title="Innings">Inn</th>
                  <th className="num" scope="col" title="Not outs">NO</th><th className="num" scope="col">Runs</th>
                  <th className="num" scope="col" title="Highest score">HS</th><th className="num" scope="col" title="Average">Avg</th>
                  <th className="num" scope="col" title="Strike rate">SR</th><th className="num" scope="col">100</th>
                  <th className="num" scope="col">50</th><th className="num" scope="col">4s</th><th className="num" scope="col">6s</th>
                </tr>
              </thead>
              <tbody>
                {batting.map((c) => {
                  const s = p.comps[c.id];
                  const b = s.b;
                  return (
                    <tr key={c.id} {...on(c)}>
                      <td className="text stick"><Link to={`/stats/${c.id}`}>{c.name}</Link></td>
                      <td className="num">{s.m}</td><td className="num">{b.inn}</td><td className="num">{b.no}</td>
                      <td className="num strong">{num(b.r)}</td><td className="num">{b.hs}{b.hsNo ? '*' : ''}</td>
                      <td className="num">{dec(b.avg)}</td><td className="num">{dec(b.sr)}</td>
                      <td className="num">{b.c100}</td><td className="num">{b.c50}</td><td className="num">{b.f4}</td><td className="num">{b.s6}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {part === 'bowl' && (
        <section className="player-section" aria-label="Bowling by competition">
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th className="text stick" scope="col">Competition</th>
                  <th className="num" scope="col" title="Innings">Inn</th><th className="num" scope="col">Overs</th>
                  <th className="num" scope="col" title="Maidens">Mdns</th><th className="num" scope="col">Runs</th>
                  <th className="num" scope="col">Wkts</th><th className="num" scope="col" title="Best bowling in an innings">BBI</th>
                  <th className="num" scope="col" title="Average">Avg</th><th className="num" scope="col" title="Economy">Econ</th>
                  <th className="num" scope="col" title="Strike rate">SR</th><th className="num" scope="col">5w</th>
                </tr>
              </thead>
              <tbody>
                {bowling.map((c) => {
                  const w = p.comps[c.id].w;
                  return (
                    <tr key={c.id} {...on(c)}>
                      <td className="text stick"><Link to={`/stats/${c.id}/bowling`}>{c.name}</Link></td>
                      <td className="num">{w.inn}</td><td className="num">{overs(w.balls, c.ballsOnly)}</td>
                      <td className="num">{w.md}</td><td className="num">{num(w.r)}</td><td className="num strong">{w.wk}</td>
                      <td className="num">{w.bbi || '–'}</td><td className="num">{dec(w.avg)}</td><td className="num">{dec(w.econ)}</td>
                      <td className="num">{dec(w.sr, 1)}</td><td className="num">{w.w5}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {part === 'fld' && (
        <section className="player-section" aria-label="Fielding by competition">
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th className="text" scope="col">Competition</th><th className="num" scope="col">Catches</th><th className="num" scope="col">Stumpings</th><th className="num" scope="col">Run outs</th></tr></thead>
              <tbody>
                {fielding.map((c) => {
                  const f = p.comps[c.id].f;
                  return <tr key={c.id} {...on(c)}><td className="text">{c.name}</td><td className="num">{f.ct}</td><td className="num">{f.st}</td><td className="num">{f.ro}</td></tr>;
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {matchRows.length > 0 && (
        <section className="player-section" aria-labelledby="p-recent">
          <h2 id="p-recent">{comp ? `Last ${matchRows.length} ${compWord(comp)} matches${known(comp) ? '' : ' we have'}` : 'Recent matches'}</h2>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th className="text" scope="col">Date</th>{!comp && <th className="text" scope="col">Competition</th>}<th className="text" scope="col">Opponent</th><th className="num" scope="col">Batting</th><th className="num" scope="col">Bowling</th><th className="text" scope="col"><span className="visually-hidden">Scorecard</span></th></tr></thead>
              <tbody>
                {matchRows.map((r) => (
                  <tr key={r.mid}>
                    <td className="text nowrap">{date(r.d)}</td>
                    {!comp && <td className="text">{compById[r.c] ? compById[r.c].name : r.c}</td>}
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
