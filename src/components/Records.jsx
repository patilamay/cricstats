import { useState } from 'react';
import { Link } from 'react-router-dom';
import { date, dec, num } from '../format.js';
import { playerRecords } from '../records.js';
import { compWord } from '../lists.js';
import { Team } from './Bits.jsx';

const FEW = 5;
const fig = (x, bowl) => (bowl ? `${x.v}/${x.runs}` : `${x.v}${x.no ? '*' : ''}`);

// The player's top five and their figures against each team. log: every innings, or undefined when some may be missing (then nothing shows).
export default function Records({ comp, bowl, log }) {
  const [all, setAll] = useState(false);
  const r = log && playerRecords(log, bowl);
  if (!r) return null;
  return (
    <section className="player-section records" aria-labelledby="p-records">
      <h2 id="p-records">{compWord(comp)} {bowl ? 'bowling' : 'batting'} records</h2>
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
    </section>
  );
}
