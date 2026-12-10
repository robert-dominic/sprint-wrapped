/** Pure JQL builders. Dates are calendar days (UTC) with a day of margin; callers filter exact times. */

const quote = (value) => `"${String(value).replace(/["\\]/g, '\\$&')}"`;

/**
 * Calendar day of an ISO time, shifted by whole days: "2026-11-23".
 * @param {string} iso
 * @param {number} [shiftDays]
 * @returns {string}
 */
export function jqlDay(iso, shiftDays = 0) {
  return new Date(Date.parse(iso) + shiftDays * 86400000).toISOString().slice(0, 10);
}

/**
 * Every item currently in a sprint, sub-tasks included (the engine skips them).
 * @param {number | string} sprintId
 */
export const sprintItemsJql = (sprintId) => `sprint = ${Number(sprintId)} ORDER BY key`;

/**
 * Items in a sprint without sub-tasks (Home counts and past sprints).
 * @param {number | string} sprintId
 */
export const sprintCountJql = (sprintId) => `sprint = ${Number(sprintId)} AND issuetype not in subTaskIssueTypes()`;

/**
 * Items that may have been removed from the sprint mid-way: in the project, updated since the day
 * before the start, and not in the sprint now. Their Sprint history decides.
 * @param {string} projectKey
 * @param {number | string} sprintId
 * @param {string} startIso
 */
export const removedCandidatesJql = (projectKey, sprintId, startIso) =>
  `project = ${quote(projectKey)} AND updated >= ${quote(jqlDay(startIso, -1))} AND (sprint is EMPTY OR sprint not in (${Number(sprintId)})) ORDER BY key`;

/**
 * Bugs created in the project around the sprint window (a day of margin on each side).
 * @param {string} projectKey
 * @param {string} startIso
 * @param {string} endIso
 */
export const bugsInWindowJql = (projectKey, startIso, endIso) =>
  `project = ${quote(projectKey)} AND issuetype = Bug AND created >= ${quote(jqlDay(startIso, -1))} AND created < ${quote(jqlDay(endIso, 2))} ORDER BY created`;

/**
 * Items by key (for the few removed items found among the candidates).
 * @param {string[]} keys
 */
export const keysJql = (keys) => `key in (${keys.map(quote).join(', ')}) ORDER BY key`;

/**
 * Unfinished items in a sprint, without sub-tasks (to count each person's load).
 * @param {number | string} sprintId
 */
export const openItemsJql = (sprintId) =>
  `sprint = ${Number(sprintId)} AND statusCategory != Done AND issuetype not in subTaskIssueTypes()`;
