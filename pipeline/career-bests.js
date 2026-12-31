// Some old matches are missing, so a famous innings can be too, though the player's career figures have it. Those are added, without a match to open.
export function withCareerBests(records, rows) {
  const add = (list, bests, order) => {
    const have = new Set(list.map((x) => `${x.id} ${x.runs} ${x.wkts ?? ''}`));
    const last = list[list.length - 1];
    const more = bests.filter((x) => (!last || order(x, last) <= 0) && !have.has(`${x.id} ${x.runs} ${x.wkts ?? ''}`));
    return [...list, ...more].sort(order).slice(0, Math.max(list.length, 25));
  };
  const who = (r) => ({ id: r.id, name: r.n, team: r.t[0] });
  return {
    ...records,
    highestScores: add(records.highestScores, rows.filter((r) => r.hs).map((r) => ({ ...who(r), runs: r.hs, no: !!r.hsNo })), (a, b) => b.runs - a.runs),
    bestFigures: add(records.bestFigures, rows.filter((r) => r.bbi).map((r) => { const [wkts, runs] = r.bbi.split('/').map(Number); return { ...who(r), wkts, runs }; }), (a, b) => b.wkts - a.wkts || a.runs - b.runs),
  };
}
