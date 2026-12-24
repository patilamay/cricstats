// A player's form through a career: the average over the last SPAN innings, one value per innings.
// Batting: runs per dismissal, as averages are. Bowling: wickets per innings, so that higher is better for both.
export const SPAN = 20;
export const FEWEST = 30; // with fewer innings than this there is too little to call a trend

// list: [{ v, no }] oldest first. null until SPAN innings have been played, or when none of them ended in a dismissal.
export function formLine(list, bowl) {
  if (list.length < FEWEST) return null;
  let sum = 0;
  let outs = 0;
  return list.map((x, i) => {
    sum += x.v; outs += bowl || !x.no ? 1 : 0;
    if (i >= SPAN) { const y = list[i - SPAN]; sum -= y.v; outs -= bowl || !y.no ? 1 : 0; }
    return i < SPAN - 1 || !outs ? null : sum / outs;
  });
}
