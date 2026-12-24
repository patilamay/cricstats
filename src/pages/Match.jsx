import { useMemo } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useData } from '../data.js';
import { date, dec, overs } from '../format.js';
import { useComp } from '../App.jsx';
import { NOT_FOUND, matchSeo } from '../seo.js';
import { useSeo } from '../useSeo.js';
import { initialName, shortHow } from '../shortNames.js';
import { useNarrow } from '../useNarrow.js';
import { PlayerLink, Team } from '../components/Bits.jsx';

const cricinfo = (id) => `https://www.espncricinfo.com/ci/engine/match/${id}.html`;

const totalOf = (runs, wkts, declared) => `${runs}${wkts != null && wkts < 10 ? `/${wkts}` : ''}${declared ? 'd' : ''}`;
// Wikipedia writes a forfeited innings as 0 for 0 declared in 0 overs.
const forfeited = (i) => i.forfeited || (i.declared && !i.runs && !i.wkts && Number(i.overs) === 0);
const ORDER = ['first', 'second'];

// Ball-by-ball scorecards and Wikipedia's, in one shape: a list of innings, each with its batting and bowling.
function inningsOf(m) {
  const balls = m.bpo === 5;
  const list = m.hist
    ? (m.full || m.innings).filter((i) => !forfeited(i)).map((i) => ({
      team: i.team, total: m.full ? totalOf(i.total, i.wkts, i.declared) : i.total, length: i.overs && `${i.overs} overs`, summary: !m.full, wickets: i.wkts,
      bat: i.bat.filter((b) => !b.dnb), extras: i.extras, bowl: i.bowl.map((w) => ({ ...w, wkts: w.wkts ?? w.w, runs: w.runs ?? w.r })),
    }))
    : m.innings.filter((i) => !i.forfeited).map((i) => {
      const e = i.extras;
      const extras = e.b + e.lb + e.w + e.nb + e.p;
      // A few files leave penalty runs out of the extras; the total still has them.
      const penalty = i.superOver ? 0 : i.runs - extras - i.batting.reduce((n, b) => n + b.runs, 0);
      return {
        team: i.team, so: i.superOver, total: totalOf(i.runs, i.superOver ? null : i.wkts, i.declared), length: balls ? `${i.balls} balls` : `${i.overs} over${i.overs === '1' || i.overs === 1 ? '' : 's'}`, fow: i.fow,
        bat: i.batting.map((b) => ({ ...b, no: !b.out, sr: b.balls ? dec((b.runs * 100) / b.balls, 1) : null })),
        extras: extras + Math.max(0, penalty), extrasText: [e.b && `b ${e.b}`, e.lb && `lb ${e.lb}`, e.w && `w ${e.w}`, e.nb && `nb ${e.nb}`, (e.p || penalty > 0) && `pen ${e.p + Math.max(0, penalty)}`].filter(Boolean).join(', '),
        bowl: i.bowling.map((w) => ({ ...w, overs: overs(w.balls, balls), econ: w.balls ? dec((w.runs * 6) / w.balls) : null })),
      };
    });
  const twice = list.filter((i) => !i.so).length > 2;
  const seen = {};
  return list.map((i) => {
    if (i.so) return { ...i, name: `${i.team}, Super Over` };
    seen[i.team] = (seen[i.team] || 0) + 1;
    return { ...i, name: twice ? `${i.team}, ${ORDER[seen[i.team] - 1]} innings` : i.team };
  });
}

// Runs first, then the quicker of two level scores; for bowlers, wickets then fewest runs.
function best(list) {
  const main = list.filter((i) => !i.so);
  const bats = main.flatMap((i) => i.bat).filter((b) => b.runs > 0).sort((a, b) => b.runs - a.runs || (a.balls ?? 1e9) - (b.balls ?? 1e9));
  // A summary that names no bowler for an innings can't say who bowled best.
  const known = main.every((i) => i.bowl.length || !i.wickets);
  const bowls = known ? main.flatMap((i) => i.bowl).filter((w) => w.wkts > 0).sort((a, b) => b.wkts - a.wkts || a.runs - b.runs) : [];
  return { bats: bats.filter((b) => b.runs === bats[0].runs), bowls: bowls.filter((w) => w.wkts === bowls[0].wkts && w.runs === bowls[0].runs) };
}

// "c Jitesh Sharma b Bhuvneshwar Kumar" -> "c J Sharma b B Kumar", so it fits one line on a phone.
const phoneHow = (how) => how.split(/(^c |^b |^st |^lbw b | b )/).map(initialName).join('');

