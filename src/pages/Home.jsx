import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMeta } from '../App.jsx';
import { useData } from '../data.js';
import { ResultItem, weight } from '../components/ResultItem.jsx';
import { Leader } from '../components/StatsOverview.jsx';
import PlayerSearch from '../components/PlayerSearch.jsx';
import FactCard from '../components/FactCard.jsx';
import { pageSeo } from '../seo.js';
import { useNarrow } from '../useNarrow.js';
import { useSeo } from '../useSeo.js';

const PREF_KEY = 'cricstats.homeLeaders';
const readPref = () => { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || null; } catch { return null; } };
const writePref = (v) => { try { localStorage.setItem(PREF_KEY, JSON.stringify(v)); } catch { /* storage unavailable */ } };

const FORMATS = [['test', 'Tests'], ['odi', 'ODIs'], ['t20i', 'T20Is']];

// One headline per day, the same for everyone that day.
const HEADLINES = [
  'Every ball, every innings, every record.',
  'From Bradman to last night.',
  'The numbers behind the game.',
  'Ask anything about cricket.',
  '150 years of cricket, one search away.',
  "Who's the best? Let the numbers argue.",
  'Stats that settle arguments.',
  'Your cricket memory, with receipts.',
  'Every run counted since 1877.',
  'Cricket, by the numbers.',
];
const dayNumber = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);
const headline = () => HEADLINES[dayNumber() % HEADLINES.length];

// The biggest matches of the last few days, newest first among equals.
function latest(recent, compById, n) {
  const day = (d) => Date.parse(d) / 86400000;
  const over = (m) => day(m.date) + (/^test/.test(m.c) ? 4 : 0); // listed by first day; a Test ends about four days later
  const now = Math.max(...recent.map(over));
  const sorted = recent.filter((m) => over(m) >= now - 5).map((m) => ({ m, w: weight(m, compById[m.c]) })).sort((x, y) => y.w - x.w || over(y.m) - over(x.m));
  // At most two from one competition, so four women's ODIs don't hide a Test.
  const taken = {};
  return sorted.filter(({ m }) => (taken[m.c] = (taken[m.c] || 0) + 1) <= 2).slice(0, n).map((x) => x.m).sort((x, y) => over(y) - over(x));
}

const SHOWN = ['r', 'wk', 'hs', 'bbi'];

export default function Home() {
  useSeo(pageSeo('/'));
  const meta = useMeta();
  const narrow = useNarrow();
  const ids = new Set(meta.competitions.map((c) => c.id));
  const saved = readPref();
  const [fmt, setFmt] = useState(saved && saved.fmt ? saved.fmt : 'test');
  const [gender, setGender] = useState(saved && saved.gender ? saved.gender : 'm');
  const compId = ids.has(`${fmt}-${gender}`) ? `${fmt}-${gender}` : meta.competitions[0].id;
  const comp = meta.competitions.find((c) => c.id === compId);
  const { data: leaders } = useData(`comp/${compId}/overview.json`);
  const { data: recent } = useData('recent.json');
  const compById = useMemo(() => Object.fromEntries(meta.competitions.map((c) => [c.id, c])), [meta]);
  const league = meta.competitions.find((c) => c.group === 'Leagues');

  const choose = (f, g) => { setFmt(f); setGender(g); writePref({ fmt: f, gender: g }); };

  return (
    <div className="home page">
      <section className="stats-band home-band" aria-labelledby="hero-title">
        <h1 id="hero-title">{headline()}</h1>
        <div className="hero-search"><PlayerSearch placeholder={narrow ? 'Player or question' : 'Search a player or ask a question'} /></div>
        <nav className="home-links" aria-label="Browse by format">
          <Link to="/stats/test-m">Tests</Link>
          <Link to="/stats/odi-m">ODIs</Link>
          <Link to="/stats/t20i-m">T20Is</Link>
          <Link to="/stats/odi-w">Women</Link>
          {league && <Link to={`/stats/${league.id}`}>Leagues</Link>}
        </nav>
      </section>
      <FactCard />

      <section aria-labelledby="latest">
        <div className="section-head">
          <h2 id="latest">Latest results</h2>
          <Link to="/results">All results</Link>
        </div>
        {recent ? (
          <ul className="res-list home-results">{latest(recent, compById, 4).map((m) => <ResultItem key={m.id} m={m} comp={compById[m.c]} showDate />)}</ul>
        ) : <p className="loading">Loading results…</p>}
      </section>

      <section aria-labelledby="leaders-title">
        <div className="section-head">
          <h2 id="leaders-title">All-time leaders</h2>
          <div className="leaders-switch">
            <div className="seg" role="group" aria-label="Format">
              {FORMATS.map(([f, label]) => (
                <button key={f} type="button" className={f === fmt ? 'on' : ''} aria-pressed={f === fmt} onClick={() => choose(f, gender)}>{label}</button>
              ))}
            </div>
            <div className="seg" role="group" aria-label="Men or women">
              <button type="button" className={gender === 'm' ? 'on' : ''} aria-pressed={gender === 'm'} onClick={() => choose(fmt, 'm')}>Men</button>
              <button type="button" className={gender === 'w' ? 'on' : ''} aria-pressed={gender === 'w'} onClick={() => choose(fmt, 'w')}>Women</button>
            </div>
          </div>
        </div>
        {!leaders ? <p className="loading home-wait">Loading leaders…</p> : (
          <ul className="leaders-grid">{SHOWN.map((k) => leaders.boards.find((b) => b.key === k)).filter(Boolean).map((b) => <Leader key={b.key} b={b} comp={comp} />)}</ul>
        )}
      </section>
    </div>
  );
}
