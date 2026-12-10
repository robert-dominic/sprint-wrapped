import { invoke } from '@forge/bridge';

/**
 * The project's sprints for Home, newest first, 20 per page.
 * @param {number} [startAt]
 * @returns {Promise<{
 *   board: { id: number, name: string } | null,
 *   sprints: Array<{ id: number, name: string, state: 'active' | 'closed', start: string | null,
 *     end: string | null, completed: string | null, range: string, done: number, total: number,
 *     wrapped: boolean }>,
 *   hasMore: boolean
 * }>}
 */
export function getSprints(startAt = 0) {
  return invoke('getSprints', { startAt });
}

/**
 * Runs one wrap step on the backend.
 * @param {number} sprintId
 * @param {'read' | 'trace' | 'bottlenecks' | 'highlights'} step
 * @returns {Promise<{ ok: true, step: string, ms: number, count: number }>}
 */
export function wrapStep(sprintId, step) {
  return invoke('wrapStep', { sprintId, step });
}

/**
 * The cached story of a sprint with the team's goal answers and remembered actions, or null when
 * it isn't wrapped (or was wrapped by an older version).
 * @param {number} sprintId
 * @returns {Promise<{ story: object, goals: Object<string, 'hit' | 'missed'>,
 *   actions: { created: object[], reassigned: object[] } } | null>}
 */
export function getStory(sprintId) {
  return invoke('getStory', { sprintId });
}

/**
 * Deletes a sprint's cached story so it can be wrapped again.
 * @param {number} sprintId
 * @returns {Promise<{ ok: true }>}
 */
export function rewrap(sprintId) {
  return invoke('rewrap', { sprintId });
}

/**
 * The built-in sample story, built by the same engine (not cached), in the getStory shape.
 * @returns {Promise<{ story: object, goals: object, actions: object, sample: true }>}
 */
export function getSampleStory() {
  return invoke('getSampleStory');
}

/**
 * Which story an action is for: a wrapped sprint, or the sample (simulated, no Jira writes).
 * @typedef {{ sprintId: number } | { sample: true }} Target
 */

/**
 * Action resolvers answer `{ ok: true, ... }` or `{ ok: false, message }` (a message for the user).
 */

/**
 * Prefilled title and description for an action item on a bottleneck, and the sprint it goes into.
 * @param {Target} target
 * @param {string} fromKey
 */
export function suggestAction(target, fromKey) {
  return invoke('suggestAction', { ...target, fromKey });
}

/**
 * Creates an action item (Task, linked, labelled, in the next sprint if any).
 * @param {Target} target
 * @param {{ fromKey: string, title: string, description: string, assigneeId: string | null, dueDate: string | null }} item
 */
export function createActionItem(target, item) {
  return invoke('createActionItem', { ...target, ...item });
}

/**
 * People who can take an unfinished item, with their unfinished items in the next sprint.
 * @param {Target} target
 * @param {string} issueKey
 */
export function getAssignees(target, issueKey) {
  return invoke('getAssignees', { ...target, issueKey });
}

/**
 * Reassigns an unfinished item; an optional note becomes a Jira comment.
 * @param {Target} target
 * @param {{ issueKey: string, accountId: string, note: string }} change
 */
export function reassign(target, change) {
  return invoke('reassign', { ...target, ...change });
}

/**
 * Saves or clears (null) a goal's Hit / Missed answer.
 * @param {Target} target
 * @param {number} index
 * @param {'hit' | 'missed' | null} value
 */
export function setGoal(target, index, value) {
  return invoke('setGoal', { ...target, index, value });
}
