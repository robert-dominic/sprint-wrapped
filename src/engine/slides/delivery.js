import { splitGoals } from '../util/goals.js';
import { sum, round1 } from '../util/stats.js';

/**
 * Verdict for a delivery percentage.
 * @param {number} pct
 * @returns {string}
 */
export function verdictFor(pct) {
  if (pct >= 90) return 'Outstanding delivery';
  if (pct >= 75) return 'Solid delivery';
  if (pct >= 50) return 'Mixed delivery';
  return 'A tough sprint';
}

/**
 * Slide 2: how many of the items in the sprint at completion were Done at completion.
 * Points (as they were at completion) are a secondary detail, only when reliable.
 * Null when the sprint had no items at completion.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').DeliverySlide | null}
 */
export function delivery(input, ctx) {
  if (ctx.atEnd.length === 0) return null;
  const finished = ctx.atEnd.filter((i) => ctx.isDoneAt(i, ctx.end));
  const pct = Math.round((finished.length / ctx.atEnd.length) * 100);
  const pointsOf = (items) => round1(sum(items.map((i) => ctx.pointsAtEnd(i) ?? 0)));
  return {
    id: 'delivery',
    pct,
    finishedItems: finished.length,
    unfinishedItems: ctx.atEnd.length - finished.length,
    totalItems: ctx.atEnd.length,
    points: ctx.points.reliable
      ? { finished: pointsOf(finished), total: pointsOf(ctx.atEnd), missingCount: ctx.points.missing }
      : null,
    verdict: verdictFor(pct),
    celebrate: pct >= 90,
    goals: splitGoals(input.sprint.goal),
  };
}
