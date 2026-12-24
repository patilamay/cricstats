import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { date, dec, num, overs } from '../format.js';
import { flagCode } from '../flags.js';
import { shortHow, shortTeam } from '../shortNames.js';
import { clubColours } from '../teamColours.js';
import { SPAN, formLine } from '../form.js';
import { Flag } from './Bits.jsx';

const level = (v, bowl) => (bowl ? (v >= 5 ? 'top' : v >= 3 ? 'mid' : 'low') : v >= 100 ? 'top' : v >= 50 ? 'mid' : 'low');
const KEYS = { false: [['top', 'Hundred'], ['mid', 'Fifty'], ['low', 'Under 50']], true: [['top', '5 or more wickets'], ['mid', '3 or 4'], ['low', '2 or fewer']] };

const Key = ({ bowl, form }) => <ul className={`cc-key${form ? ' is-faded' : ''}`} aria-hidden="true">{form && <li><i className="cc-key-form" />{bowl ? 'Wickets per innings' : 'Average'}, last {SPAN} innings</li>}{KEYS[bowl].map(([k, l]) => <li key={k}><i className={`cc-${k}`} />{l}</li>)}</ul>;
const Seg = ({ label, value, options, onChange, always }) => (options.length < 2 && !always ? null
  : <div className="seg" role="group" aria-label={label}>{options.map(([v, l]) => <button key={v} type="button" className={v === value ? 'on' : ''} aria-pressed={v === value} onClick={() => onChange(v)}>{l}</button>)}</div>);

// A league side's short name on its colour, the way a flag stands for a country.
function Badge({ name }) {
  const c = clubColours(name);
  const short = shortTeam(name);
  return <span className={`team-badge${short.length > 3 ? ' is-long' : ''}`} style={c ? { background: c[0], color: c[1] } : undefined}>{short}</span>;
}

const score = (x) => (x.bowl ? `${x.v}/${x.runs}` : `${x.v}${x.no ? '*' : ''}`);

// Batting or bowling, for the whole page.
export const TypeFilter = ({ bowl, onBowl, types }) => (types.length > 1 ? <div className="cc-filters"><div><span>Type</span><Seg label="Type" value={bowl} onChange={onBowl} options={types} /></div></div> : null);

