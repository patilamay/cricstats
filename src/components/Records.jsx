import { useState } from 'react';
import { Link } from 'react-router-dom';
import { date, dec, num } from '../format.js';
import { playerRecords } from '../records.js';
import { LISTS, compWord, listLink } from '../lists.js';
import { Team } from './Bits.jsx';

const WHAT = { bat: ['r', 'c100', 'c50', 'ct'], bowl: ['wk', 'w5', 'ct'] };
const FEW = 5;
const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;
const fig = (x, bowl) => (bowl ? `${x.v}/${x.runs}` : `${x.v}${x.no ? '*' : ''}`);

// log: every innings, or undefined when some may be missing (then only the all-time places show). rank: see pipeline/ranks.js.
export default function Records({ id, comp, bowl, log, rank = {} }) {
  const [all, setAll] = useState(false);
  const word = compWord(comp);
  const r = log && playerRecords(log, bowl);
  const places = WHAT[bowl ? 'bowl' : 'bat'].filter((k) => rank[k]);
  if (!r && !places.length) return null;
  const unit = bowl ? 'wickets' : 'runs';
  const s = r && r.streak;
  return (
    <section className="player-section records" aria-labelledby="p-records">
      <h2 id="p-records">{word} {bowl ? 'bowling' : 'batting'} records</h2>
      {places.length > 0 && (
        <ul className="rec-places" aria-label={`All-time ${word} places`}>
          {places.map((k) => <li key={k}><Link to={listLink(comp, k, id)}><span>{rank[k] === 1 ? <b>Most</b> : <><b>{nth(rank[k])}</b> most</>} {word} {LISTS[k][1]} ever</span><small>See the full list</small></Link></li>)}
        </ul>
      )}
      {r && (
        <>
          <dl className="rec-tiles">
            <div><dt>Best year</dt><dd><b>{num(r.year.v)}</b><span>{unit} in {r.year.name}, from {r.year.inn} innings</span></dd></div>
            <div><dt>Favourite opponent</dt><dd><b>{num(r.teams[0].v)}</b><span>{unit} v {r.teams[0].name}</span></dd></div>
            {r.bestAvg && <div><dt>Best average v a team</dt><dd><b>{dec(r.bestAvg.avg)}</b><span>v {r.bestAvg.name}, {r.bestAvg.inn} innings</span></dd></div>}
            {s.length > 1 && <div><dt>{bowl ? 'Longest run with a wicket' : 'Fifties in a row'}</dt><dd><b>{s.length}</b><span>innings, {date(s[0].d)} to {date(s[s.length - 1].d)}</span></dd></div>}
          </dl>
          <h3>{bowl ? 'Best figures' : 'Highest scores'}</h3>
          <ol className="rec-top">{r.top.map((x, i) => <li key={`${x.mid}-${i}`}><Link to={`/match/${x.mid}`}><b>{fig(x, bowl)}</b><span>v {x.vs}</span><span>{date(x.d)}</span></Link></li>)}</ol>
          <h3>Against each team</h3>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th className="text stick" scope="col">Opponent</th><th className="num" scope="col" title="Innings">Inn</th><th className="num" scope="col">{bowl ? 'Wkts' : 'Runs'}</th><th className="num" scope="col" title={bowl ? 'Best figures' : 'Highest score'}>{bowl ? 'Best' : 'HS'}</th><th className="num" scope="col" title="Average">Avg</th><th className="num" scope="col" title={bowl ? 'Economy' : 'Strike rate'}>{bowl ? 'Econ' : 'SR'}</th><th className="num" scope="col">{bowl ? '5w' : '100'}</th>{!bowl && <th className="num" scope="col">50</th>}</tr></thead>
              <tbody>{(all ? r.teams : r.teams.slice(0, FEW)).map((t) => <tr key={t.name}><td className="text stick"><Team name={t.name} /></td><td className="num">{t.inn}</td><td className="num strong">{num(t.v)}</td><td className="num">{fig(t.top, bowl)}</td><td className="num">{dec(t.avg)}</td><td className="num">{dec(t.rate)}</td><td className="num">{t.big}</td>{!bowl && <td className="num">{t.fifties}</td>}</tr>)}</tbody>
            </table>
          </div>
          {r.teams.length > FEW && <button type="button" className="rec-all" aria-expanded={all} onClick={() => setAll(!all)}>{all ? `Show top ${FEW}` : `Show all ${r.teams.length} teams`}</button>}
        </>
      )}
      {!r && <p className="section-note">Records by year and opponent need every innings, and we may be missing some.</p>}
    </section>
  );
}
