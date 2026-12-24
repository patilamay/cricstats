// Cricsheet sometimes gives one id to two people with the same name, a man and a woman (Hassan Nawaz of
// Pakistan and Hassan Nawaz of Singapore, for one). Nobody plays in both men's and women's matches, so an
// id belongs to whoever is met first, and the other person gets an id of their own: the same one with -w or -m.
// Two men, or two women, sharing an id can't be told apart this way.
export function idSplitter() {
  const owner = new Map(); // id -> 'male' | 'female'
  const split = new Set();
  // Changes the ids in a raw match before anything reads them.
  const fix = (raw) => {
    const info = raw.info || {};
    const people = info.registry && info.registry.people;
    if (!people || !info.gender) return raw;
    const playing = new Set(Object.values(info.players || {}).flat()); // umpires and referees stand in both
    for (const name of playing) {
      const id = people[name];
      if (!id) continue;
      if (!owner.has(id)) owner.set(id, info.gender);
      if (owner.get(id) === info.gender) continue;
      people[name] = `${id}-${info.gender === 'female' ? 'w' : 'm'}`;
      split.add(people[name]);
    }
    return raw;
  };
  return { fix, split };
}
