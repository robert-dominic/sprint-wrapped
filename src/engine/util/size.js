/** Unit of size for the whole story: points or items. */

/** Share of items that must have points for the story to use points. */
export const POINTS_COVERAGE = 0.8;

/**
 * Points if at least 80% of the items in the sprint at completion have points (and the points
 * add up to more than 0); otherwise items.
 * @param {import('../types.js').IssueInput[]} itemsAtEnd
 * @returns {import('../types.js').Unit}
 */
export function chooseUnit(itemsAtEnd) {
  if (itemsAtEnd.length === 0) return 'items';
  const withPoints = itemsAtEnd.filter((i) => i.points != null);
  const total = withPoints.reduce((s, i) => s + i.points, 0);
  return withPoints.length / itemsAtEnd.length >= POINTS_COVERAGE && total > 0 ? 'points' : 'items';
}

/**
 * Size of one item: its points (0 when empty) in points mode, 1 in items mode.
 * @param {import('../types.js').IssueInput} issue
 * @param {import('../types.js').Unit} unit
 * @returns {number}
 */
export function sizeOf(issue, unit) {
  return unit === 'points' ? (issue.points ?? 0) : 1;
}
