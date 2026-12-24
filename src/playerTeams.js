// Which of a player's teams to name at the top of the page. Up to four are all shown; a longer list becomes the country
// and the two league sides they played most for, with the rest behind a button, grouped by league.
export const SHOW_ALL = 4;

// comps: [{ id, short, group }] the player has figures in; of(id): their teams there; games: { team: matches }.
export function playerTeams({ country, comps, of, games = {} }) {
  const all = [...new Set([...(country ? [country] : []), ...comps.flatMap((c) => of(c.id) || [])])];
  if (all.length <= SHOW_ALL) return { all, shown: all, more: 0, groups: [] };
  const clubs = [...new Set(comps.filter((c) => c.group === 'Leagues').flatMap((c) => of(c.id) || []))].filter((t) => t !== country);
  const most = [...clubs].sort((a, b) => (games[b] || 0) - (games[a] || 0));
  const shown = country ? [country, ...most.slice(0, 2)] : most.slice(0, 3);
  const groups = [];
  const add = (name, teams) => {
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push(g = { name, teams: [] });
    for (const t of teams) if (!g.teams.includes(t)) g.teams.push(t);
  };
  if (country) add('International', [country]);
  for (const c of comps) add(c.group === 'Leagues' ? c.short : 'International', of(c.id) || []);
  for (const g of groups) if (g.name !== 'International') g.teams.sort((a, b) => (games[b] || 0) - (games[a] || 0));
  return { all, shown, more: all.length - shown.length, groups: groups.filter((g) => g.teams.length) };
}

// Which competition's charts the page opens on: the international format they played most, or for a league player the
// league. One with a full career chart is preferred, unless it's a sideline (under half the innings of the main one).
export function firstChoice(choices, inns, hasChart) {
  const intl = choices.filter((c) => c.group !== 'Leagues');
  const pool = [...(intl.length ? intl : choices)].sort((a, b) => inns(b) - inns(a));
  return pool.find((c) => hasChart(c) && inns(c) * 2 >= inns(pool[0])) || pool[0];
}
