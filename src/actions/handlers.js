import { getStory } from '../storage/cache.js';
import { getActions, saveActions, saveCreated, saveReassigned, getGoals, saveGoal } from '../storage/actions.js';
import { keysWithoutSprint, withSprintNames } from '../storage/records.js';
import { searchAll } from '../jira/search.js';
import { getFields } from '../jira/meta.js';
import { keysJql } from '../jira/jql.js';
import { currentSprintName } from '../jira/sprintRules.js';
import { sprintInProject } from '../wrap/steps.js';
import { nextSprintAfter } from '../jira/sprints.js';
import { actionIssueType, createIssue, linkIssues, moveToSprint, assign, addComment } from '../jira/actions.js';
import { assignableUsers, openItemsByPerson } from '../jira/users.js';
import { ActionError } from '../jira/errors.js';
import { suggestActionItem } from '../engine/actions/suggest.js';
import { checkTitle, checkDueDate, checkNote } from '../engine/actions/payloads.js';
import { findBottleneck, findUnfinished, checkGoal } from './storyItems.js';

const MAX_DESCRIPTION = 10000;

/**
 * The wrapped story of a sprint of this project, and its board. Throws when not wrapped.
 * @param {string} projectKey
 * @param {number} sprintId
 */
async function loadStory(projectKey, sprintId) {
  const { board } = await sprintInProject(projectKey, sprintId);
  const story = await getStory(sprintId);
  if (!story) throw new ActionError('Wrap this sprint first.');
  return { board, story };
}

/**
 * Runs a follow-up write; a failure is logged and kept as a warning, because the main write
 * (the created item, the new assignee) already happened.
 * @param {string[]} warnings
 * @param {() => Promise<void>} write
 * @returns {Promise<boolean>} whether it succeeded
 */
async function followUp(warnings, write) {
  try {
    await write();
    return true;
  } catch (error) {
    if (!(error instanceof ActionError)) throw error;
    warnings.push(error.message);
    return false;
  }
}

/**
 * The cached story with the team's goal answers and remembered actions; null when not wrapped.
 * @param {string} projectKey
 * @param {number} sprintId
 */
export async function storyWithState(projectKey, sprintId) {
  await sprintInProject(projectKey, sprintId);
  const story = await getStory(sprintId);
  if (!story) return null;
  const [goals, saved] = await Promise.all([getGoals(sprintId), getActions(sprintId)]);
  return { story, goals, actions: await withCurrentSprints(sprintId, saved) };
}

/**
 * Action items saved before their sprint was remembered: reads the sprint each one is in now
 * from Jira (as the user) and remembers it. If that read fails, the sprint stays unknown (never
 * "Backlog") and the failure is logged.
 * @param {number} sprintId
 * @param {import('../storage/records.js').Actions} actions
 */
async function withCurrentSprints(sprintId, actions) {
  const keys = keysWithoutSprint(actions);
  if (keys.length === 0) return actions;
  try {
    const { sprintFieldId } = await getFields();
    if (!sprintFieldId) return actions;
    const issues = await searchAll(keysJql(keys), [sprintFieldId]);
    const names = new Map(issues.map((issue) => [issue.key, currentSprintName(issue.fields?.[sprintFieldId])]));
    const filled = withSprintNames(actions, names);
    await saveActions(sprintId, filled);
    return filled;
  } catch (error) {
    console.error('action item sprints unknown', { sprintId, keys, message: error?.message });
    return actions;
  }
}

/**
 * Prefilled action item for a bottleneck, and the sprint it would go into.
 * @param {string} projectKey
 * @param {number} sprintId
 * @param {unknown} fromKey
 */
export async function suggestAction(projectKey, sprintId, fromKey) {
  const { board, story } = await loadStory(projectKey, sprintId);
  const bottleneck = findBottleneck(story, fromKey);
  if (!bottleneck) throw new ActionError("That item isn't a bottleneck of this sprint.");
  return { ok: true, ...suggestActionItem(bottleneck, story), nextSprint: await nextSprintAfter(board.id, sprintId) };
}

