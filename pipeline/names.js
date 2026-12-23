// Cricsheet writes players as on a scorecard ("RG Sharma"). Where Wikipedia gives the name people know
// ("Rohit Sharma"), these swap it in everywhere the site shows a player, so one player has one name.
// full: Map of player id -> full name.

const nameOf = (full, id, name) => (id && full.get(id)) || name;

// Lists whose rows carry an id and a name under `key` (stats, records, seasons, leader boards).
export function fullNames(rows, full, key = 'n') {
  for (const r of rows || []) if (r[key]) r[key] = nameOf(full, r.id, r[key]);
  return rows;
}

// One scorecard. `card.names` is that match's own list, name -> id: it's used for names inside text
// ("c RA Jadeja b JJ Bumrah"), and removed.
export function fullNamesInMatch(card, full) {
  const { names = {}, ...m } = card;
  const known = Object.keys(names).filter((n) => full.get(names[n]) && full.get(names[n]) !== n).sort((a, b) => b.length - a.length);
  const any = known.length ? new RegExp(`(?<![\\p{L}\\p{N}'-])(?:${known.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}'-])`, 'gu') : null;
  const text = (s) => (any && s ? s.replace(any, (n) => full.get(names[n])) : s);
  for (const inn of m.innings || []) {
    fullNames(inn.batting, full, 'name');
    fullNames(inn.bowling, full, 'name');
    for (const b of inn.batting || []) b.how = text(b.how);
    for (const f of inn.fow || []) f.batter = nameOf(full, names[f.batter], f.batter);
  }
  fullNames(m.pom, full, 'name');
  return m;
}
