import { route } from '@forge/api';
import { getJson, tryGetJson, jiraError } from './request.js';
import { isNoSprintSupport } from './boardRules.js';
import { pickNextSprint, pickPastSprints } from './sprintRules.js';
import { sprintCountJql } from './jql.js';
import { searchAll } from './search.js';
import { fetchChangelogs } from './changelogs.js';
import { mapWithLimit } from './limit.js';
import { countAtCompletion } from '../engine/normalize.js';

/**
 * @typedef {Object} Sprint
 * @property {number} id
 * @property {string} name
 * @property {'active' | 'closed' | 'future'} state
 * @property {string | null} start ISO date
 * @property {string | null} end ISO date (planned end)
 * @property {string | null} completed ISO date (actual completion, closed sprints only)
 */

const CONCURRENCY = 5;

/**
 * One page of a board's sprints, in Jira's order (by state, then backlog position).
 * @param {number} boardId
 * @param {{ startAt?: number, maxResults?: number, state?: string }} [options]
 * @returns {Promise<{ sprints: Sprint[], isLast: boolean }>}
 */
export async function listSprints(boardId, { startAt = 0, maxResults = 50, state = 'active,closed' } = {}) {
  const page = await getJson(
    route`/rest/agile/1.0/board/${boardId}/sprint?state=${state}&startAt=${startAt}&maxResults=${maxResults}`
  );
  return {
    sprints: page.values.map((s) => ({
      id: s.id,
      name: s.name,
      state: s.state,
      start: s.startDate ?? null,
      end: s.endDate ?? null,
      completed: s.completeDate ?? null,
    })),
    isLast: page.isLast || page.values.length === 0,
  };
}

/**
 * Whether a board supports sprints, and whether it has any active or closed ones.
 * A Kanban board answers 400 "does not support sprints"; any other failure is logged and thrown.
 * @param {number} boardId
 * @returns {Promise<{ supported: boolean, hasSprints: boolean }>}
 */
export async function probeSprints(boardId) {
  const path = route`/rest/agile/1.0/board/${boardId}/sprint?state=active,closed&maxResults=1`;
  const result = await tryGetJson(path);
  if (result.ok) return { supported: true, hasSprints: result.data.values.length > 0 };
  if (isNoSprintSupport(result)) return { supported: false, hasSprints: false };
  throw jiraError(path, result);
}

/**
 * All sprints of a board in the given states, in Jira's board order (state, then backlog position).
 * @param {number} boardId
 * @param {string} [state]
 * @returns {Promise<Sprint[]>}
 */
async function listSprintsInBoardOrder(boardId, state) {
  const all = [];
  let startAt = 0;
  for (;;) {
    const { sprints, isLast } = await listSprints(boardId, { startAt, state });
    all.push(...sprints);
    if (isLast) return all;
    startAt += sprints.length;
  }
}

/**
 * All sprints of a board in the given states, newest first (by start date, then id).
 * Jira can't sort by date, so every page is read; sprint pages are small and cheap.
 * @param {number} boardId
 * @param {string} [state]
 * @returns {Promise<Sprint[]>}
 */
export async function listAllSprints(boardId, state = 'active,closed') {
  const all = await listSprintsInBoardOrder(boardId, state);
  const time = (s) => (s.start ? Date.parse(s.start) : 0);
  return all.sort((a, b) => time(b) - time(a) || b.id - a.id);
}

/**
 * One sprint, raw from GET /rest/agile/1.0/sprint/{id} (name, goal, dates, state, originBoardId).
 * @param {number} sprintId
 */
export async function getSprint(sprintId) {
  return getJson(route`/rest/agile/1.0/sprint/${sprintId}`);
}

/**
 * Work items in a sprint (sub-tasks left out) and how many were Done: at completion for a closed
 * sprint (replayed from status changelogs), now for an active one. Also the share of finished
 * items that were Bugs.
 * @param {{ id: number, state: string, completed: string | null }} sprint
 * @param {Object<string, { category: string }>} statuses all site statuses
 * @returns {Promise<{ done: number, total: number, bugFixShare: number | null }>}
 */
export async function getSprintCounts(sprint, statuses) {
  const issues = await searchAll(sprintCountJql(sprint.id), ['status', 'issuetype']);
  const closed = sprint.state === 'closed' && sprint.completed;
  const changelogs = closed && issues.length ? await fetchChangelogs(issues.map((i) => i.id), ['status']) : {};
  return countAtCompletion(issues, changelogs, closed ? sprint.completed : new Date().toISOString(), statuses);
}

/**
 * The sprint after this one on the same board: an active sprint (not this one), else the first
 * future sprint in board order, else null.
 * @param {number} boardId
 * @param {number} sprintId
 * @returns {Promise<{ id: number, name: string } | null>}
 */
export async function nextSprintAfter(boardId, sprintId) {
  return pickNextSprint(await listSprintsInBoardOrder(boardId, 'active,future'), sprintId);
}

/**
 * Up to `limit` closed sprints completed before this one, newest first, with their finished
 * items and bug-fix share at their own completion.
 * @param {number} boardId
 * @param {number} sprintId
 * @param {string} completedIso
 * @param {Object<string, { category: string }>} statuses
 * @param {number} [limit]
 * @returns {Promise<import('../engine/types.js').PastSprint[]>}
 */
export async function pastSprints(boardId, sprintId, completedIso, statuses, limit = 6) {
  const past = pickPastSprints(await listAllSprints(boardId, 'closed'), sprintId, completedIso, limit);
  return mapWithLimit(past, CONCURRENCY, async (s) => {
    const { done, bugFixShare } = await getSprintCounts(s, statuses);
    return { id: s.id, name: s.name, start: s.start, completed: s.completed, finished: done, bugFixShare };
  });
}
