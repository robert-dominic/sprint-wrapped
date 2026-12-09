/**
 * Median of a list of numbers. Does not change the input.
 * @param {number[]} numbers
 * @returns {number | null} null when the list is empty
 */
export function median(numbers) {
  if (numbers.length === 0) return null;
  const sorted = [...numbers].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Sum of a list of numbers.
 * @param {number[]} numbers
 * @returns {number}
 */
export function sum(numbers) {
  return numbers.reduce((total, n) => total + n, 0);
}

/**
 * Whole-number percentages of each value's share, adding up to exactly 100
 * (largest remainder method). All zeros when the total is 0.
 * @param {number[]} values
 * @returns {number[]}
 */
export function percentages(values) {
  const total = sum(values);
  if (total <= 0) return values.map(() => 0);
  const exact = values.map((v) => (v / total) * 100);
  const result = exact.map(Math.floor);
  let left = 100 - sum(result);
  const order = exact
    .map((v, i) => ({ i, rest: v - Math.floor(v) }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    result[i] += 1;
    left -= 1;
  }
  return result;
}

/**
 * Rounds to at most one decimal (11.5 stays 11.5, 41 stays 41).
 * @param {number} n
 * @returns {number}
 */
export function round1(n) {
  return Math.round(n * 10) / 10;
}
