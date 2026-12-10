/**
 * Size rule: items lead everywhere. Points are a secondary detail, shown only when reliable.
 */

/** Share of items that must have points for points to be shown. */
export const POINTS_COVERAGE = 0.8;

/**
 * Whether story points are reliable for this sprint: at least 80% of the items in the sprint at
 * completion had points then (and they add up to more than 0).
 * @param {Array<number | null>} pointsAtEnd points of each item at completion
 * @returns {{ reliable: boolean, coverage: number, missing: number }}
 *   coverage 0..1 (share with points), missing = items without points
 */
export function pointsInfo(pointsAtEnd) {
  const total = pointsAtEnd.length;
  const withPoints = pointsAtEnd.filter((p) => p != null);
  const coverage = total === 0 ? 0 : withPoints.length / total;
  const sumPoints = withPoints.reduce((s, p) => s + p, 0);
  return {
    reliable: total > 0 && coverage >= POINTS_COVERAGE && sumPoints > 0,
    coverage,
    missing: total - withPoints.length,
  };
}
