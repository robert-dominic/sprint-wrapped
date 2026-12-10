/**
 * Replaying an item's history: status, sprint membership and assignee at any moment.
 * Times may be ISO strings or ms numbers; ids are compared as strings.
 */

/** @param {string | number} t */
export const toMs = (t) => (typeof t === 'number' ? t : Date.parse(t));

/** @param {Array<number | string>} ids @param {number | string} id */
const hasId = (ids, id) => ids.some((x) => String(x) === String(id));

/**
 * Status id at time t, replayed from initialStatus. null before the item existed.
 * @param {import('../types.js').IssueInput} issue
 * @param {string | number} t
 * @returns {string | number | null}
 */
export function statusAt(issue, t) {
  const time = toMs(t);
  if (time < toMs(issue.created)) return null;
  let status = issue.initialStatus;
  for (const change of issue.statusHistory) {
    if (toMs(change.at) > time) break;
    status = change.to;
  }
  return status;
}

/**
 * The periods [from, to) the item belonged to a sprint, from creation onwards.
 * With no sprint history the item was created inside the sprint and never moved.
 * @param {import('../types.js').IssueInput} issue
 * @param {number | string} sprintId
 * @returns {Array<[number, number]>} `to` is Infinity while still in the sprint
 */
export function sprintIntervals(issue, sprintId) {
  const history = issue.sprintHistory;
  let inside = history.length ? hasId(history[0].sprintIdsBefore, sprintId) : true;
  let since = toMs(issue.created);
  const intervals = [];
  for (const change of history) {
    const at = toMs(change.at);
    const now = hasId(change.sprintIdsAfter, sprintId);
    if (inside && !now) intervals.push([since, at]);
    if (!inside && now) since = at;
    inside = now;
  }
  if (inside) intervals.push([since, Infinity]);
  return intervals;
}

/**
 * Whether the item was in the sprint at time t.
 * @param {import('../types.js').IssueInput} issue
 * @param {number | string} sprintId
 * @param {string | number} t
 * @returns {boolean}
 */
export function inSprintAt(issue, sprintId, t) {
  const time = toMs(t);
  return sprintIntervals(issue, sprintId).some(([from, to]) => time >= from && time < to);
}

/**
 * Sprint ids the item belonged to at time t (empty before creation).
 * @param {import('../types.js').IssueInput} issue
 * @param {string | number} t
 * @returns {Array<number | string>}
 */
export function sprintIdsAt(issue, t) {
  const time = toMs(t);
  if (time < toMs(issue.created)) return [];
  const history = issue.sprintHistory;
  let ids = history.length ? history[0].sprintIdsBefore : [];
  for (const change of history) {
    if (toMs(change.at) > time) break;
    ids = change.sprintIdsAfter;
  }
  return ids;
}

/**
 * Assignee at time t, replayed backwards from the first change (or the assignee at completion).
 * @param {import('../types.js').IssueInput} issue
 * @param {string | number} t
 * @returns {string | null}
 */
export function assigneeAt(issue, t) {
  const time = toMs(t);
  const history = issue.assigneeHistory;
  let assignee = history.length ? history[0].from : issue.assigneeId;
  for (const change of history) {
    if (toMs(change.at) > time) break;
    assignee = change.to;
  }
  return assignee;
}

/**
 * The periods the item spent in each status, clipped to the sprint window and to the
 * times it was in the sprint. Periods of zero length are dropped.
 * @param {import('../types.js').IssueInput} issue
 * @param {{ id: number | string, start: number, end: number }} sprint window in ms
 * @returns {Array<{ statusId: string | number, from: number, to: number, ms: number }>}
 */
export function timeline(issue, sprint) {
  const statusPeriods = [];
  let from = toMs(issue.created);
  let status = issue.initialStatus;
  for (const change of issue.statusHistory) {
    const at = toMs(change.at);
    statusPeriods.push([status, from, at]);
    status = change.to;
    from = at;
  }
  statusPeriods.push([status, from, Infinity]);

  const periods = [];
  for (const [inFrom, inTo] of sprintIntervals(issue, sprint.id)) {
    const a = Math.max(inFrom, sprint.start);
    const b = Math.min(inTo, sprint.end);
    if (b <= a) continue;
    for (const [statusId, sFrom, sTo] of statusPeriods) {
      const pFrom = Math.max(sFrom, a);
      const pTo = Math.min(sTo, b);
      if (pTo > pFrom) periods.push({ statusId, from: pFrom, to: pTo, ms: pTo - pFrom });
    }
  }
  return periods;
}

/**
 * Story points at time t, replayed from pointsHistory: before the first change, the first change's
 * `from`; with no changes, the current value.
 * @param {import('../types.js').IssueInput} issue
 * @param {string | number} t
 * @returns {number | null}
 */
export function pointsAt(issue, t) {
  const history = issue.pointsHistory ?? [];
  if (history.length === 0) return issue.points;
  const time = toMs(t);
  let points = history[0].from;
  for (const change of history) {
    if (toMs(change.at) > time) break;
    points = change.to;
  }
  return points;
}
