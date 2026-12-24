// The all-time lists a player's places come from (pipeline/ranks.js): which stats tab each is on, and what it counts.
export const LISTS = {
  r: ['batting', 'runs'], c100: ['batting', 'hundreds'], c50: ['batting', 'fifties'],
  wk: ['bowling', 'wickets'], w5: ['bowling', 'five-wicket hauls'], ct: ['fielding', 'catches'], st: ['fielding', 'stumpings'],
};
// "Test" for Men's Tests, "IPL" for a league.
export const compWord = (comp) => (comp.group === 'Leagues' ? comp.short : comp.short.replace(/s$/, ''));
export const listTitle = (comp, key) => `Most ${compWord(comp)} ${LISTS[key][1]}`;
// The whole list, sorted by that figure, with the player picked out.
export const listLink = (comp, key, id, team) => `/stats/${comp.id}/${LISTS[key][0]}?sort=${key}&player=${encodeURIComponent(id)}${team ? `&team=${encodeURIComponent(team)}` : ''}`;
export const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;

// Places for rows already sorted by `get`: level players share one, as they do in a player's own records.
export function places(sorted, get) {
  const out = [];
  sorted.forEach((r, i) => { const v = get(r); out.push(i && v != null && typeof v === 'number' && v === get(sorted[i - 1]) ? out[i - 1] : i + 1); });
  return out;
}