const cell = (v) => (v == null ? '–' : v);
function Card({ inn, ballsOnly }) {
  const narrow = useNarrow();
  const has = (rows, k) => rows.some((r) => r[k] != null);
  const batCols = [['balls', 'B'], ['fours', '4s'], ['sixes', '6s'], ['sr', 'SR']].filter(([k]) => has(inn.bat, k));
  const bowlCols = [['maidens', 'M'], ['runs', 'R'], ['wkts', 'W'], ['econ', 'Econ']].filter(([k]) => has(inn.bowl, k));
  return (
    <div className="mc-grid">
      <div>
        <table className={`mc-table${batCols.some(([k]) => k === 'sr') ? ' mc-bat' : ''}`}>
          <thead><tr><th scope="col">{inn.summary ? 'Top scorers' : 'Batting'}</th><th scope="col">R</th>{batCols.map(([k, l]) => <th key={k} scope="col">{l}</th>)}</tr></thead>
          <tbody>
            {inn.bat.map((b, i) => (
              <tr key={i}>
                <td><PlayerLink id={b.id} name={b.name} />{b.how && <span className="mc-how">{narrow ? phoneHow(shortHow(b.how)) : shortHow(b.how)}</span>}</td>
                <td className="mc-main">{cell(b.runs)}{b.no && !b.how?.startsWith('not out') ? '*' : ''}</td>{batCols.map(([k]) => <td key={k}>{cell(b[k])}</td>)}
              </tr>
            ))}
            {inn.extras != null && <tr className="mc-extras"><td>Extras{inn.extrasText && <span className="mc-how">{inn.extrasText}</span>}</td><td>{inn.extras}</td>{batCols.length > 0 && <td colSpan={batCols.length} />}</tr>}
          </tbody>
        </table>
      </div>
      <div>
        {inn.bowl.length > 0 && (
          <table className="mc-table">
            <thead><tr><th scope="col">{inn.summary ? 'Top bowling' : 'Bowling'}</th><th scope="col">{ballsOnly ? 'B' : 'O'}</th>{bowlCols.map(([k, l]) => <th key={k} scope="col">{l}</th>)}</tr></thead>
            <tbody>{inn.bowl.map((w, i) => <tr key={i}><td><PlayerLink id={w.id} name={w.name} /></td><td>{cell(w.overs)}</td>{bowlCols.map(([k]) => <td key={k} className={k === 'wkts' ? 'mc-main' : undefined}>{cell(w[k])}</td>)}</tr>)}</tbody>
          </table>
        )}
        {inn.fow?.length > 0 && (
          <details className="mc-fow">
            <summary>Fall of wickets</summary>
            <ol>{inn.fow.map((f) => <li key={f.wkt}><b>{f.runs}/{f.wkt}</b> {f.batter} <span className="muted">{f.over} ov</span></li>)}</ol>
          </details>
        )}
      </div>
    </div>
  );
}

// Level on the same figures: two names, or the first and how many more.
const Names = ({ list }) => <><PlayerLink id={list[0].id} name={list[0].name} />{list.length === 2 ? <>, <PlayerLink id={list[1].id} name={list[1].name} /></> : list.length > 2 && ` +${list.length - 1}`}</>;

