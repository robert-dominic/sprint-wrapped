import { searchAll } from './search.js';
import { fetchChangelogs } from './changelogs.js';
import { sprintItemsJql, removedCandidatesJql, bugsInWindowJql, keysJql } from './jql.js';
import { wasEverInSprint } from '../engine/normalize.js';

const BASE_FIELDS = ['summary', 'issuetype', 'status', 'assignee', 'creator', 'created', 'priority', 'parent', 'comment'];

/**
 * Changelog fields the engine needs: status, assignee, the Sprint field and the points field(s).
 * @param {{ sprintFieldId: string | null, pointsFieldIds: string[] }} fields
 */
const historyFields = (fields) => ['status', 'assignee', fields.sprintFieldId, ...fields.pointsFieldIds].filter(Boolean).slice(0, 10);

/**
 * Every item that was in the sprint at any moment, with full changelogs (status, assignee, Sprint,
 * points). `sprint = id` misses items removed mid-sprint, so project items updated since the start
 * that are not in the sprint now are checked against their Sprint history.
 * @param {string} projectKey
 * @param {number} sprintId
 * @param {string} startIso
 * @param {{ sprintFieldId: string | null, pointsFieldIds: string[] }} fields
 * @returns {Promise<{ issues: Array<{ id: string, key: string, fields: any }>, changelogs: Object<string, any[]> }>}
 */
export async function searchSprintIssues(projectKey, sprintId, startIso, fields) {
  const searchFields = [...BASE_FIELDS, ...fields.pointsFieldIds, ...(fields.sprintFieldId ? [fields.sprintFieldId] : [])];
  const inSprint = await searchAll(sprintItemsJql(sprintId), searchFields);
  let removed = [];
  if (fields.sprintFieldId) {
    const candidates = await searchAll(removedCandidatesJql(projectKey, sprintId, startIso), ['created']);
    if (candidates.length) {
      const sprintLogs = await fetchChangelogs(candidates.map((i) => i.id), [fields.sprintFieldId]);
      const keys = candidates.filter((i) => wasEverInSprint(sprintLogs[String(i.id)] ?? [], fields.sprintFieldId, sprintId)).map((i) => i.key);
      if (keys.length) removed = await searchAll(keysJql(keys), searchFields);
    }
  }
  const issues = [...inSprint, ...removed];
  const changelogs = issues.length ? await fetchChangelogs(issues.map((i) => i.id), historyFields(fields)) : {};
  return { issues, changelogs };
}

/**
 * Project Bugs created around the sprint window, with their status changelogs (for when each
 * reached Done). normalizeBugs keeps only those created inside the exact window.
 * @param {string} projectKey
 * @param {string} startIso
 * @param {string} completedIso
 */
export async function searchBugsInWindow(projectKey, startIso, completedIso) {
  const bugs = await searchAll(bugsInWindowJql(projectKey, startIso, completedIso), ['summary', 'status', 'created', 'priority', 'assignee']);
  const changelogs = bugs.length ? await fetchChangelogs(bugs.map((i) => i.id), ['status']) : {};
  return { bugs, changelogs };
}
