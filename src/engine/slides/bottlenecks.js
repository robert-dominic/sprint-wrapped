import { median } from '../util/stats.js';
import { inColumn } from '../util/labels.js';
import { plural } from '../util/plural.js';

/** A column needs this many items through it to use its own median. */
export const MIN_ITEMS_FOR_COLUMN_MEDIAN = 3;
/** Bottleneck: at least this many times the usual time... */
export const USUAL_FACTOR = 2;
/** ...and at least this share of the sprint's length. */
export const MIN_SHARE_OF_SPRINT = 0.05;

/**
 * How a bottleneck's time reads after its duration: "1.7 days before it started" for a column
 * where work waits to start (To Do), else "in review", "in QA" (inColumn).
 * @param {string} column
 * @param {string | undefined} group
 */
export function whereFor(column, group) {
  return group === 'waiting' ? 'before it started' : inColumn(column);
}

/**
 * Slide 5: items stuck in a column much longer than usual.
 * usual(column) = median time in that column across items; with fewer than 3 items through it,
 * the median of all non-Done waits on the board. Ranked by time over the usual.
 * Null when there are none.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').BottlenecksSlide | null}
 */
export function bottlenecks(input, ctx) {
  const waits = [];
  for (const issue of ctx.issues) {
    for (const [column, ms] of ctx.columnTimes.get(issue.key)) {
      if (ms > 0) waits.push({ issue, column, ms });
    }
  }
  const boardMedian = median(waits.map((w) => w.ms));
  const usualFor = new Map();
  for (const column of new Set(waits.map((w) => w.column))) {
    const times = waits.filter((w) => w.column === column).map((w) => w.ms);
    usualFor.set(column, times.length >= MIN_ITEMS_FOR_COLUMN_MEDIAN ? median(times) : boardMedian);
  }

  const minMs = MIN_SHARE_OF_SPRINT * ctx.lengthMs;
  const all = waits
    .map((w) => ({ ...w, usual: usualFor.get(w.column) }))
    .filter((w) => w.ms >= USUAL_FACTOR * w.usual && w.ms >= minMs)
    .sort((a, b) => b.ms - b.usual - (a.ms - a.usual) || a.issue.key.localeCompare(b.issue.key))
    .map(({ issue, column, ms, usual }) => {
      const atEnd = ctx.inSprint(issue, ctx.end);
      const done = ctx.isDoneAt(issue, ctx.end);
      return {
        key: issue.key,
        summary: issue.summary,
        assigneeId: issue.assigneeId,
        column,
        where: whereFor(column, ctx.columnGroups.get(column)),
        group: ctx.columnGroups.get(column),
        timeMs: ms,
        usualMs: usual,
        label: ctx.duration(ms),
        usualLabel: ctx.duration(usual),
        finished: atEnd && done,
        alsoUnfinished: atEnd && !done,
      };
    });

  if (all.length === 0) return null;
  const first = all[0];
  const title = first.group === 'waiting' ? 'Work waited too long to start' : `Work got stuck ${first.where}`;
  const sentence = `${plural(all.length, 'item')} took far longer than this team's usual.${all.length > 2 ? ' The worst 2:' : ''}`;
  return { id: 'bottlenecks', title, sentence, all, top: all.slice(0, 2), more: Math.max(0, all.length - 2) };
}
