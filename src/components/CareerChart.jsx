import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { date, dec, num } from '../format.js';
import { flagCode } from '../flags.js';
import { Flag } from './Bits.jsx';

const level = (v, bowl) => (bowl ? (v >= 5 ? 'top' : v >= 3 ? 'mid' : 'low') : v >= 100 ? 'top' : v >= 50 ? 'mid' : 'low');
const KEYS = { false: [['top', 'Hundred'], ['mid', 'Fifty'], ['low', 'Under 50']], true: [['top', '5 or more wickets'], ['mid', '3 or 4'], ['low', '2 or fewer']] };

const Key = ({ bowl }) => <ul className="cc-key" aria-hidden="true">{KEYS[bowl].map(([k, l]) => <li key={k}><i className={`cc-${k}`} />{l}</li>)}</ul>;
const Seg = ({ label, value, options, onChange }) => (options.length < 2 ? null
  : <div className="seg" role="group" aria-label={label}>{options.map(([v, l]) => <button key={v} type="button" className={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => onChange(v)}>{l}</button>)}</div>);

const score = (x) => (x.bowl ? `${x.v}/${x.runs}` : `${x.v}${x.no ? '*' : ''}`);

// The last ten innings, whatever the format. rows: newest first, { v, no, runs, bowl, vs, d, mid, comp }
export function RecentForm({ rows, bowl }) {
  const list = rows.slice(0, 10).reverse();
  const old = Date.now() - new Date(rows[0].d) > 400 * 864e5; // retired, or out of the side for a year
  const max = Math.max(bowl ? 5 : 100, ...list.map((r) => r.v));
  return (
    <section className="cc-card" aria-labelledby="p-form">
      <div className="cc-head"><div><h2 id="p-form">{old ? `Last ${list.length} innings we have` : 'Recent form'}</h2><p className="muted">{old ? `${date(list[0].d)} to ${date(list[list.length - 1].d)}` : `Last ${list.length} ${bowl ? 'bowling innings' : 'innings'}, newest on the right`}</p></div></div>
      <ol className="form-bars">
        {list.map((r, i) => (
          <li key={`${r.mid}-${i}`}>
            <Link to={`/match/${r.mid}`} title={`${score(r)} v ${r.vs}, ${r.comp}, ${date(r.d)}`} aria-label={`${score(r)} against ${r.vs}, ${r.comp}, ${date(r.d)}`}>
              <span className="form-plot"><b>{score(r)}</b><i className={`cc-${level(r.v, bowl)}`} style={{ height: `calc((100% - 1.5rem) * ${Math.max(0.02, r.v / max)})` }} /></span>
              <span className="form-vs">{flagCode(r.vs) ? <Flag name={r.vs} /> : r.vs.split(' ').map((w) => w[0]).join('')}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

// A whole career in one picture: a bar for every innings, or one for each year.
// log: { compId: [{ d, vs, mid, bat: [runs, balls, notOut] | null, bowl: [wkts, runs, balls] | null }] }, oldest first,
// and only for competitions where every match is known.
export default function CareerChart({ log, comps, startBowling, missing }) {
  const [compId, setComp] = useState(comps[0].id);
  const [bowl, setBowl] = useState(startBowling);
  const [view, setView] = useState('innings');
  const [hot, setHot] = useState(null);
  const [width, setWidth] = useState(900);
  const scroller = useRef(null);
  const nav = useNavigate();
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(scroller.current);
    return () => ro.disconnect();
  }, []);
  const entries = log[compId];
  const canBowl = entries.reduce((n, e) => n + (e.bowl ? e.bowl[0] : 0), 0) >= 10;
  const canBat = entries.reduce((n, e) => n + (e.bat ? e.bat[0] : 0), 0) >= 100;
  const isBowl = canBowl && (bowl || !canBat);
  const list = useMemo(() => entries.filter((e) => (isBowl ? e.bowl : e.bat)).map((e) => (isBowl
    ? { ...e, v: e.bowl[0], runs: e.bowl[1], balls: e.bowl[2], bowl: true } : { ...e, v: e.bat[0], balls: e.bat[1], no: e.bat[2], bowl: false })), [entries, isBowl]);
  const years = useMemo(() => {
    const m = new Map();
    for (const x of list) {
      const y = x.d.slice(0, 4);
      const r = m.get(y) || { y, v: 0, inn: 0, outs: 0, top: 0, mid: 0, runs: 0 };
      r.v += x.v; r.inn += 1; r.outs += x.no ? 0 : 1; r.runs += x.runs || 0;
      const l = level(x.v, isBowl); if (l !== 'low') r[l] += 1;
      m.set(y, r);
    }
    const out = []; // years without a match keep their place, so time reads evenly
    for (let y = Number(list[0].d.slice(0, 4)); y <= Number(list[list.length - 1].d.slice(0, 4)); y += 1) out.push(m.get(String(y)) || { y: String(y), v: 0, inn: 0 });
    return out;
  }, [list, isBowl]);
  useEffect(() => { setHot(null); if (scroller.current) scroller.current.scrollLeft = scroller.current.scrollWidth; }, [compId, isBowl, view, width]);

  const inn = view === 'innings';
  const max = Math.max(...(inn ? list : years).map((x) => x.v));
  const best = list.reduce((a, b) => (b.v > a.v || (b.v === a.v && isBowl && b.runs < a.runs) ? b : a));
  const steps = isBowl ? [5, 10] : [50, 100, 200, 300];
  const lines = inn ? steps.filter((s) => s < max) : [];
  const total = list.reduce((s, x) => s + x.v, 0);
  const tops = list.filter((x) => level(x.v, isBowl) === 'top').length;
  const comp = comps.find((c) => c.id === compId);
  const bestYear = years.reduce((a, b) => (b.v > a.v ? b : a));
  const shown = hot == null ? null : (inn ? list : years)[hot];
  const H = 210;

  const readout = shown
    ? (inn ? <><b>{score(shown)}</b> {isBowl ? '' : `off ${shown.balls} balls `}v {shown.vs}, {date(shown.d)}</>
      : <><b>{num(shown.v)} {isBowl ? 'wickets' : 'runs'}</b> in {shown.y}{shown.inn ? <>, {shown.inn} innings, average {isBowl ? dec(shown.v ? shown.runs / shown.v : null) : dec(shown.outs ? shown.v / shown.outs : null)}{!isBowl && shown.top ? `, ${shown.top} hundred${shown.top > 1 ? 's' : ''}` : ''}</> : ', did not play'}</>)
    : (inn ? <><b>{isBowl ? 'Best' : 'Highest'}: {score(best)}</b> v {best.vs}, {date(best.d)}</>
      : <><b>Best year: {num(bestYear.v)} {isBowl ? 'wickets' : 'runs'}</b> in {bestYear.y}</>);

  const pick = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const n = (inn ? list : years).length;
    setHot(Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) * n) / r.width))));
  };
  const key = (e) => {
    const n = (inn ? list : years).length;
    const at = hot == null ? n : hot;
    if (e.key === 'ArrowLeft') setHot(Math.max(0, at - 1));
    else if (e.key === 'ArrowRight') setHot(Math.min(n - 1, at + 1));
    else if (e.key === 'Enter' && inn && shown) nav(`/match/${shown.mid}`);
    else return;
    e.preventDefault();
  };
  // Year labels sit where each year starts; one that would touch its neighbour is left out.
  const plotW = Math.max(width, list.length * 3);
  const marks = [];
  if (inn) list.forEach((x, i) => {
    const y = x.d.slice(0, 4);
    if (i && list[i - 1].d.slice(0, 4) === y) return;
    const at = (i * plotW) / list.length;
    if ((!marks.length || at - marks[marks.length - 1].at >= 44) && at <= plotW - 34) marks.push({ y, at });
  });

  return (
    <section className="cc-card" aria-labelledby="p-chart">
      <div className="cc-head">
        <div>
          <h2 id="p-chart">Career, {inn ? 'innings by innings' : 'year by year'}</h2>
          <p className="muted">{num(total)} {isBowl ? 'wickets' : 'runs'} in {num(list.length)} {comp.group === 'Leagues' ? comp.short : comp.name} innings{tops > 0 && `, ${tops} ${isBowl ? 'five-wicket haul' : 'hundred'}${tops === 1 ? '' : 's'}`}</p>
        </div>
        <div className="cc-controls">
          <Seg label="Batting or bowling" value={isBowl} onChange={setBowl} options={canBat && canBowl ? [[false, 'Batting'], [true, 'Bowling']] : []} />
          <Seg label="Bars show" value={view} onChange={setView} options={[['innings', 'Every innings'], ['years', 'By year']]} />
          <Seg label="Competition" value={compId} onChange={setComp} options={comps.map((c) => [c.id, c.short])} />
        </div>
      </div>
      <p className="cc-read" aria-live="polite">{readout}</p>
      <div className="cc-scroll" ref={scroller}>
        <div className={`cc-plot ${inn ? 'is-innings' : 'is-years'}`} style={{ height: H, minWidth: inn ? list.length * 3 : years.length * 26 }}
          tabIndex={0} role="img" aria-label={`${comp.name}: ${inn ? `${list.length} innings` : `${years.length} years`}. Use the arrow keys to read each bar.`}
          onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHot(null); }} onKeyDown={key} onClick={() => { if (inn && shown && window.matchMedia('(hover: hover)').matches) nav(`/match/${shown.mid}`); }}>
          {lines.map((s) => <span key={s} className="cc-line" style={{ bottom: `${(s * 100) / max}%` }}><em>{s}</em></span>)}
          {inn ? list.map((x, i) => <i key={i} className={`cc-${level(x.v, isBowl)}${i === hot ? ' hot' : ''}`} style={{ height: `${Math.max(1, (x.v * 100) / max)}%` }} />)
            : years.map((x, i) => <span key={x.y} className={`cc-year${i === hot ? ' hot' : ''}`}>{x.v > 0 && <b>{num(x.v)}</b>}<i className={x === bestYear ? 'cc-top' : 'cc-mid'} style={{ height: `${(x.v * 86) / max}%` }} /></span>)}
        </div>
        <div className={`cc-axis ${inn ? '' : 'is-years'}`} style={{ minWidth: inn ? list.length * 3 : years.length * 26 }} aria-hidden="true">
          {inn ? marks.map((k) => <span key={k.y} style={{ left: k.at }}>{k.y}</span>)
            : years.map((x) => <span key={x.y}>{x.y.slice(years.length > 14 ? 2 : 0).replace(/^(\d\d)$/, '’$1')}</span>)}
        </div>
      </div>
      {inn && <Key bowl={isBowl} />}
      {missing.length > 0 && <p className="cc-note">{missing.join(' and ')} aren’t charted, because we don’t have every innings yet. The totals below are complete.</p>}
    </section>
  );
}
