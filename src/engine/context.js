import { toMs, statusAt, inSprintAt, sprintIdsAt, timeline, pointsAt } from './util/history.js';
import { columnOf, columnGroup } from './util/columns.js';
import { pointsInfo } from './util/size.js';
import { sprintTimeLabel, durationLabel } from './util/time.js';
import { peopleInvolved } from './util/people.js';

/** How long after completion we look for Jira's "carry over to the next sprint" change. */
export const CARRY_OVER_GRACE_MS = 10 * 60 * 1000;

/**
 * Everything the slides share, computed once from the input. Sub-tasks are dropped here,
 * so no slide ever sees them.
 * @param {import('./types.js').EngineInput} input
 */
export function createContext(input) {
  const { sprint } = input;
  const start = toMs(sprint.start);
  const end = toMs(sprint.completed);
  const lengthMs = end - start;
  const issues = input.issues.filter((i) => !i.isSubtask);
  const window = { id: sprint.id, start, end };

  const categoryOf = (statusId) => input.statuses[String(statusId)]?.category ?? 'todo';
  const column = (statusId) => columnOf(statusId, input.columns, input.statuses);
  const inSprint = (issue, t) => inSprintAt(issue, sprint.id, t);
  const isDoneAt = (issue, t) => {
    const status = statusAt(issue, t);
    return status != null && categoryOf(status) === 'done';
  };

  const atEnd = issues.filter((i) => inSprint(i, end));
  const pointsAtEnd = (issue) => pointsAt(issue, end);
  const points = pointsInfo(atEnd.map(pointsAtEnd));

  /** Time-slide group of each column name seen (waiting / working / review). */
  const columnGroups = new Map();
  /** Time per non-Done column for each item, within the window and while in the sprint. */
  const columnTimes = new Map(
    issues.map((issue) => {
      const times = new Map();
      for (const period of timeline(issue, window)) {
        const col = column(period.statusId);
        const group = columnGroup(col);
        if (group == null) continue;
        columnGroups.set(col.name, group);
        times.set(col.name, (times.get(col.name) ?? 0) + period.ms);
      }
      return [issue.key, times];
    })
  );

  /**
   * Where an item went when the sprint completed: a sprint id that appears just after completion
   * means it was carried over; otherwise it went to the backlog.
   * @returns {import('./types.js').WentTo}
   */
  const wentAfterCompletion = (issue) => {
    const before = sprintIdsAt(issue, end).map(String);
    const added = sprintIdsAt(issue, end + CARRY_OVER_GRACE_MS).find((id) => !before.includes(String(id)));
    if (added == null) return { kind: 'backlog' };
    const isNext = sprint.nextSprint && String(sprint.nextSprint.id) === String(added);
    return { kind: 'next', sprintId: added, sprintName: isNext ? sprint.nextSprint.name : null };
  };

  const ctx = {
    input,
    sprint,
    start,
    end,
    lengthMs,
    window,
    issues,
    atEnd,
    /** Points are secondary: shown only when points.reliable. */
    points,
    pointsAtEnd,
    categoryOf,
    column,
    inSprint,
    isDoneAt,
    statusAtEnd: (issue) => statusAt(issue, end),
    columnTimes,
    columnGroups,
    wentAfterCompletion,
    dayLabel: (t) => sprintTimeLabel(toMs(t) - start, lengthMs),
    duration: (ms) => durationLabel(ms, lengthMs),
    /** Results of the slides already built, by id (null when skipped). */
    results: {},
  };
  ctx.people = peopleInvolved(input, ctx);
  return ctx;
}