// Which competition the records and charts below are for: internationals or a league, then the format.
// Leagues are a menu, not buttons, because a well-travelled player can have eight or more.
export function ChartFilters({ comps, comp, onComp }) {
  const intl = comps.filter((c) => c.group !== 'Leagues');
  const leagues = comps.filter((c) => c.group === 'Leagues');
  const isIntl = comp.group !== 'Leagues';
  const lastFormat = useRef(null);
  if (isIntl) lastFormat.current = comp.id; // coming back from a league returns to the same format
  const pickLeague = (v) => onComp(v === 'intl' ? lastFormat.current || intl[0].id : v);
  return (
    <div className="cc-filters">
      {leagues.length + (intl.length ? 1 : 0) > 1 && (
        <label><span>League</span>
          <div className="cc-select"><select value={isIntl ? 'intl' : comp.id} onChange={(e) => pickLeague(e.target.value)}>
            {intl.length > 0 && <option value="intl">International</option>}
            {leagues.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        </label>
      )}
      {isIntl && <div><span>Format</span><Seg label="Format" value={comp.id} onChange={onComp} options={intl.map((c) => [c.id, c.short])} always /></div>}
    </div>
  );
}

export const compWord = (comp) => (comp.group === 'Leagues' ? comp.short : comp.short.replace(/s$/, ''));

const nth = (n) => (n === 1 ? '1st' : '2nd');
const pct = (a, b) => Math.round((a * 100) / b);
const RESULT = { W: 'Won', L: 'Lost', D: 'Drawn', T: 'Tied', N: 'No result' };

// What made an innings stand out, if anything did. Ordinary ones get no highlight, so a highlight means something.
function standouts(r) {
  const x = r.x || {};
  const out = [];
  if (r.bowl) { if (r.v >= 3 && pct(r.v, x.wk) >= 40) out.push(`${r.v} of ${x.wk} wkts`); }
  else if (r.v >= 20 && pct(r.v, x.tot) >= 25) out.push(`${pct(r.v, x.tot)}% of team runs`);
  if (!r.bowl && r.no && r.v >= 20 && x.tgt && x.r === 'W') out.push('Saw the chase home');
  if (x.pom) out.push('Player of the match');
  return out;
}

// The rest, in scorecard shorthand. x holds the match details: { n the batting side's innings (1 or 2), tgt target, tot team total,
// wk wickets that fell, f4, s6, how, md maidens, r result for the player's side, pom player of the match }.
function details(r, comp) {
  const x = r.x || {};
  const out = [];
  const test = comp.id.startsWith('test');
  const which = test ? nth(x.n) : x.first ? '1st' : '2nd';
  if (x.n) out.push(`${which} inn${x.tgt ? (r.bowl ? `, defending ${x.tgt - 1}` : `, chasing ${x.tgt}`) : ''}`);
  if (r.bowl) out.push([comp.ballsOnly ? `${r.balls} balls` : `${overs(r.balls)} ov`, x.md && `${x.md} mdn`, r.balls && `econ ${dec((r.runs * 6) / r.balls, 1)}`].filter(Boolean).join(', '));
  else {
    if (r.v > 0) out.push([x.f4 && `${x.f4}×4`, x.s6 && `${x.s6}×6`, r.balls && `SR ${Math.round((r.v * 100) / r.balls)}`].filter(Boolean).join(', '));
    if (x.how && !r.no) out.push(shortHow(x.how));
  }
  return out;
}

// The last ten innings in one tournament. entries: oldest first, as in CareerChart; whole: we have every innings.
// A mouse shows the story on hover and opens the scorecard on click; a tap shows the story, which has its own scorecard link.
export function LastTen({ entries, comp, bowl, whole }) {
  const list = entries.map((e) => (bowl ? { ...e, v: e.bowl[0], runs: e.bowl[1], balls: e.bowl[2], bowl: true } : { ...e, v: e.bat[0], balls: e.bat[1], no: e.bat[2], bowl: false }));
  const max = Math.max(bowl ? 5 : 100, ...list.map((r) => r.v));
  const [hot, setHot] = useState(null);
  const touch = useRef(false);
  const box = useRef(null);
  useEffect(() => { setHot(null); }, [comp.id, bowl]);
  useEffect(() => {
    if (hot == null) return undefined;
    const away = (e) => { if (!box.current.contains(e.target)) setHot(null); };
    const esc = (e) => { if (e.key === 'Escape') setHot(null); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', esc); };
  }, [hot]);
  const share = (r) => Math.max(0.02, r.v / max);
  const shown = hot == null ? null : list[hot];
  const result = (r) => (r.x && RESULT[r.x.r]) || '';
  return (
    <section className="cc-card" aria-labelledby="p-form">
      <div className="cc-head"><div>
        <h2 id="p-form">Last {list.length} {compWord(comp)} innings{whole ? '' : ' we have'}</h2>
        <p className="muted">{date(list[0].d)} to {date(list[list.length - 1].d)}, newest on the right</p>
      </div></div>
      <div className="form-box" ref={box} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHot(null); }}>
        <ol className="form-bars">
          {list.map((r, i) => (
            <li key={`${r.mid}-${i}`}>
              <Link to={`/match/${r.mid}`} className={i === hot ? 'hot' : ''} aria-label={[`${score(r)} against ${r.vs}, ${date(r.d)}`, result(r), ...standouts(r), ...details(r, comp)].filter(Boolean).join('. ')}
                onPointerDown={(e) => { touch.current = e.pointerType !== 'mouse'; }}
                onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHot(i); }}
                onFocus={() => { if (!touch.current) setHot(i); }}
                onClick={(e) => { if (touch.current) { e.preventDefault(); setHot(i === hot ? null : i); } }}>
                <span className="form-plot"><b className={bowl ? 'figs' : undefined}>{r.bowl ? <>{r.v}/<wbr />{r.runs}</> : score(r)}</b><i className={`cc-${level(r.v, bowl)}`} style={{ height: `calc((100% - 1.5rem) * ${share(r)})` }} /></span>
                <span className="form-vs">{flagCode(r.vs) ? <Flag name={r.vs} /> : <Badge name={r.vs} />}</span>
              </Link>
            </li>
          ))}
        </ol>
        {shown && (
          <div className={`form-tip${touch.current ? ' is-touch' : ''}`} style={{ '--x': `${((hot + 0.5) * 100) / list.length}%`, '--h': share(shown) }}>
            <p className="form-tip-main"><b>{score(shown)}</b>{!shown.bowl && <span>({shown.balls})</span>}{result(shown) && <em className={`res-${shown.x.r}`}>{result(shown)}</em>}</p>
            <p className="form-tip-sub">v {shortTeam(shown.vs)}, {date(shown.d)}</p>
            {standouts(shown).length > 0 && <p className="form-tip-star">{standouts(shown).map((t) => <span key={t}>{t}</span>)}</p>}
            {details(shown, comp).map((l) => <p key={l}>{l}</p>)}
            {touch.current && <Link to={`/match/${shown.mid}`}>Scorecard</Link>}
          </div>
        )}
      </div>
      <Key bowl={bowl} />
    </section>
  );
}

