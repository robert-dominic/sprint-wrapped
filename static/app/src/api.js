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
