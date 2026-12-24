// Where a player stands all time in one competition: { r: 2, c100: 1 } is second for runs and first for hundreds.
// Only the top 25, and only for tables that hold every player's whole career.
const KEYS = ['r', 'c100', 'c50', 'wk', 'w5', 'ct', 'st'];
export const TOP = 25;

// rows: career rows { id, r, c100, ... } or a league's { id, b, w, f }. -> Map of id -> ranks. Level players share a rank.
export function ranks(rows) {
  const out = new Map();
  const value = (row, k) => (row.b || row.w || row.f ? { r: row.b, c100: row.b, c50: row.b, wk: row.w, w5: row.w, ct: row.f, st: row.f }[k]?.[k] : row[k]) || 0;
  for (const k of KEYS) {
    const sorted = rows.map((row) => [row.id, value(row, k)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    let rank = 0;
    sorted.some(([id, v], i) => {
      if (!i || v !== sorted[i - 1][1]) rank = i + 1;
      if (rank > TOP) return true;
      out.set(id, { ...out.get(id), [k]: rank });
      return false;
    });
  }
  return out;
}