// A whole career in one picture: a bar for every innings, or one for each year.
// entries: [{ d, vs, mid, bat: [runs, balls, notOut] | null, bowl: [wkts, runs, balls] | null }], oldest first,
// and only for a competition where every match is known.
export default function CareerChart({ entries, comp, bowl: isBowl }) {
  const [view, setView] = useState('innings');
  const [hot, setHot] = useState(null);
  const [width, setWidth] = useState(900);
  const box = useRef(null);
  const nav = useNavigate();
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);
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
  useEffect(() => { setHot(null); }, [comp.id, isBowl, view]);

  const inn = view === 'innings';
  const form = useMemo(() => formLine(list, isBowl), [list, isBowl]);
  const max = Math.max(...(inn ? [...list.map((x) => x.v), ...(form || [])] : years.map((x) => x.v)));
  const peak = form && form.reduce((b, v, i) => (v != null && (b < 0 || v > form[b]) ? i : b), -1);
  const formDec = (v) => dec(v, isBowl ? 2 : 1);
  const best = list.reduce((a, b) => (b.v > a.v || (b.v === a.v && isBowl && b.runs < a.runs) ? b : a));
  const steps = isBowl ? [5, 10] : [50, 100, 200, 300];
  const lines = inn ? steps.filter((s) => s < max) : [];
  const total = list.reduce((s, x) => s + x.v, 0);
  const tops = list.filter((x) => level(x.v, isBowl) === 'top').length;
  const bestYear = years.reduce((a, b) => (b.v > a.v ? b : a));
  const shown = hot == null ? null : (inn ? list : years)[hot];
  const H = 210;

  const readout = shown
    ? (inn ? <><b>{score(shown)}</b> {isBowl ? '' : `off ${shown.balls} balls `}v {shown.vs}, {date(shown.d)}{form && form[hot] != null && <span className="cc-read-form">{isBowl ? 'Wickets per innings' : 'Average'}, last {SPAN}: <b>{formDec(form[hot])}</b></span>}</>
      : <><b>{num(shown.v)} {isBowl ? 'wickets' : 'runs'}</b> in {shown.y}{shown.inn ? <>, {shown.inn} innings, average {isBowl ? dec(shown.v ? shown.runs / shown.v : null) : dec(shown.outs ? shown.v / shown.outs : null)}{!isBowl && shown.top ? `, ${shown.top} hundred${shown.top > 1 ? 's' : ''}` : ''}</> : ', did not play'}</>)
    : (inn ? <><b>{isBowl ? 'Best' : 'Highest'}: {score(best)}</b> v {best.vs}, {date(best.d)}{form && peak >= 0 && <span className="cc-read-form">Best form: {!isBowl && 'average '}<b>{formDec(form[peak])}</b>{isBowl && ' wickets per innings'} in {date(list[peak].d).replace(/^\d+ /, '')}</span>}</>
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
  // The whole career always fits: bars touch when they get thin, and in the yearly view only every second or third year keeps its label.
  const tight = width / list.length < 4;
  const slot = width / years.length;
  const every = Math.ceil(26 / slot);
  const marks = [];
  if (inn) list.forEach((x, i) => {
    const y = x.d.slice(0, 4);
    if (i && list[i - 1].d.slice(0, 4) === y) return;
    const at = (i * width) / list.length;
    if ((!marks.length || at - marks[marks.length - 1].at >= 44) && at <= width - 34) marks.push({ y, at });
  });

  return (
    <section className="cc-card" aria-labelledby="p-chart">
      <div className="cc-head">
        <div>
          <h2 id="p-chart">{compWord(comp)} career</h2>
          <p className="muted">{num(total)} {isBowl ? 'wickets' : 'runs'} in {num(list.length)} innings{tops > 0 && `, ${tops} ${isBowl ? 'five-wicket haul' : 'hundred'}${tops === 1 ? '' : 's'}`}</p>
        </div>
        <div className="cc-controls">
          <Seg label="Bars show" value={view} onChange={setView} options={[['innings', 'Every innings'], ['years', 'By year']]} />
        </div>
      </div>
      <p className="cc-read" aria-live="polite">{readout}</p>
      <div ref={box}>
        <div className={`cc-plot ${inn ? 'is-innings' : 'is-years'}${inn && form ? ' has-form' : ''}${inn && tight ? ' is-tight' : ''}`} style={{ height: H }}
          tabIndex={0} role="img" aria-label={`${comp.name}: ${inn ? `${list.length} innings` : `${years.length} years`}. Use the arrow keys to read each bar.`}
          onPointerMove={pick} onPointerDown={pick} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHot(null); }} onKeyDown={key} onClick={() => { if (inn && shown && window.matchMedia('(hover: hover)').matches) nav(`/match/${shown.mid}`); }}>
          {lines.map((s) => <span key={s} className="cc-line" style={{ bottom: `${(s * 100) / max}%` }}><em>{s}</em></span>)}
          {inn ? list.map((x, i) => <i key={i} className={`cc-${level(x.v, isBowl)}${i === hot ? ' hot' : ''}`} style={{ height: `${Math.max(1, (x.v * 100) / max)}%` }} />)
            : years.map((x, i) => <span key={x.y} className={`cc-year${i === hot ? ' hot' : ''}`}>{x.v > 0 && (slot >= 30 || x === bestYear) && <b>{num(x.v)}</b>}<i className={x === bestYear ? 'cc-top' : 'cc-mid'} style={{ height: `${(x.v * 86) / max}%` }} /></span>)}
          {inn && form && (
            <svg className="cc-form" viewBox={`0 0 ${list.length} ${max}`} preserveAspectRatio="none" aria-hidden="true">
              {['cc-form-edge', 'cc-form-line'].map((c) => <path key={c} className={c} d={form.map((v, i) => (v == null ? '' : `${i && form[i - 1] != null ? 'L' : 'M'}${i + 0.5} ${(max - v).toFixed(2)}`)).join('')} />)}
            </svg>
          )}
          {inn && form && hot != null && form[hot] != null && <span className="cc-form-dot" style={{ left: `${((hot + 0.5) * 100) / list.length}%`, bottom: `${(form[hot] * 100) / max}%` }} />}
        </div>
        <div className={`cc-axis ${inn ? '' : 'is-years'}`} aria-hidden="true">
          {inn ? marks.map((k) => <span key={k.y} style={{ left: k.at }}>{k.y}</span>)
            : years.map((x, i) => <span key={x.y}>{(years.length - 1 - i) % every === 0 && x.y.slice(slot < 40 ? 2 : 0).replace(/^(\d\d)$/, '’$1')}</span>)}
        </div>
      </div>
      {inn && <Key bowl={isBowl} form={form} />}
    </section>
  );
}

// Shown when the filters are on something the player has done too little of to chart.
export const TooFew = ({ comp, bowl }) => (
  <section className="cc-card cc-none"><h2>No {compWord(comp)} {bowl ? 'bowling' : 'batting'} charts</h2><p className="muted">Charts need at least five innings and {bowl ? 'ten wickets' : '100 runs'}.</p></section>
);

// Shown in the chart's place when some innings are missing: a chart with holes would mislead.
export const NoCareerChart = ({ comp }) => (
  <section className="cc-card cc-none"><h2>{compWord(comp)} career</h2><p className="muted">No chart for {comp.group === 'Leagues' ? `the ${comp.short}` : comp.short} yet, because we can’t be sure we have every innings.</p></section>
);
