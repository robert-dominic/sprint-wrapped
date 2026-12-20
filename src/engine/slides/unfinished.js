import { sum, round1 } from '../util/stats.js';

/**
 * Whether the item stayed in To Do-category statuses for all of its time in the sprint.
 */
function neverStarted(issue, ctx) {
  const columnTimes = ctx.columnTimes.get(issue.key);
  const startedColumns = ctx.input.columns.filter((c) => c.category !== 'todo').map((c) => c.name);
  return ctx.categoryOf(ctx.statusAtEnd(issue)) === 'todo' && startedColumns.every((name) => !columnTimes.get(name));
}

/**
 * Slide 7: what wasn't Done at completion, where it stopped and where it went. Counted in items;
 * points (at completion) only when reliable.
 * insight: "N of the M were added mid-sprint" or "N never started", whichever covers the larger
 * share, if it covers at least half. Null when everything finished.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').UnfinishedSlide | null}
 */
export function unfinished(input, ctx) {
  const open = ctx.atEnd.filter((i) => !ctx.isDoneAt(i, ctx.end));
  if (open.length === 0) return null;
  const bottleneckKeys = new Set((ctx.results.bottlenecks?.all ?? []).map((b) => b.key));

  const columns = input.columns.map((c) => c.name);
  const items = open.map((issue) => ({
    key: issue.key,
    summary: issue.summary,
    assigneeId: issue.assigneeId,
    points: ctx.pointsAtEnd(issue),
    stoppedIn: ctx.column(ctx.statusAtEnd(issue)).name,
    stoppedIndex: columns.indexOf(ctx.column(ctx.statusAtEnd(issue)).name),
    went: ctx.wentAfterCompletion(issue),
    alsoBottleneck: bottleneckKeys.has(issue.key),
    addedMidSprint: !ctx.inSprint(issue, ctx.start),
  }));

  const total = items.length;
  const addedCount = items.filter((i) => i.addedMidSprint).length;
  const neverCount = open.filter((i) => neverStarted(i, ctx)).length;
  const candidates = [
    { kind: 'added', count: addedCount, text: total === 1 ? 'It was added mid-sprint' : `${addedCount} of the ${total} ${addedCount === 1 ? 'was' : 'were'} added mid-sprint` },
    { kind: 'neverStarted', count: neverCount, text: total === 1 ? 'It never started' : `${neverCount} never started` },
  ].filter((c) => c.count > 0 && c.count * 2 >= total);
  const strongest = candidates.reduce((best, c) => (!best || c.count > best.count ? c : best), null);

  const toNext = items.filter((i) => i.went.kind === 'next').length;
  return {
    id: 'unfinished',
    columns,
    items,
    count: total,
    points: ctx.points.reliable
      ? { total: round1(sum(items.map((i) => i.points ?? 0))), missingCount: items.filter((i) => i.points == null).length }
      : null,
    toNext,
    toBacklog: total - toNext,
    nextSprintName: ctx.sprint.nextSprint?.name ?? null,
    insight: strongest && { ...strongest, total },
  };
}
