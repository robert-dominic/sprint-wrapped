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
 * The cached story of a sprint, or null when it isn't wrapped (or was wrapped by an older version).
 * @param {number} sprintId
 * @returns {Promise<object | null>}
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
 * The built-in sample story, built by the same engine (not cached).
 * @returns {Promise<object>}
 */
export function getSampleStory() {
  return invoke('getSampleStory');
}
