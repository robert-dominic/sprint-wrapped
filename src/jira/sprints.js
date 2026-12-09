import { route } from '@forge/api';
import { getJson, tryGetJson, jiraError } from './request.js';
import { isNoSprintSupport } from './boardRules.js';

/**
 * @typedef {Object} Sprint
 * @property {number} id
 * @property {string} name
 * @property {'active' | 'closed'} state
 * @property {string | null} start ISO date
 * @property {string | null} end ISO date (planned end)
 * @property {string | null} completed ISO date (actual completion, closed sprints only)
 */

/**
 * One page of a board's active and closed sprints, in Jira's order (by state, then backlog position).
 * @param {number} boardId
 * @param {{ startAt?: number, maxResults?: number }} [options]
 * @returns {Promise<{ sprints: Sprint[], isLast: boolean }>}
 */
export async function listSprints(boardId, { startAt = 0, maxResults = 50 } = {}) {
  const page = await getJson(
    route`/rest/agile/1.0/board/${boardId}/sprint?state=active,closed&startAt=${startAt}&maxResults=${maxResults}`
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
 * All active and closed sprints of a board, newest first (by start date, then id).
 * Jira can't sort by date, so every page is read; sprint pages are small and cheap.
 * @param {number} boardId
 * @returns {Promise<Sprint[]>}
 */
export async function listAllSprints(boardId) {
  const all = [];
  let startAt = 0;
  for (;;) {
    const { sprints, isLast } = await listSprints(boardId, { startAt });
    all.push(...sprints);
    if (isLast) break;
    startAt += sprints.length;
  }
  const time = (s) => (s.start ? Date.parse(s.start) : 0);
  return all.sort((a, b) => time(b) - time(a) || b.id - a.id);
}

/**
 * Work items in a sprint and how many are in a Done-category status now.
 * Sub-tasks are left out, as on Jira's own sprint reports.
 * @param {number} sprintId
 * @returns {Promise<{ done: number, total: number }>}
 */
export async function getSprintCounts(sprintId) {
  const jql = `sprint = ${Number(sprintId)} AND issuetype not in subTaskIssueTypes()`;
  let done = 0;
  let total = 0;
  let token;
  do {
    const page = await getJson(
      token
        ? route`/rest/api/3/search/jql?jql=${jql}&fields=status&maxResults=100&nextPageToken=${token}`
        : route`/rest/api/3/search/jql?jql=${jql}&fields=status&maxResults=100`
    );
    for (const issue of page.issues) {
      total += 1;
      if (issue.fields?.status?.statusCategory?.key === 'done') done += 1;
    }
    token = page.nextPageToken;
  } while (token);
  return { done, total };
}