function Scorecard({ m, comp }) {
  const list = useMemo(() => inningsOf(m), [m]);
  // The innings is in the address, so Back from a player returns to it.
  const [search, setSearch] = useSearchParams();
  const at = Math.min(Math.max(0, (Number(search.get('inn')) || 1) - 1), Math.max(0, list.length - 1));
  const setAt = (k) => setSearch(k ? { inn: String(k + 1) } : {}, { replace: true, preventScrollReset: true });
  const inn = list[at];
  const { bats, bowls } = best(list);
  const [bat] = bats;
  const [bowl] = bowls;
  const pom = m.hist ? m.pomText?.split(/\b(?:Man|Player) of the (?:Series|Tournament|Match)/i)[0].replace(/\s*\([^)]*\)/g, '').replace(/[\s,;:]+$/, '') : m.pom.length > 0 && m.pom.map((p, i) => <span key={p.id}>{i ? ', ' : ''}<PlayerLink id={p.id} name={p.name} /></span>);
  const won = m.outcome?.winner || m.winner;
  // Rain can change the target; without it the margin looks wrong.
  const chase = !m.hist && !/^test/.test(m.c) && m.innings.filter((i) => !i.superOver)[1];
  const target = chase?.target?.runs && chase.target.runs !== m.innings[0].runs + 1 ? `Target ${chase.target.runs}${chase.target.overs ? ` in ${chase.target.overs} ${m.bpo === 5 ? 'balls' : 'overs'}` : ''}` : null;
  const gaveUp = [...new Set(m.innings.filter(forfeited).map((i) => i.team))];
  const wiki = m.rev ? `https://en.wikipedia.org/w/index.php?oldid=${m.rev}` : m.article ? `https://en.wikipedia.org/wiki/${encodeURIComponent(m.article.replace(/ /g, '_'))}` : null;
  const toss = m.hist ? m.toss : m.toss && `${m.toss.winner} won the toss and chose to ${m.toss.decision}.`;
  const facts = [
    pom && ['Player of the match', pom],
    bat && ['Top score', <><Names list={bats} /> <b>{bat.runs}{bat.no && bats.length === 1 ? '*' : ''}</b>{bats.length === 1 && bat.balls != null && <span className="muted"> ({bat.balls})</span>}</>],
    bowl && ['Best bowling', <><Names list={bowls} /> <b>{bowl.wkts}/{bowl.runs}</b></>],
  ].filter(Boolean);
  return (
    <div className="page match-page">
      <header className="stats-band mc-band">
        <h1 className="visually-hidden">{m.teams.join(' v ')}</h1>
        <div className="mc-board" role="group" aria-label="Innings">
          {m.teams.map((t) => (
            <div key={t} className={`mc-team${won && won !== t ? ' lost' : ''}`}>
              <span className="mc-name"><Team name={t} /></span>
              <span className="mc-scores">
                {list.map((i, k) => i.team === t && <button key={k} type="button" className={k === at ? 'on' : ''} aria-pressed={k === at} aria-label={`${i.name}: ${i.total}. Show scorecard`} onClick={() => setAt(k)}>{i.total}{i.so ? <small>Super Over</small> : !/^test/.test(m.c) && i.length && <small>{i.length}</small>}</button>)}
              </span>
            </div>
          ))}
        </div>
        <p className="mc-result">{m.result || 'Result not recorded'}{target && <span>{target}</span>}</p>
        <p className="mc-meta">
          <Link to={`/stats/${m.c}`}>{comp ? comp.name : m.c}</Link>
          {m.event && m.event !== comp?.name && <span>{m.event}</span>}
          {m.stage && <span>{m.stage}</span>}
          <span>{date(m.date, !m.endDate || m.endDate === m.date)}{m.endDate && m.endDate !== m.date ? ` to ${date(m.endDate)}` : ''}</span>
          {m.venue && <span>{m.venue}</span>}
        </p>
      </header>
      {facts.length > 0 && <dl className="mc-facts">{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
      {inn && (
        <section>
          <h2 className="mc-title" aria-live="polite">{inn.name} <span>{inn.total}</span>{inn.length && <small>{inn.length}</small>}</h2>
          <Card inn={inn} ballsOnly={m.bpo === 5} />
        </section>
      )}
      <p className="muted mc-foot">
        {toss && <span>{toss}</span>}{gaveUp.length > 0 && <span>{gaveUp.join(' and ')} forfeited an innings.</span>}{m.umpires && <span>Umpires: {m.umpires}.</span>}
        <span>{m.hist ? <>Scores from {wiki ? <a href={wiki}>Wikipedia</a> : 'Wikipedia'} (CC BY-SA 4.0).</> : 'Scores from Cricsheet.'} <a href={cricinfo(m.cricinfo || m.id)}>{m.hist && !m.full ? 'Full scorecard on ESPNcricinfo' : 'On ESPNcricinfo'}</a></span>
      </p>
    </div>
  );
}

export default function Match() {
  const { id } = useParams();
  const { data: m, error } = useData(`match/${id}.json`);
  const comp = useComp(m && m.c);
  useSeo(m ? matchSeo(m, comp) : error && error.message === 'not-found' ? NOT_FOUND : null);

  if (error) {
    return (
      <div className="page">
        <h1>Scorecard not available</h1>
        <p>This site keeps full scorecards for recent matches only. <a href={cricinfo(id)}>See this match on ESPNcricinfo</a> or go back to the <Link to="/results">latest results</Link>.</p>
      </div>
    );
  }
  if (!m) return <div className="page"><p className="loading">Loading scorecard…</p></div>;
  return <Scorecard key={m.id} m={m} comp={comp} />;
}
