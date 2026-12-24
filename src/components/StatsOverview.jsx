import { Link } from 'react-router-dom';
import { useData } from '../data.js';
import { num } from '../format.js';
import Avatar from './Avatar.jsx';
import Shirt from './Shirt.jsx';
import { initialName } from '../shortNames.js';
import { useNarrow } from '../useNarrow.js';
import { Flag } from './Bits.jsx';

const shown = (v) => (typeof v === 'number' ? num(v) : v);

// Who leads one list. The heading opens the whole list; each name opens the player.
export function Leader({ b, comp }) {
  const [top, ...rest] = b.rows;
  const narrow = useNarrow();
  return (
    <li className="leader">
      <h3><Link to={`/stats/${comp.id}/${b.view}?sort=${b.key}`}>{b.title}</Link>{b.min && <small>{num(b.min)}+ {b.of}</small>}</h3>
      <div className="leader-top">
        <span className="pl-pic"><Avatar photo={top.ph} name={top.n} size="lg"><Shirt name={top.n} short={top.sn} team={top.t} /></Avatar></span>
        <span className="leader-who"><b className="leader-v">{shown(top.v)}</b><Link to={`/player/${top.id}`}>{top.n}</Link></span>
      </div>
      <ol>
        {rest.map((r) => <li key={r.id}><span className="leader-at">{r.at}</span><Link to={`/player/${r.id}`}>{narrow ? initialName(r.n) : r.n}</Link><span>{shown(r.v)}</span></li>)}
      </ol>
    </li>
  );
}

function Fact({ f }) {
  const body = <><span>{f.title}</span><b>{shown(f.v)}</b><span className="fact-team"><Flag name={f.team} />{f.team}</span><small>{f.opp ? `v ${f.opp}` : f.sub}</small></>;
  return <li>{f.match ? <Link to={`/match/${f.match}`}>{body}</Link> : <div>{body}</div>}</li>;
}

export default function StatsOverview({ comp }) {
  const { data, error } = useData(`comp/${comp.id}/overview.json`);
  if (error) return <p className="notice">The leaders didn’t load. Refresh to try again, or open the Players tab.</p>;
  if (!data) return <p className="loading">Loading leaders…</p>;
  return (
    <>
      <ul className="leaders-grid">{data.boards.map((b) => <Leader key={b.key} b={b} comp={comp} />)}</ul>
      {data.teams.length > 0 && <><h2 className="visually-hidden">Teams</h2><ul className="team-facts">{data.teams.map((f) => <Fact key={f.title} f={f} />)}</ul></>}
    </>
  );
}
