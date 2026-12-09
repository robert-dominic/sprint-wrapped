import { columnGroup } from '../util/columns.js';
import { percentages, sum } from '../util/stats.js';

export const GROUP_LABELS = {
  waiting: 'Waiting to start',
  working: 'Being worked on',
  review: 'Waiting for review',
};

const SENTENCES = {
  waiting: (pct) => `Most item-time (${pct}%) was spent waiting to start.`,
  working: (pct) => `Most item-time (${pct}%) was spent being worked on.`,
  review: (pct) => `Most item-time (${pct}%) was spent waiting for review.`,
};

/**
 * Slide 4: where the item-time went, per board column and per group.
 * Null when no item spent time in a non-Done column.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').TimeSlide | null}
 */
export function time(input, ctx) {
  const perColumn = input.columns
    .map((column) => ({
      name: column.name,
      group: columnGroup(column),
      ms: sum(ctx.issues.map((i) => ctx.columnTimes.get(i.key).get(column.name) ?? 0)),
    }))
    .filter((c) => c.group != null);

  const totalMs = sum(perColumn.map((c) => c.ms));
  if (totalMs === 0) return null;

  const groupIds = ['waiting', 'working', 'review'].filter((g) => perColumn.some((c) => c.group === g));
  const groupMs = groupIds.map((g) => sum(perColumn.filter((c) => c.group === g).map((c) => c.ms)));
  const groupPct = percentages(groupMs);
  const groups = groupIds.map((id, i) => ({ id, label: GROUP_LABELS[id], ms: groupMs[i], pct: groupPct[i] }));
  const columnPct = percentages(perColumn.map((c) => c.ms));
  const headline = groups.reduce((best, g) => (g.ms > best.ms ? g : best));

  return {
    id: 'time',
    totalMs,
    groups,
    columns: perColumn.map((c, i) => ({ ...c, pct: columnPct[i] })),
    headline: { id: headline.id, label: headline.label, pct: headline.pct },
    sentence: SENTENCES[headline.id](headline.pct),
  };
}
