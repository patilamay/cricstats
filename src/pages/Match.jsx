import { Link, useParams } from 'react-router-dom';
import { useData } from '../data.js';
import { date, dec } from '../format.js';
import { useComp } from '../App.jsx';
import { NOT_FOUND, matchSeo } from '../seo.js';
import { useSeo } from '../useSeo.js';
import { CompLabel, PlayerLink, Team } from '../components/Bits.jsx';
import Pending from '../components/Pending.jsx';

const cricinfo = (id) => `https://www.espncricinfo.com/ci/engine/match/${id}.html`;

// facts: [name, value, 'later']. On phones the 'later' ones come after the scorecard, so the scores start higher up.
const Later = ({ facts }) => {
  const rows = facts.filter(([, v, later]) => v && later);
  return rows.length > 0 && <p className="muted match-later">{rows.map(([k, v]) => <span key={k}>{k}: {v}</span>)}</p>;
};

// Who played, who won and when, with the facts beside it (under it on phones), one below the other.
function Head({ meta, teams, result, when, facts }) {
  return (
    <header className="match-head">
      <div>
        <p className="match-meta">{meta}</p>
        <h1>{teams.join(' v ')}</h1>
        <p className="match-result">{result}</p>
        <p className="muted match-when">{when}</p>
      </div>
      <dl>{facts.filter(([, v]) => v).map(([k, v, later]) => <div key={k} className={later}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
    </header>
  );
}

function Innings({ inn, ballsOnly }) {
  const ex = inn.extras;
  const counted = ex.b + ex.lb + ex.w + ex.nb + ex.p;
  // A few files leave penalty runs out of the extras; the total still has them.
  const penalty = ex.p + (inn.superOver ? 0 : Math.max(0, inn.runs - counted - inn.batting.reduce((n, b) => n + b.runs, 0)));
  const extrasTotal = counted - ex.p + penalty;
  const parts = [ex.b && `b ${ex.b}`, ex.lb && `lb ${ex.lb}`, ex.w && `w ${ex.w}`, ex.nb && `nb ${ex.nb}`, penalty && `pen ${penalty}`].filter(Boolean).join(', ');
  const title = `${inn.team}${inn.superOver ? ' (Super Over)' : ''}`;
  const allOut = inn.wkts >= 10;
  const total = `${inn.runs}${allOut ? '' : `/${inn.wkts}`}${inn.declared ? 'd' : ''}`;

  return (
    <section className="innings">
      <div className="innings-head">
        <h2>{title}</h2>
        <p className="innings-total"><strong>{total}</strong> <span className="muted">({ballsOnly ? `${inn.balls} balls` : `${inn.overs} ov`})</span></p>
      </div>
      <div className="table-wrap">
        <table className="data scorecard">
          <thead>
            <tr><th className="text stick" scope="col">Batter</th><th className="text how" scope="col"><span className="visually-hidden">How out</span></th><th className="num" scope="col">R</th><th className="num" scope="col">B</th><th className="num" scope="col">4s</th><th className="num" scope="col">6s</th><th className="num" scope="col">SR</th></tr>
          </thead>
          <tbody>
            {inn.batting.map((b) => (
              <tr key={b.id}>
                <td className="text stick"><PlayerLink id={b.id} name={b.name} />{b.how && <span className="under">{b.how}</span>}</td>
                <td className="text how">{b.how}</td>
                <td className="num strong">{b.runs}</td><td className="num">{b.balls}</td>
                <td className="num">{b.fours}</td><td className="num">{b.sixes}</td>
                <td className="num">{b.balls ? dec((b.runs * 100) / b.balls) : '–'}</td>
              </tr>
            ))}
            <tr className="sub-row"><td className="text stick">Extras{parts && <span className="under">{parts}</span>}</td><td className="text how">{parts}</td><td className="num">{extrasTotal}</td><td colSpan={4} /></tr>
          </tbody>
        </table>
      </div>
      {inn.fow && inn.fow.length > 0 && (
        <p className="fow"><span className="fow-label">Fall of wickets:</span> {inn.fow.map((f) => `${f.runs}-${f.wkt} (${f.batter}, ${f.over})`).join('; ')}</p>
      )}
      <div className="table-wrap">
        <table className="data scorecard">
          <thead>
            <tr><th className="text stick" scope="col">Bowler</th><th className="num" scope="col">{ballsOnly ? 'B' : 'O'}</th><th className="num" scope="col">M</th><th className="num" scope="col">R</th><th className="num" scope="col">W</th><th className="num" scope="col">Econ</th><th className="num" scope="col">Wd</th><th className="num" scope="col">Nb</th></tr>
          </thead>
          <tbody>
            {inn.bowling.map((w) => (
              <tr key={w.id}>
                <td className="text stick"><PlayerLink id={w.id} name={w.name} /></td>
                <td className="num">{ballsOnly ? w.balls : `${Math.floor(w.balls / 6)}${w.balls % 6 ? `.${w.balls % 6}` : ''}`}</td>
                <td className="num">{w.maidens}</td><td className="num">{w.runs}</td><td className="num strong">{w.wkts}</td>
                <td className="num">{w.balls ? dec((w.runs * 6) / w.balls) : '–'}</td>
                <td className="num">{w.wides}</td><td className="num">{w.noballs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

// Top performers of one innings: names on the left, figures lined up on the right.
const Perf = ({ label, rows }) => (
  <div>
    <h3>{label}</h3>
    <ul>{rows.map((r, i) => <li key={i}><PlayerLink id={r.id} name={r.name} /><span>{r.fig}</span></li>)}</ul>
  </div>
);

// Matches without ball-by-ball data: a summary scorecard from Wikipedia (innings totals and top
// performers), or the full scorecard where Wikipedia records one.
function HistoryMatch({ m }) {
  // m.rev: the exact version used, for articles that no longer have the scorecard
  const wikiUrl = m.rev ? `https://en.wikipedia.org/w/index.php?oldid=${m.rev}` : m.article ? `https://en.wikipedia.org/wiki/${encodeURIComponent(m.article.replace(/ /g, '_'))}` : null;
  const facts = [
    ['Venue', m.venue],
    ['Player of the match', m.pomText],
    ['Toss', m.toss && m.toss.replace(/^(.+?) won (?:the )?toss (?:and |& )?(?:elected|chose|decided|opted) to (\w+)(?: first)?\.?$/, '$1, chose to $2'), 'later'],
    ['Umpires', m.umpires, 'later'],
  ];
  return (
    <div className="page match-page">
      <Head
        meta={<CompLabel id={m.c} />} teams={m.teams} result={m.result || 'Result not recorded'} when={date(m.date)}
        facts={facts}
      />

      {m.full ? m.full.map((inn, k) => (
        <section className="innings" key={k}>
          <div className="innings-head">
            <h2><Team name={inn.team} /></h2>
            <p className="innings-total"><strong>{inn.total}{inn.wkts != null && inn.wkts < 10 ? `/${inn.wkts}` : ''}{inn.declared ? 'd' : ''}</strong> {inn.overs && <span className="muted">({inn.overs} ov)</span>}</p>
          </div>
          <div className="table-wrap">
            <table className="data scorecard">
              <thead><tr><th className="text stick" scope="col">Batter</th><th className="text how" scope="col"><span className="visually-hidden">How out</span></th><th className="num" scope="col">R</th><th className="num" scope="col">B</th><th className="num" scope="col">4s</th><th className="num" scope="col">6s</th></tr></thead>
              <tbody>
                {inn.bat.map((b, i) => (
                  <tr key={i}><td className="text stick"><PlayerLink id={b.id} name={b.name} />{b.how && <span className="under">{b.how}</span>}</td><td className="text how">{b.how}</td><td className="num strong">{b.runs ?? '–'}</td><td className="num">{b.balls ?? '–'}</td><td className="num">{b.fours ?? '–'}</td><td className="num">{b.sixes ?? '–'}</td></tr>
                ))}
                {inn.extras != null && <tr className="sub-row"><td className="text stick">Extras</td><td className="how" /><td className="num">{inn.extras}</td><td colSpan={3} /></tr>}
              </tbody>
            </table>
          </div>
          {inn.bowl.length > 0 && (
            <div className="table-wrap">
              <table className="data scorecard">
                <thead><tr><th className="text stick" scope="col">Bowler</th><th className="num" scope="col">O</th><th className="num" scope="col">M</th><th className="num" scope="col">R</th><th className="num" scope="col">W</th></tr></thead>
                <tbody>{inn.bowl.map((w, i) => <tr key={i}><td className="text stick"><PlayerLink id={w.id} name={w.name} /></td><td className="num">{w.overs ?? '–'}</td><td className="num">{w.maidens ?? '–'}</td><td className="num">{w.runs ?? '–'}</td><td className="num strong">{w.wkts ?? '–'}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </section>
      )) : (
        <section className="summary-card" aria-label="Summary scorecard">
          {m.innings.map((inn, k) => (
            <div className="summary-inn" key={k}>
              <div className="summary-total">
                <span className="summary-team"><Team name={inn.team} /></span>
                <span className="summary-score">{inn.total}{inn.overs ? <span className="muted"> ({inn.overs} ov)</span> : null}</span>
              </div>
              {(inn.bat.length > 0 || inn.bowl.length > 0) && (
                <div className="summary-perf">
                  {inn.bat.length > 0 && <Perf label="Top scorers" rows={inn.bat.map((b) => ({ ...b, fig: <><b>{b.runs}{b.no ? '*' : ''}</b>{b.balls != null && <span className="muted"> ({b.balls})</span>}</> }))} />}
                  {inn.bowl.length > 0 && <Perf label="Top bowling" rows={inn.bowl.map((w) => ({ ...w, fig: <b>{w.w}/{w.r}</b> }))} />}
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      <Later facts={facts} />
      <p className="muted source-note">
        {m.full ? 'Full scorecard' : 'Summary scorecard: innings totals and top performers'} from{' '}
        {wikiUrl ? <a href={wikiUrl}>Wikipedia</a> : 'Wikipedia'} (CC BY-SA 4.0). We don't have ball-by-ball records for this match.
        {m.cricinfo && <> <a href={cricinfo(m.cricinfo)}>Full scorecard on ESPNcricinfo</a></>}
      </p>
    </div>
  );
}

export default function Match() {
  const { id } = useParams();
  const { data: m, error } = useData(`match/${id}.json`);
  const comp = useComp(m && m.c);
  useSeo(m ? matchSeo(m, comp) : error && error.message === 'not-found' ? NOT_FOUND : null);

  if (error && error.message !== 'not-found') return <Pending page error>This scorecard could not be loaded. Check your connection and reload the page.</Pending>;
  if (error) {
    return (
      <div className="page">
        <h1>Scorecard not available</h1>
        <p>This site keeps full scorecards for recent matches only. <a href={cricinfo(id)}>See this match on ESPNcricinfo</a> or go back to the <Link to="/results">latest results</Link>.</p>
      </div>
    );
  }
  if (!m) return <Pending page>Loading scorecard…</Pending>;
  if (m.hist) return <HistoryMatch m={m} />;

  const ballsOnly = m.bpo === 5;
  const facts = [
    ['Venue', m.venue],
    ['Player of the match', m.pom.length > 0 && m.pom.map((p, i) => <span key={p.id}>{i ? ', ' : ''}<PlayerLink id={p.id} name={p.name} /></span>)],
    ['Toss', m.toss && `${m.toss.winner}, chose to ${m.toss.decision}`, 'later'],
  ];
  return (
    <div className="page match-page">
      <Head
        meta={<><CompLabel id={m.c} />{m.event && m.event !== m.teams.join(' v ') && <span>{m.event}</span>}{m.stage && <span>{m.stage}</span>}</>}
        teams={m.teams} result={m.result} when={`${date(m.date)}${m.endDate && m.endDate !== m.date ? ` to ${date(m.endDate)}` : ''}`}
        facts={facts}
      />
      {m.innings.filter((i) => !i.forfeited).map((inn, i) => <Innings key={i} inn={inn} ballsOnly={ballsOnly} />)}
      <Later facts={facts} />
      <p className="muted source-note">Ball-by-ball data from Cricsheet. <a href={cricinfo(m.id)}>This match on ESPNcricinfo</a></p>
    </div>
  );
}
