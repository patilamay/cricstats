import { Link } from 'react-router-dom';
import { claims } from '../claims.js';

// A medal carries the place: gold, silver, bronze, then the site's own colour.
function Medal({ n }) {
  return (
    <svg viewBox="0 0 48 56" className={`medal medal-${Math.min(n, 4)}`} aria-hidden="true">
      <path className="ribbon" d="M12 0h10l6 18-9 5zM36 0H26l-6 18 9 5z" />
      <circle cx="24" cy="36" r="19" /><circle className="ring" cx="24" cy="36" r="15.5" />
      <text x="24" y="42" textAnchor="middle" style={{ fontSize: n > 9 ? 15 : 18 }}>{n}</text>
    </svg>
  );
}
const ICONS = {
  star: 'M24 5l5.9 12.3 13.5 1.8-9.9 9.4 2.5 13.4L24 35.4 12 41.9l2.5-13.4-9.9-9.4 13.5-1.8z',
  target: 'M24 5a19 19 0 1 0 0 38 19 19 0 0 0 0-38zm0 6a13 13 0 1 1 0 26 13 13 0 0 1 0-26zm0 7a6 6 0 1 0 0 12 6 6 0 0 0 0-12z',
  spark: 'M27 3L9 27h11l-3 18 20-26H25z',
};
export const Icon = ({ c }) => (c.icon === 'medal' ? <Medal n={c.n} /> : <svg viewBox="0 0 48 48" className="claim-svg" aria-hidden="true"><path fillRule="evenodd" d={ICONS[c.icon]} /></svg>);

// What the player can claim in this competition, batting, bowling and fielding together. Nothing shows when there's nothing to say.
export default function Claims(props) {
  const list = claims(props);
  const { comp } = props;
  if (!list.length) return null;
  return (
    <section className="player-section" aria-labelledby="p-claims">
      <h2 id="p-claims">Claims to fame in {comp.group === 'Leagues' ? `the ${comp.short}` : comp.short}</h2>
      <ul className="claims">
        {list.map((c) => {
          const body = <><Icon c={c} /><span className="claim-body">{c.gem && <em>Hidden gem</em>}<b>{c.title}</b><span>{c.text}</span>{c.to && <small>See the full list</small>}</span></>;
          return <li key={c.key} className={c.gem ? 'claim-gem' : undefined}>{c.to ? <Link to={c.to}>{body}</Link> : <div>{body}</div>}</li>;
        })}
      </ul>
    </section>
  );
}
