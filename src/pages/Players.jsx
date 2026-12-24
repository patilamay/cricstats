import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMeta } from '../App.jsx';
import { useData } from '../data.js';
import { date, num } from '../format.js';
import { Flag } from '../components/Bits.jsx';
import Avatar from '../components/Avatar.jsx';
import Shirt from '../components/Shirt.jsx';
import PlayerSearch from '../components/PlayerSearch.jsx';
import { Seg } from '../components/CareerChart.jsx';
import { Icon } from '../components/Claims.jsx';
import { pageSeo } from '../seo.js';
import { useSeo } from '../useSeo.js';

const Pic = ({ p }) => <span className="pl-pic"><Avatar photo={p.ph} name={p.n} size="lg"><Shirt name={p.n} short={p.sn} team={p.t} /></Avatar></span>;
const many = (n, one, more = `${one}s`) => `${num(n)} ${n === 1 ? one : more}`;

function InForm({ form, comps }) {
  const [all, setAll] = useState(false); // phones start with the first five
  const did = (r) => [r.r > 0 && (r.r >= 40 || !r.wk) && many(r.r, 'run'), r.wk > 0 && many(r.wk, 'wicket')].filter(Boolean).join(' and ');
  return (
    <section className="player-section" aria-labelledby="in-form">
      <h2 id="in-form">In form now</h2>
      <p className="muted">The best of the two weeks to {date(form.to)}, against the strongest sides.</p>
      <ul className={`form-cards${all ? ' all' : ''}`}>
        {form.rows.map((r) => (
          <li key={r.id}>
            <Link to={`/player/${r.id}`}>
              <Pic p={r} />
              <span className="fc-body">
                <b>{r.n}</b>
                <span className="fc-big">{r.best}</span>
                <span>v {r.vs}, {date(r.d).replace(/ \d{4}$/, '')}</span>
                <small>{did(r)} in {many(r.m, 'match', 'matches')}<br />{(comps.find((c) => c.id === r.c) || {}).name}</small>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {!all && form.rows.length > 5 && <button type="button" className="rec-all form-more" onClick={() => setAll(true)}>Show all {form.rows.length}</button>}
    </section>
  );
}

const DAY = 864e5;
const SHOWN = 3;
// The same few for everyone all day. No two of one kind side by side ("Highest batting average ..." twice).
function pick(gems, turn) {
  const out = [];
  const kind = (g) => g.title.split(' ').slice(0, 3).join(' ');
  for (let i = 0; i < gems.length && out.length < SHOWN; i++) {
    const g = gems[(turn * 7 + i * 11) % gems.length]; // jumps about, so famous and lesser-known names mix
    if (!out.some((x) => x === g || kind(x) === kind(g))) out.push(g);
  }
  return out;
}

function Gem({ g, comp }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="claim-gem">
      <div>
        {open ? <Pic p={g} /> : <Icon c={{ icon: g.icon, n: 1 }} />}
        <span className="claim-body">
          <span>{comp}</span>
          <b>{g.title}</b>
          <span aria-live="polite">{open && <><Link to={`/player/${g.id}`}>{g.n}</Link><br />{g.text}</>}</span>
          {!open && <button type="button" className="gem-ask" onClick={() => setOpen(true)}>Who is it?</button>}
        </span>
      </div>
    </li>
  );
}

function Gems({ gems, comps }) {
  const [turn, setTurn] = useState(() => Math.floor(Date.now() / DAY));
  return (
    <section className="player-section" aria-labelledby="gems">
      <div className="sec-head"><h2 id="gems">Who is it?</h2><button type="button" className="rec-all" onClick={() => setTurn(turn + 1)}>Show three more</button></div>
      <p className="muted">Only one player fits each of these. New ones every day.</p>
      <ul className="claims">{pick(gems, turn).map((g) => <Gem key={g.id} g={g} comp={(comps.find((c) => c.id === g.c) || {}).name} />)}</ul>
    </section>
  );
}

const TILES = 12;
const STEP = 24;
const ROLES = [['', 'All'], ['bat', 'Batters'], ['bowl', 'Bowlers'], ['all', 'All-rounders'], ['keep', 'Keepers']];

function Browse({ countries, to }) {
  const [at, setAt] = useState('');
  const [sex, setSex] = useState('');
  const [role, setRole] = useState('');
  const [now, setNow] = useState(false);
  const [n, setN] = useState(STEP);
  const { data } = useData(at ? `country/${at}.json` : null);
  const set = (f) => (v) => { f(v); setN(STEP); };
  const country = countries.find((c) => c[0] === at);
  const since = to && `${Number(to.slice(0, 4)) - 1}${to.slice(4)}`;
  const rows = (data || []).filter((r) => (!sex || r[4] === sex) && (!role || r[3] === role) && (!now || r[5] >= since));
  const tiles = countries.slice(0, TILES);
  return (
    <section className="player-section" aria-labelledby="browse">
      <h2 id="browse">Browse by country</h2>
      <div className="nation-tiles">
        {tiles.map(([key, name]) => <button key={key} type="button" className={key === at ? 'on' : ''} aria-pressed={key === at} onClick={() => set(setAt)(key === at ? '' : key)}><Flag name={name} />{name}</button>)}
        <select aria-label="More countries" className={at && !tiles.some((t) => t[0] === at) ? 'on' : ''} value={tiles.some((t) => t[0] === at) ? '' : at} onChange={(e) => set(setAt)(e.target.value)}>
          <option value="">More countries</option>
          {countries.slice(TILES).map((c) => [c[0], c[1]]).sort((a, b) => a[1].localeCompare(b[1])).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
        </select>
      </div>
      {country && data && (
        <>
          <div className="browse-filters">
            <Seg label="Men or women" value={sex} onChange={set(setSex)} options={[['', 'All'], ['m', 'Men'], ['w', 'Women']]} />
            <Seg label="Role" value={role} onChange={set(setRole)} options={ROLES} />
            <label><input type="checkbox" checked={now} onChange={(e) => set(setNow)(e.target.checked)} /> Played in the last year</label>
          </div>
          <p className="muted" role="status">{many(rows.length, 'player')}, most international matches first</p>
          <ol className="most-capped">
            {rows.slice(0, n).map(([id, name, m, r, , , ph]) => (
              <li key={id}><Avatar photo={ph} name={name} /><Link to={`/player/${id}`}>{name}</Link><span className="muted">{{ bat: 'Batter', bowl: 'Bowler', all: 'All-rounder', keep: 'Keeper' }[r]}</span><span className="mc-m">{num(m)}<span className="visually-hidden"> matches</span></span></li>
            ))}
          </ol>
          {rows.length > n && <button type="button" className="rec-all" onClick={() => setN(n + STEP * 2)}>Show more</button>}
        </>
      )}
    </section>
  );
}

export default function Players() {
  useSeo(pageSeo('/players'));
  const meta = useMeta();
  const { data } = useData('spotlight.json');
  const comps = (meta && meta.competitions) || [];
  return (
    <div className="page players-page">
      <h1>Players</h1>
      <div className="big-search"><PlayerSearch placeholder="Type a player's name" label="Find a player" /></div>
      {data && data.form && data.form.rows.length > 0 && <InForm form={data.form} comps={comps} />}
      {data && data.gems.length > 0 && <Gems gems={data.gems} comps={comps} />}
      {data && <Browse countries={data.countries} to={data.form && data.form.to} />}
    </div>
  );
}
