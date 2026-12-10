import { createContext } from './context.js';
import { lengthLabel, DAY_MS } from './util/time.js';
import { formatRange } from './util/labels.js';
import { overview } from './slides/overview.js';
import { delivery } from './slides/delivery.js';
import { scope } from './slides/scope.js';
import { time } from './slides/time.js';
import { bottlenecks } from './slides/bottlenecks.js';
import { team } from './slides/team.js';
import { unfinished } from './slides/unfinished.js';
import { velocity } from './slides/velocity.js';
import { quality } from './slides/quality.js';
import { summary } from './slides/summary.js';

/** Slides in story order. Later slides may read earlier results from ctx.results. */
export const SLIDES = [
  ['overview', overview],
  ['delivery', delivery],
  ['scope', scope],
  ['time', time],
  ['bottlenecks', bottlenecks],
  ['team', team],
  ['unfinished', unfinished],
  ['velocity', velocity],
  ['quality', quality],
  ['summary', summary],
];

/**
 * Turns one sprint's data into its story. Slides without enough data are left out; order is kept.
 * @param {import('./types.js').EngineInput} input
 * @returns {import('./types.js').Story}
 */
export function buildStory(input) {
  const ctx = createContext(input);
  const slides = [];
  for (const [id, build] of SLIDES) {
    const data = build(input, ctx);
    ctx.results[id] = data;
    if (data) slides.push(data);
  }
  return {
    sprint: {
      id: input.sprint.id,
      name: input.sprint.name,
      start: input.sprint.start,
      end: input.sprint.completed,
      days: Math.ceil(ctx.lengthMs / DAY_MS),
      length: lengthLabel(ctx.lengthMs),
      range: formatRange(input.sprint.start, input.sprint.completed),
      points: ctx.points,
      people: ctx.people,
    },
    slides,
  };
}
