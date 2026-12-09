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
 * Slide 2: how much of what was in the sprint at completion was Done at completion.
 * Null when the sprint had no items at completion.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').DeliverySlide | null}
 */
export function delivery(input, ctx) {
  if (ctx.atEnd.length === 0) return null;
  const finished = ctx.atEnd.filter((i) => ctx.isDoneAt(i, ctx.end));
  const totalSize = round1(sum(ctx.atEnd.map(ctx.size)));
  const finishedSize = round1(sum(finished.map(ctx.size)));
  const pct = totalSize > 0 ? Math.round((finishedSize / totalSize) * 100) : 0;
  return {
    id: 'delivery',
    unit: ctx.unit,
    pct,
    finishedSize,
    unfinishedSize: round1(totalSize - finishedSize),
    totalSize,
    finishedItems: finished.length,
    totalItems: ctx.atEnd.length,
    verdict: verdictFor(pct),
    celebrate: pct >= 90,
    goals: splitGoals(input.sprint.goal),
  };
}
