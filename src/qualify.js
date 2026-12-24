// Averages and rates only mean something over enough cricket, or a man with one Test leads the batting averages.
// The bar is the highest step that enough players clear: 30, or 15 in a league, where few have played long.
export const STEPS = { bat: [2000, 1000, 500, 250], bowl: [100, 50, 25, 10] };
export const RATES = new Set(['avg', 'bavg', 'sr', 'econ', 'bsr']);
export function bar(values, steps) {
  return steps.find((s) => values.filter((v) => v >= s).length >= (values.length > 1000 ? 30 : 15)) || steps[steps.length - 1];
}
