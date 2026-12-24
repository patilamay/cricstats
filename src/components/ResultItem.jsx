import { Link, NavLink } from 'react-router-dom';
import { score } from '../format.js';
import { Team } from './Bits.jsx';

// Shared by the Results "Latest" list and series pages.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function dayLabel(iso, { relative = true } = {}) {
  const today = new Date();
  if (relative) {
    if (iso === isoDay(today)) return 'Today';
    const y = new Date(today); y.setDate(y.getDate() - 1);
    if (iso === isoDay(y)) return 'Yesterday';
  }
  const [yy, mm, dd] = iso.split('-').map(Number);
  const dow = DAYS[new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay()];
  return `${dow} ${dd} ${MONTHS[mm - 1]}${yy === today.getFullYear() ? '' : ` ${yy}`}`;
}

export function spanLabel(from, to) {
  const [fy, fm, fd] = from.split('-').map(Number);
  const [ty, tm, td] = to.split('-').map(Number);
  if (from === to) return `${fd} ${MONTHS[fm - 1]} ${fy}`;
  if (fy === ty && fm === tm) return `${fd}–${td} ${MONTHS[fm - 1]} ${fy}`;
  if (fy === ty) return `${fd} ${MONTHS[fm - 1]} – ${td} ${MONTHS[tm - 1]} ${fy}`;
  return `${fd} ${MONTHS[fm - 1]} ${fy} – ${td} ${MONTHS[tm - 1]} ${ty}`;
}

export function compTag(c) {
  if (!c) return '';
  const intlWomen = c.gender === 'female' && /international/i.test(c.group) && !/\bW\b/.test(c.short);
  return intlWomen ? `${c.short} W` : c.short;
}

// Matches between the big sides and league matches come before the rest.
const BIG = new Set(['Australia', 'Bangladesh', 'England', 'India', 'New Zealand', 'Pakistan', 'South Africa', 'Sri Lanka', 'West Indies', 'Afghanistan', 'Ireland', 'Zimbabwe']);
export const weight = (m, comp) => (comp && comp.group === 'Leagues' ? 1 : m.teams.filter((t) => BIG.has(t)).length);

export const CompTag = ({ comp }) => (comp
  ? <span className={`res-tag res-tag-${comp.gender === 'female' ? 'w' : 'm'}`} title={comp.name}>{compTag(comp)}</span>
  : null);

// A finished match as a small card: the whole card opens the scorecard, the series name opens the series.
export function ResultItem({ m, comp, showComp = true, showSeries = true, showDate = false }) {
  const byTeam = (team) => m.scores.filter((s) => s.team === team && !s.so).map(score).join(' & ');
  const place = m.city || (m.venue || '').split(', ').pop();
  const series = showSeries && m.event ? (m.sid ? <Link to={`/series/${m.sid}`} className="res-series">{m.event}</Link> : m.event) : null;
  return (
    <li className="res-item">
      <div className="res-meta">
        {showComp && <CompTag comp={comp} />}
        <span className="res-where">{showDate && <b>{dayLabel(m.date, { relative: false })}</b>}{series || place}</span>
        {m.stage && <span className="res-stage">{m.stage}</span>}
      </div>
      {m.teams.map((t) => (
        <div key={t} className={`res-team${m.winner === t ? ' won' : ''}`}>
          <span className="res-name"><Team name={t} /></span>
          <span className="res-score">{byTeam(t) || '–'}</span>
        </div>
      ))}
      <Link to={`/match/${m.id}`} className="res-result" aria-label={`${m.teams.join(' v ')}: ${m.result}. Scorecard`}>{m.result}</Link>
    </li>
  );
}

// Heading, Latest/Series switch and the competition groups, shared by both views.
export function ResultsBand({ groups, g, onGroup }) {
  const short = (n) => n.replace("'s internationals", '');
  const keep = g ? `?g=${g}` : '';
  return (
    <header className="stats-band res-band">
      <h1>Results</h1>
      <nav className="comp-switch" aria-label="Results views">
        <div className="cs-sides">
          <NavLink to={`/results${keep}`} end className={({ isActive }) => (isActive ? 'on' : '')}>Matches</NavLink>
          <NavLink to={`/series${keep}`} className={({ isActive }) => (isActive ? 'on' : '')}>Series</NavLink>
        </div>
        <div className="cs-comps" role="group" aria-label="Which cricket">
          {[{ key: '', name: 'All' }, ...groups].map((x) => <button key={x.key} type="button" className={g === x.key ? 'on' : ''} aria-pressed={g === x.key} onClick={() => onGroup(x.key)}>{short(x.name)}</button>)}
        </div>
      </nav>
    </header>
  );
}
