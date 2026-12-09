import { toMs } from '../util/history.js';
import { median, sum, round1 } from '../util/stats.js';

/** Past sprints count as similar when their length is within this share of this sprint's. */
export const SIMILAR_LENGTH = 0.3;
export const MIN_PAST_SPRINTS = 3;
export const MAX_PAST_SPRINTS = 5;

/**
 * Slide 8: finished per sprint for recent similar-length sprints, in the story's unit.
 * Null with fewer than 3 similar past sprints.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').VelocitySlide | null}
 */
export function velocity(input, ctx) {
  const valueOf = (p) => (ctx.unit === 'points' ? p.finishedPoints : p.finished);
  const similar = input.pastSprints.filter((p) => {
    const length = toMs(p.completed) - toMs(p.start);
    return Math.abs(length - ctx.lengthMs) <= SIMILAR_LENGTH * ctx.lengthMs && valueOf(p) != null;
  });
  if (similar.length < MIN_PAST_SPRINTS) return null;

  const past = similar.slice(0, MAX_PAST_SPRINTS).reverse();
  const finished = ctx.atEnd.filter((i) => ctx.isDoneAt(i, ctx.end));
  const current = round1(sum(finished.map(ctx.size)));
  const usual = median(past.map(valueOf));
  const from = Math.round(usual);
  const to = Math.round(Math.max(usual, current));
  const word = ctx.unit === 'points' ? 'points' : 'items';

  return {
    id: 'velocity',
    unit: ctx.unit,
    series: [
      ...past.map((p) => ({ name: p.name, value: valueOf(p), current: false })),
      { name: input.sprint.name, value: current, current: true },
    ],
    usual,
    record: past.every((p) => current > valueOf(p)),
    tip: { from, to, text: from === to ? `Plan about ${from} ${word}` : `Plan about ${from} to ${to} ${word}` },
  };
}
