import { Fragment, useId, useMemo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { score } from '../format.js';
import { counted, seriesName } from '../seo.js';
import { seriesScore } from '../seriesScore.js';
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

const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthLabel = (key) => `${LONG[Number(key.slice(5)) - 1]} ${key.slice(0, 4)}`;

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

export const CompTag = ({ comp }) => (comp
  ? <span className={`res-tag res-tag-${comp.gender === 'female' ? 'w' : 'm'}`} title={comp.name}>{compTag(comp)}</span>
  : null);

// One match in a list. The whole row opens the scorecard; the series name has its own link.
// day: its date; newDay: false when the match above was on the same day (larger screens then leave the date out).
function ResultItem({ m, comp, showSeries, day, newDay }) {
  const byTeam = (team) => m.scores.filter((s) => s.team === team && !s.so).map(score).join(' & ');
  const where = m.venue ? (m.city && !m.venue.includes(m.city) ? `${m.venue}, ${m.city}` : m.venue) : m.city;
  const rest = [m.stage, where].filter(Boolean).join(', ');
  return (
    <li className={`res-item${newDay ? ' new-day' : ''}`} id={newDay ? `d-${m.date}` : undefined}>
      <span className="res-date">{day}</span>
      <div className="res-teams">
        {m.teams.map((t) => (
          <div key={t} className={`res-team${m.winner === t ? ' won' : ''}`}>
            <span className="res-name"><Team name={t} /></span>
            <span className="res-score">{byTeam(t) || '–'}</span>
          </div>
        ))}
      </div>
      <Link to={`/match/${m.id}`} className="res-result" aria-label={`Scorecard: ${m.teams.join(' v ')}${m.result ? `, ${m.result}` : ''}`}>{m.result || 'Scorecard'}</Link>
      <div className="res-meta">
        <CompTag comp={comp} />
        <span className="res-where">
          {showSeries && m.event && (m.sid ? <Link to={`/series/${m.sid}`} className="res-series">{m.event}</Link> : <span className="res-series">{m.event}</span>)}
          {rest && <span className={showSeries && m.event ? 'res-ground' : undefined}>{showSeries && m.event ? ', ' : ''}{rest}</span>}
        </span>
      </div>
    </li>
  );
}

// Matches in one box, in the order given. compOf(match): the competition to tag it with, if any.
export function ResultBox({ matches, compOf = () => null, showSeries = true, relative = true }) {
  return (
    <ul className="res-list">
      {matches.map((m, i) => (
        <ResultItem key={m.id} m={m} comp={compOf(m)} showSeries={showSeries} day={dayLabel(m.date, { relative })} newDay={!i || matches[i - 1].date !== m.date} />
      ))}
    </ul>
  );
}

// Newest-first matches → one group per series, the series that played last first.
// Matches outside any known series (mostly older ones) group by event, or by the two teams, within a year.
export function bySeries(matches) {
  const groups = new Map();
  for (const m of matches) {
    const key = m.sid || [m.c, m.event || [...m.teams].sort().join(' v '), m.date.slice(0, 4)].join('|');
    if (!groups.has(key)) groups.set(key, { key, sid: m.sid || null, name: m.event || m.teams.join(' v '), month: m.date.slice(0, 7), matches: [] });
    groups.get(key).matches.push(m);
  }
  return [...groups.values()];
}

// "ODIs India won 3–0": who won, or who leads.
export function SeriesScore({ s, matches, className }) {
  const parts = seriesScore(s, matches);
  if (!parts.length) return null;
  return (
    <span className={`ser-score ${className}`}>
      {parts.map((p, i) => <span key={i}>{p.label && <span className="ser-format">{p.label} </span>}{p.text}{i < parts.length - 1 && <span className="visually-hidden">, </span>}</span>)}
    </span>
  );
}

const PER_SERIES = 3;

// One series: its name, format and score on top, which open and close its newest matches (tagged when formats are mixed).
// s: its record in results/series.json, when there is one.
function SeriesGroup({ group, s, compById, startOpen }) {
  const [open, setOpen] = useState(startOpen);
  const [all, setAll] = useState(false);
  const id = useId();
  const comps = s ? s.c : [...new Set(group.matches.map((m) => m.c))];
  const rows = all ? group.matches : group.matches.slice(0, PER_SERIES);
  const total = Math.max(s ? s.m : 0, group.matches.length);
  const name = s ? seriesName(s) : group.name;
  return (
    <section className={`sg${open ? ' open' : ''}`}>
      <h3>
        <button type="button" className="sg-head" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
          <span className="sg-name">{name}{comps.length === 1 && <>{' '}<CompTag comp={compById[comps[0]]} /></>}</span>
          {s && <SeriesScore s={s} matches={group.matches} className="sg-score" />}
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </h3>
      <div id={id} hidden={!open}>
        {open && (
          <>
            <ResultBox matches={rows} compOf={(m) => (comps.length > 1 ? compById[m.c] : null)} showSeries={false} />
            {s ? <Link to={`/series/${s.id}`} className="sg-more" aria-label={`Series page: ${name}`}>{total > rows.length ? (counted(s) ? `All ${total} matches` : 'All matches') : 'Series page'}</Link>
              : total > rows.length && <button type="button" className="sg-more" onClick={() => setAll(true)}>All {total} matches</button>}
          </>
        )}
      </div>
    </section>
  );
}

const START_OPEN = 3; // the series that played last

// groups: from bySeries(). series: results/series.json, or null.
export function SeriesGroups({ groups, series, compById }) {
  const byId = useMemo(() => new Map((series || []).map((s) => [s.id, s])), [series]);
  return groups.map((group, i) => (
    <Fragment key={group.key}>
      {(!i || groups[i - 1].month !== group.month) && <h2 className="res-day" id={`mon-${group.month}`}>{monthLabel(group.month)}</h2>}
      <SeriesGroup group={group} s={byId.get(group.sid)} compById={compById} startOpen={i < START_OPEN} />
    </Fragment>
  ));
}

export function ResultList({ matches, step = 30 }) {
  const [n, setN] = useState(step);
  return (
    <>
      <ResultBox matches={matches.slice(0, n)} />
      {matches.length > n && (
        <div className="show-more">
          <button type="button" onClick={() => setN(n + step * 2)}>Show more results</button>
          <span className="muted">{(matches.length - n).toLocaleString('en-GB')} older matches</span>
        </div>
      )}
    </>
  );
}

export const ResultsTabs = () => (
  <nav className="tabs res-tabs" aria-label="Results views">
    <NavLink to="/results" end>Latest</NavLink>
    <NavLink to="/series">Series</NavLink>
  </nav>
);
