// Wikidata sometimes gives one article two ESPNcricinfo ids (a second id for Steve Waugh, or a team-mate's id by
// mistake). Each article describes one person, so it goes to one id: a player we have matches for if there is one,
// the one whose name fits if there are several, else the lowest id, which is the oldest.
const words = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/\([^)]*\)/g, ' ').replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);

// How well a scorecard name ("SR Waugh", "Ayasha Rahman") fits an article title: 0 to 2.
function fit(name, title) {
  const a = words(name);
  const b = words(title);
  if (!a.length || !b.length || a[a.length - 1] !== b[b.length - 1]) return 0;
  if (a[0] === b[0]) return 2;
  return a[0][0] === b[0][0] ? 1 : 0;
}

// wiki: Map(cricinfo id -> { title }), register: Map(cricinfo id -> Cricsheet id), people: Map(site id -> { n }).
// -> the cricinfo ids that should not get their article.
export function spareIds(wiki, register, people) {
  const byTitle = new Map();
  for (const [cid, w] of wiki) {
    if (!byTitle.has(w.title)) byTitle.set(w.title, []);
    byTitle.get(w.title).push(cid);
  }
  const spare = new Set();
  for (const [title, cids] of byTitle) {
    if (cids.length < 2) continue;
    const known = (cid) => people.get(register.get(cid));
    const score = (cid) => (known(cid) ? 10 + fit(known(cid).n, title) : 0);
    const [, ...rest] = [...cids].sort((a, b) => score(b) - score(a) || Number(a) - Number(b));
    for (const cid of rest) spare.add(cid);
  }
  return spare;
}
