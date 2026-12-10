import { route } from '@forge/api';
import { tryRequest } from './request.js';
import { callJira } from './actions.js';
import { searchAll } from './search.js';
import { openItemsJql } from './jql.js';

/**
 * Up to 50 people who can be assigned this work item (people only: apps and inactive accounts
 * are left out).
 * The docs mark `query` as required; Jira answers without it, so it is sent empty only if Jira
 * refuses the request without it.
 * @param {string} issueKey
 * @returns {Promise<Array<{ accountId: string, name: string, avatarUrl: string | null }>>}
 */
export async function assignableUsers(issueKey) {
  const plain = route`/rest/api/3/user/assignable/search?issueKey=${issueKey}&maxResults=50`;
  const first = await tryRequest(plain);
  const users = first.ok
    ? first.data
    : first.status === 400
      ? await callJira('assignees', route`/rest/api/3/user/assignable/search?issueKey=${issueKey}&query=&maxResults=50`)
      : await callJira('assignees', plain);
  return (users ?? [])
    .filter((u) => u.accountType === 'atlassian' && u.active !== false)
    .map((u) => ({ accountId: u.accountId, name: u.displayName, avatarUrl: u.avatarUrls?.['48x48'] ?? null }));
}

/**
 * How many unfinished work items each person has in a sprint (sub-tasks left out).
 * @param {number} sprintId
 * @returns {Promise<Object<string, number>>} account id → count
 */
export async function openItemsByPerson(sprintId) {
  const issues = await searchAll(openItemsJql(sprintId), ['assignee']);
  const counts = {};
  for (const issue of issues) {
    const id = issue.fields.assignee?.accountId;
    if (id) counts[id] = (counts[id] ?? 0) + 1;
  }
  return counts;
}
