import { Link } from 'react-router-dom';
import { careerTables } from '../careerRows.js';
import { dec, num, overs } from '../format.js';

const TAB = { bat: 'batting', bowl: 'bowling', fld: 'fielding' };
const LABEL = { bat: 'Batting', bowl: 'Bowling', fld: 'Fielding' };

function cell(k, v, comp) {
  if (k === 'hs') return v.hs == null ? '–' : `${v.hs}${v.hsNo ? '*' : ''}`;
  if (v[k] == null) return '–';
  if (k === 'balls') return overs(v.balls, comp.ballsOnly);
  if (k === 'avg' || k === 'econ') return dec(v[k]);
  if (k === 'sr') return dec(v.sr, v.wk == null ? 2 : 1);
  return typeof v[k] === 'number' ? num(v[k]) : v[k];
}

// note: where the international figures come from. on: id of the competition the filters are on.
export default function CareerTables({ p, competitions, wanted, onPart, on, note }) {
  const all = ['bat', 'bowl', 'fld'].map((k) => [k, careerTables(p, competitions, k)]).filter(([, t]) => t.length);
  if (!all.length) return null;
  const [part, tables] = all.find(([k]) => k === wanted) || all[0];
  const strong = part === 'bat' ? 'r' : 'wk';
  return (
    <section className="player-section career-totals" aria-labelledby="p-totals">
      <div className="detail-head">
        <h2 id="p-totals">Career totals</h2>
        <div className="seg" role="group" aria-label="Show">{all.map(([k]) => <button key={k} type="button" className={k === part ? 'on' : ''} aria-pressed={k === part} onClick={() => onPart(k)}>{LABEL[k]}</button>)}</div>
      </div>
      {tables.map((t) => (
        <div key={t.title} className="career-group">
          <h3>{t.title}</h3>
          {t.title === 'International' && note}
          <div className="table-wrap">
            <table className="data" aria-label={`${t.title} ${TAB[part]}`}>
              <thead><tr><th className="text stick" scope="col">{t.title === 'International' ? 'Format' : 'League'}</th>{t.cols.map(([k, label, title]) => <th key={k} className="num" scope="col" title={title}>{label}</th>)}</tr></thead>
              <tbody>
                {t.rows.map(({ comp, v }) => (
                  <tr key={comp.id} className={comp.id === on ? 'row-on' : undefined}>
                    <td className="text stick"><Link to={`/stats/${comp.id}/${TAB[part]}`}><span className="name-long">{comp.name}</span><span className="name-short">{comp.short}</span></Link></td>
                    {t.cols.map(([k]) => <td key={k} className={k === strong ? 'num strong' : 'num'}>{cell(k, v, comp)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {t.title === 'International' && t.rows.some((r) => t.cols.some(([k]) => r.v[k] === undefined)) && <p className="section-note career-dash">A dash means we don’t have that figure for the whole career.</p>}
        </div>
      ))}
    </section>
  );
}
