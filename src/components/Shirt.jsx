import { useId } from 'react';
import { clubColours, teamColours } from '../teamColours.js';

// The back of a player's shirt, drawn here: their side's colour and trim, their surname and initials. No crest, sponsor or
// squad number, so it copies no real kit and says nothing we don't know. Works for every player, photo or not.
// [shirt, lettering]
const KITS = {
  India: ['#1f6fc9', '#ffffff'], Australia: ['#f7c815', '#0b5c37'], England: ['#7fb9e6', '#10264f'], Pakistan: ['#0f7a43', '#ffffff'],
  'New Zealand': ['#23272b', '#ffffff'], 'South Africa': ['#0b7a4b', '#ffcf3f'], 'Sri Lanka': ['#1b3f94', '#ffc72c'], Bangladesh: ['#0a7350', '#ffffff'],
  'West Indies': ['#7b1230', '#ffd23f'], Zimbabwe: ['#cf1f2b', '#ffe14d'], Afghanistan: ['#2159c4', '#ffffff'], Ireland: ['#1d9a5b', '#ffffff'],
  Scotland: ['#3d2a78', '#ffffff'], Netherlands: ['#f47b20', '#2b1503'],
};

const words = (name) => String(name || '').replace(/\([^)]*\)/g, '').trim().split(/\s+/).filter(Boolean);
// "F du Plessis" -> "du Plessis", "Rashid Khan" -> "Khan"
export function surname(short) {
  const w = words(short);
  const rest = w.filter((x) => !/^[A-Z]+$/.test(x));
  if (rest.length === w.length) return w[w.length - 1] || '';
  return rest.join(' ') || w[w.length - 1];
}

export default function Shirt({ name, short, team }) {
  const id = useId();
  const [main, ink] = KITS[String(team || '').replace(/ Women$/, '')] || clubColours(team) || ['#2f7f93', '#ffffff'];
  const trim = teamColours(team);
  const last = surname(short || name).toUpperCase();
  const w = words(name);
  const initials = ((w[0] || '?')[0] + (w.length > 1 ? last[0] : '')).toUpperCase();
  // Letters are as wide as they need to be, so the size comes from the name's own width: W and M are wide, I is narrow.
  const ems = (t) => [...t].reduce((sum, ch) => sum + (/[WM]/.test(ch) ? 1.02 : /[I' .-]/.test(ch) ? 0.36 : 0.76), 0);
  const size = Math.min(20, (112 - last.length) / Math.max(ems(last), 1));
  const big = Math.min(72, 112 / ems(initials));
  const body = 'M88 34 C100 45 140 45 152 34 L181 45 C186 90 184 180 190 280 L50 280 C56 180 54 90 59 45 Z';
  const left = 'M60 45 C40 53 27 70 19 100 L7 148 C19 158 35 163 52 163 L58 112 Z';
  const right = 'M180 45 C200 53 213 70 221 100 L233 148 C221 158 205 163 188 163 L182 112 Z';
  return (
    <svg className="shirt" viewBox="0 0 240 272" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <path id={`${id}n`} d="M62 98 Q120 84 178 98" />
        <linearGradient id={`${id}s`} x1="0" x2="1"><stop offset="0" stopColor="#000" stopOpacity="0.28" /><stop offset="0.22" stopColor="#000" stopOpacity="0" /><stop offset="0.5" stopColor="#fff" stopOpacity="0.1" /><stop offset="0.78" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.28" /></linearGradient>
      </defs>
      {[left, right].map((d) => <path key={d} d={d} fill={main} />)}
      <path d={left} fill="#000" opacity="0.1" /><path d={right} fill="#000" opacity="0.1" />
      {trim.map((c, i) => <path key={`l${i}`} d={`M${9.5 + i * 1.3} ${140 - i * 6} Q30 ${157 - i * 6} ${53 + i * 0.6} ${156 - i * 6}`} fill="none" stroke={c} strokeWidth="6" />)}
      {trim.map((c, i) => <path key={`r${i}`} d={`M${230.5 - i * 1.3} ${140 - i * 6} Q210 ${157 - i * 6} ${187 - i * 0.6} ${156 - i * 6}`} fill="none" stroke={c} strokeWidth="6" />)}
      <path d={body} fill={main} />
      <path d={body} fill={`url(#${id}s)`} />
      <path d="M70 280 C76 240 72 215 64 190 M170 280 C164 240 168 215 176 190 M59 112 C64 120 72 126 82 128 M181 112 C176 120 168 126 158 128" fill="none" stroke="#000" strokeOpacity="0.13" strokeWidth="3" strokeLinecap="round" />
      <path d="M88 34 C96 22 144 22 152 34 C140 45 100 45 88 34 Z" fill="#000" opacity="0.32" />
      <path d="M88 34 C100 45 140 45 152 34" fill="none" stroke={trim[1]} strokeWidth="7" strokeLinecap="round" /><path d="M88 34 C100 45 140 45 152 34" fill="none" stroke={trim[0]} strokeWidth="2.5" strokeLinecap="round" />
      <g fill={ink} fontFamily="Poppins, sans-serif" fontWeight="600" textAnchor="middle">
        <text fontSize={size} letterSpacing="1"><textPath href={`#${id}n`} startOffset="50%">{last}</textPath></text>
        <text x="120" y="186" fontSize={big} letterSpacing="-1">{initials}</text>
      </g>
    </svg>
  );
}
