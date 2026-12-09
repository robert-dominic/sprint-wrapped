import { formatRange } from '../util/labels.js';
import { lengthLabel } from '../util/time.js';
import { splitGoals } from '../util/goals.js';

/**
 * Slide 1: who, when, how much.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').OverviewSlide}
 */
export function overview(input, ctx) {
  return {
    id: 'overview',
    name: input.sprint.name,
    range: formatRange(input.sprint.start, input.sprint.completed),
    length: lengthLabel(ctx.lengthMs),
    itemCount: ctx.atEnd.length,
    goals: splitGoals(input.sprint.goal),
    people: ctx.people,
  };
}
