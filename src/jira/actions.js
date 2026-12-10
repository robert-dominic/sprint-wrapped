import { route } from '@forge/api';
import { tryRequest, jiraError } from './request.js';
import { ActionError, humanMessage } from './errors.js';
import { createIssueBody, issueLinkBody, commentBody, moveToSprintBody } from '../engine/actions/payloads.js';
import { pickIssueType, pickLinkType } from './actionRules.js';

/**
 * Calls Jira as the user. A failure is logged (path, status, Jira's message) and thrown as an
 * ActionError with a human message for this action.
 * @param {string} action an action name from errors.js (create, link, sprint, assign, …)
 * @param {import('@forge/api').Route} path
 * @param {{ method?: 'GET' | 'POST' | 'PUT', body?: unknown }} [options]
 */
export async function callJira(action, path, options) {
  const result = await tryRequest(path, options);
  if (result.ok) return result.data;
  jiraError(path, result);
  throw new ActionError(humanMessage(action, result.status, result.message), result.status);
}

/**
 * The work type for action items in this project: Task, else the first standard type.
 * @param {string} projectKey
 * @returns {Promise<{ id: string, name: string }>}
 */
export async function actionIssueType(projectKey) {
  const types = await callJira('create', route`/rest/api/3/project/${projectKey}/statuses`);
  const type = pickIssueType(types.map((t) => ({ id: t.id, name: t.name, subtask: t.subtask })));
  if (!type) throw new ActionError('This project has no work type that action items can use.');
  return type;
}

/**
 * Creates the action item as the user.
 * @param {Parameters<typeof createIssueBody>[0]} item
 * @returns {Promise<{ id: string, key: string }>}
 */
export async function createIssue(item) {
  const created = await callJira('create', route`/rest/api/3/issue`, { method: 'POST', body: createIssueBody(item) });
  return { id: created.id, key: created.key };
}

/**
 * Links the new item to the stuck one with "Relates" (or the site's first link type).
 * @param {string} newKey
 * @param {string} fromKey
 */
export async function linkIssues(newKey, fromKey) {
  const { issueLinkTypes = [] } = await callJira('link', route`/rest/api/3/issueLinkType`);
  const typeName = pickLinkType(issueLinkTypes);
  if (!typeName) throw new ActionError('This Jira site has no link types, so the item was not linked.');
  await callJira('link', route`/rest/api/3/issueLink`, { method: 'POST', body: issueLinkBody(typeName, newKey, fromKey) });
}

/**
 * Moves work items into a sprint (agile API).
 * @param {number} sprintId
 * @param {string[]} keys
 */
export async function moveToSprint(sprintId, keys) {
  await callJira('sprint', route`/rest/agile/1.0/sprint/${sprintId}/issue`, { method: 'POST', body: moveToSprintBody(keys) });
}

/**
 * Assigns a work item as the user.
 * @param {string} key
 * @param {string} accountId
 */
export async function assign(key, accountId) {
  await callJira('assign', route`/rest/api/3/issue/${key}/assignee`, { method: 'PUT', body: { accountId } });
}

/**
 * Adds a plain-text comment (sent as ADF) as the user.
 * @param {string} key
 * @param {string} text
 */
export async function addComment(key, text) {
  await callJira('comment', route`/rest/api/3/issue/${key}/comment`, { method: 'POST', body: commentBody(text) });
}