/**
 * Creates an action item as the user: work item (Task or the first standard type) with the
 * label, linked to the stuck item, in the next sprint if there is one; then remembers it.
 * @param {string} projectKey
 * @param {number} sprintId
 * @param {{ fromKey?: unknown, title?: unknown, description?: unknown, assigneeId?: unknown, dueDate?: unknown }} payload
 */
export async function createActionItem(projectKey, sprintId, payload) {
  const { board, story } = await loadStory(projectKey, sprintId);
  const bottleneck = findBottleneck(story, payload.fromKey);
  if (!bottleneck) throw new ActionError("That item isn't a bottleneck of this sprint.");
  const title = checkTitle(payload.title);
  if (!title.ok) throw new ActionError(title.message);
  const dueDate = checkDueDate(payload.dueDate);
  if (!dueDate.ok) throw new ActionError(dueDate.message);
  const description = String(payload.description ?? '').slice(0, MAX_DESCRIPTION);
  const assigneeId = typeof payload.assigneeId === 'string' && payload.assigneeId ? payload.assigneeId : null;

  const type = await actionIssueType(projectKey);
  const { key } = await createIssue({ projectKey, issueTypeId: type.id, title: title.value, description, assigneeId, dueDate: dueDate.value });

  const warnings = [];
  await followUp(warnings, () => linkIssues(key, bottleneck.key));
  const next = await nextSprintAfter(board.id, sprintId);
  const moved = next ? await followUp(warnings, () => moveToSprint(next.id, [key])) : false;

  await saveCreated(sprintId, {
    fromKey: bottleneck.key,
    key,
    title: title.value,
    assigneeId,
    dueDate: dueDate.value,
    sprintName: moved ? next.name : null,
    at: new Date().toISOString(),
  });
  return { ok: true, key, url: `/browse/${key}`, sprint: next, warnings };
}

/**
 * People who can take an unfinished item, with how many unfinished items each already has in
 * the next sprint.
 * @param {string} projectKey
 * @param {number} sprintId
 * @param {unknown} issueKey
 */
export async function getAssignees(projectKey, sprintId, issueKey) {
  const { board, story } = await loadStory(projectKey, sprintId);
  const item = findUnfinished(story, issueKey);
  if (!item) throw new ActionError("That item isn't unfinished work of this sprint.");
  const [users, next] = await Promise.all([assignableUsers(item.key), nextSprintAfter(board.id, sprintId)]);
  const counts = next ? await openItemsByPerson(next.id) : {};
  return { ok: true, nextSprint: next, people: users.map((u) => ({ ...u, openInNext: counts[u.accountId] ?? 0 })) };
}

/**
 * Reassigns an unfinished item as the user, adds the optional note as a comment, and remembers it.
 * @param {string} projectKey
 * @param {number} sprintId
 * @param {{ issueKey?: unknown, accountId?: unknown, note?: unknown }} payload
 */
export async function reassign(projectKey, sprintId, payload) {
  const { story } = await loadStory(projectKey, sprintId);
  const item = findUnfinished(story, payload.issueKey);
  if (!item) throw new ActionError("That item isn't unfinished work of this sprint.");
  if (typeof payload.accountId !== 'string' || !payload.accountId) throw new ActionError('Choose who should take it.');
  const note = checkNote(payload.note);
  if (!note.ok) throw new ActionError(note.message);

  const actions = await getActions(sprintId);
  const from = actions.reassigned.find((r) => r.key === item.key)?.to ?? item.assigneeId;
  await assign(item.key, payload.accountId);
  const warnings = [];
  if (note.value) await followUp(warnings, () => addComment(item.key, note.value));
  await saveReassigned(sprintId, { key: item.key, from, to: payload.accountId, at: new Date().toISOString() });
  return { ok: true, key: item.key, assigneeId: payload.accountId, warnings };
}

/**
 * Saves (or clears) the team's Hit / Missed answer for one sprint goal.
 * @param {string} projectKey
 * @param {number} sprintId
 * @param {unknown} index
 * @param {unknown} value
 */
export async function setGoal(projectKey, sprintId, index, value) {
  const { story } = await loadStory(projectKey, sprintId);
  const goal = checkGoal(story, index, value ?? null);
  if (!goal.ok) throw new ActionError(goal.message);
  return { ok: true, goals: await saveGoal(sprintId, goal.index, goal.value) };
}
