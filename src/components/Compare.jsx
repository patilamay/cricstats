import { useState } from 'react';
import { Link } from 'react-router-dom';
import { playerShard, useData } from '../data.js';
import { figures } from '../careerRows.js';
import { compareRows } from '../compareRows.js';
import { teamColours } from '../teamColours.js';
import Avatar from './Avatar.jsx';
import { Team } from './Bits.jsx';
import { cell } from './CareerTables.jsx';
import PlayerSearch from './PlayerSearch.jsx';
import Shirt from './Shirt.jsx';

const name = (x) => x.fn || x.n;

function Side({ p, team, to, children }) {
  return (
    <div className="vs-side">
      <div className="kit-photo"><Avatar photo={p.photo && p.photo.f} size="lg"><Shirt name={name(p)} short={p.n} team={team} /></Avatar></div>
      <div className="vs-trim" aria-hidden="true">{teamColours(team).map((c, i) => <span key={i} style={{ background: c }} />)}</div>
      <div className="vs-name">
        <h3>{to ? <Link to={to}>{name(p)}</Link> : name(p)}</h3>
        {team && <p><Team name={team} /></p>}
        {children}
      </div>
    </div>
  );
}

// Two players side by side in the competition the filters are on. other: the second player's id, or null while choosing.
// comps: every competition the first player has figures in. teamOf(player): the side to dress them in.
export default function Compare({ id, p, other, comp, comps, teamOf, onChoose, onClose, filters }) {
  const { data, error } = useData(other ? `players/${playerShard(other)}.json` : null);
  const [changing, setChanging] = useState(false);
  const q = data && data[other];
  const both = q && [p, q];
  const none = both && both.filter((x) => !figures(x, comp.id, 'bat'));
  const shared = both && comps.some((c) => both.every((x) => figures(x, c.id, 'bat')));
  const picking = !other || changing || (other && !q && (error || data));
  const pick = (x) => { if (x === id) return; setChanging(false); onChoose(x); };
  return (
    <section className="cc-card compare" aria-labelledby="p-compare">
      <div className="cc-head"><h2 id="p-compare">{q ? `${comp.name} compared` : 'Compare players'}</h2><button type="button" className="compare-x" onClick={onClose}>Close</button></div>
      {both && (
        <div className="vs">
          <Side p={p} team={teamOf(p)} />
          <Side p={q} team={teamOf(q)} to={`/player/${other}`}>
            <button type="button" className="kit-more" aria-expanded={changing} onClick={() => setChanging(!changing)}>{changing ? 'Cancel' : 'Change'}{!changing && <span className="visually-hidden"> {name(q)}</span>}</button>
          </Side>
        </div>
      )}
      {other && !q && <p className="muted">{error || data ? 'That player could not be loaded.' : 'Loading player…'}</p>}
      {picking && <div className="compare-pick"><PlayerSearch onChoose={pick} placeholder="Type a player’s name" label="Player to compare with" autoFocus /></div>}
      {both && shared && filters}
      {both && !none.length && (
        <table className="compare-table">
          <caption className="visually-hidden">{name(p)} and {name(q)}, {comp.name}</caption>
          <thead className="visually-hidden"><tr><th scope="col">{name(p)}</th><td /><th scope="col">{name(q)}</th></tr></thead>
          {compareRows((i, part) => figures(both[i], comp.id, part)).map(({ title, rows, a, b }) => (
            <tbody key={title}>
              <tr className="vs-group"><th colSpan="3" scope="rowgroup">{title}</th></tr>
              {rows.map(({ key, label, low, lead, bars }) => (
                <tr key={key}>
                  <td className={lead > 0 ? 'win' : undefined}>{cell(key, a, comp)}{lead > 0 && <span className="visually-hidden"> (better)</span>}<i aria-hidden="true" style={{ width: `${bars[0] * 100}%` }} /></td>
                  <th scope="row">{label}{low && <small>lower is better</small>}</th>
                  <td className={lead < 0 ? 'win' : undefined}>{cell(key, b, comp)}{lead < 0 && <span className="visually-hidden"> (better)</span>}<i aria-hidden="true" style={{ width: `${bars[1] * 100}%` }} /></td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      )}
      {both && none.length > 0 && <p className="muted">{shared ? `${none.map(name).join(' and ')} ${none.length > 1 ? 'have' : 'has'} no ${comp.name} figures. Pick another format or league above.` : `${name(p)} and ${name(q)} have no competition in common, so there’s nothing to compare.`}</p>}
    </section>
  );
}
