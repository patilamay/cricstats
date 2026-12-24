import { Link } from 'react-router-dom';
import { playerShard, useData } from '../data.js';
import { figures } from '../careerRows.js';
import { cell } from './CareerTables.jsx';
import PlayerSearch from './PlayerSearch.jsx';

// [key, label, which way is better: 1 more, -1 fewer, 0 neither]
const ROWS = {
  Batting: ['bat', [['m', 'Matches', 0], ['r', 'Runs', 1], ['hs', 'Highest score', 1], ['avg', 'Average', 1], ['sr', 'Strike rate', 1], ['c100', 'Hundreds', 1], ['c50', 'Fifties', 1]]],
  Bowling: ['bowl', [['wk', 'Wickets', 1], ['bbi', 'Best bowling', 0], ['avg', 'Average', -1], ['econ', 'Economy', -1], ['w5', 'Five-wicket hauls', 1]]],
  Fielding: ['bat', [['ct', 'Catches', 1], ['st', 'Stumpings', 1]]],
};

// Two players side by side in the competition the filters are on. other: the second player's id, or null while choosing.
export default function Compare({ id, p, other, comp, onChoose, onClose, filters }) {
  const { data, error } = useData(other ? `players/${playerShard(other)}.json` : null);
  const q = data && data[other];
  const name = (x) => x.fn || x.n;
  const both = q && [p, q];
  const none = both && both.filter((x) => !figures(x, comp.id, 'bat'));
  return (
    <section className="cc-card compare" aria-labelledby="p-compare">
      <div className="cc-head"><h2 id="p-compare">{q ? `${comp.name} compared` : 'Compare players'}</h2><button type="button" className="compare-x" onClick={onClose}>Close</button></div>
      {both && filters}
      {both && (
        <table className="compare-table">
          <thead><tr><th scope="col">{name(p)}</th><td /><th scope="col"><Link to={`/player/${other}`}>{name(q)}</Link></th></tr></thead>
          {Object.entries(ROWS).map(([title, [part, rows]]) => {
            const [a, b] = both.map((x) => figures(x, comp.id, part) || {});
            const list = rows.filter(([k]) => (a[k] != null || b[k] != null) && !(k === 'st' && !a.st && !b.st));
            if (!list.length || (title === 'Bowling' && !a.wk && !b.wk)) return null;
            return (
              <tbody key={title}>
                <tr><th colSpan="3" scope="rowgroup">{title}</th></tr>
                {list.map(([k, label, way]) => {
                  const fair = way > 0 || (a.wk >= 10 && b.wk >= 10); // an average or economy from a few overs beats nobody
                  const lead = way && fair && a[k] != null && b[k] != null ? Math.sign((a[k] - b[k]) * way) : 0;
                  return <tr key={k}><td className={lead > 0 ? 'win' : undefined}>{cell(k, a, comp)}</td><th scope="row">{label}</th><td className={lead < 0 ? 'win' : undefined}>{cell(k, b, comp)}</td></tr>;
                })}
              </tbody>
            );
          })}
        </table>
      )}
      {both && none.length > 0 && <p className="muted">{none.map(name).join(' and ')} {none.length > 1 ? 'have' : 'has'} no {comp.name} figures. Pick another above.</p>}
      {other && !q && <p className="muted">{error || data ? 'That player could not be loaded.' : 'Loading player…'}</p>}
      <div className="compare-pick"><PlayerSearch onChoose={(x) => x !== id && onChoose(x)} placeholder={q ? 'Compare with someone else' : 'Type a player’s name'} label="Player to compare with" autoFocus={!other} /></div>
    </section>
  );
}
