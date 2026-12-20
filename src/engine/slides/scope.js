import { toMs, sprintIntervals, sprintIdsAt } from '../util/history.js';

/**
 * Who made the change that put the item into the sprint at time t:
 * the sprint-history entry at t, or the creator when it was created inside the sprint.
 */
function joinedBy(issue, t) {
  const change = issue.sprintHistory.find((c) => toMs(c.at) === t);
  return change ? change.by : issue.creatorId;
}

/**
 * Where an item went when it left the sprint at time t: another sprint or the backlog.
 * @returns {import('../types.js').WentTo}
 */
function wentWhenLeft(issue, t, ctx) {
  const before = sprintIdsAt(issue, t - 1).map(String);
  const added = sprintIdsAt(issue, t).find((id) => !before.includes(String(id)));
  if (added == null) return { kind: 'backlog' };
  const next = ctx.sprint.nextSprint;
  const isNext = next && String(next.id) === String(added);
  return { kind: 'next', sprintId: added, sprintName: isNext ? next.name : null };
}

/**
 * Slide 3: how the plan changed after the start. Null when nothing was added or removed.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').ScopeSlide | null}
 */
export function scope(input, ctx) {
  const added = [];
  const removed = [];
  let plannedAtStart = 0;

  for (const issue of ctx.issues) {
    if (ctx.inSprint(issue, ctx.start)) plannedAtStart += 1;
    const intervals = sprintIntervals(issue, ctx.sprint.id);

    const join = intervals.find(([from]) => from > ctx.start && from < ctx.end);
    if (join) {
      const t = join[0];
      added.push({ key: issue.key, summary: issue.summary, by: joinedBy(issue, t), at: new Date(t).toISOString(), day: ctx.dayLabel(t), finished: ctx.inSprint(issue, ctx.end) && ctx.isDoneAt(issue, ctx.end) });
    }

    if (!ctx.inSprint(issue, ctx.end)) {
      const leave = [...intervals].reverse().find(([, to]) => to > ctx.start && to < ctx.end);
      if (leave) {
        const t = leave[1];
        const change = issue.sprintHistory.find((c) => toMs(c.at) === t);
        removed.push({
          key: issue.key,
          summary: issue.summary,
          by: change?.by ?? null,
          at: new Date(t).toISOString(),
          day: ctx.dayLabel(t),
          went: wentWhenLeft(issue, t, ctx),
        });
      }
    }
  }

  if (added.length === 0 && removed.length === 0) return null;
  const atEnd = ctx.atEnd.length;
  const byTime = (a, b) => Date.parse(a.at) - Date.parse(b.at);
  return {
    id: 'scope',
    plannedAtStart,
    atEnd,
    netPct: plannedAtStart > 0 ? Math.round(((atEnd - plannedAtStart) / plannedAtStart) * 100) : null,
    added: added.sort(byTime),
    removed: removed.sort(byTime),
  };
}
