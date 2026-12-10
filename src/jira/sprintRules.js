/** Pure rules over a board's sprint list (as returned by sprints.listSprints). */

const ms = (iso) => (iso ? Date.parse(iso) : null);

/**
 * The sprint after a completed one: never the sprint itself or a closed (earlier) sprint.
 * An active sprint first, else the first future sprint, both in the board's order; null if none.
 * @param {Array<{ id: number, name: string, state: string }>} sprints in Jira's board order
 * @param {number | string} currentId
 * @returns {{ id: number, name: string } | null}
 */
export function pickNextSprint(sprints, currentId) {
  const open = sprints.filter((s) => String(s.id) !== String(currentId) && s.state !== 'closed');
  const next = open.find((s) => s.state === 'active') ?? open.find((s) => s.state === 'future');
  return next ? { id: next.id, name: next.name } : null;
}

/**
 * Closed sprints completed before this one, newest first, at most `limit`.
 * @param {Array<{ id: number, state: string, completed: string | null }>} sprints
 * @param {number | string} currentId
 * @param {string} completedIso
 * @param {number} [limit]
 */
export function pickPastSprints(sprints, currentId, completedIso, limit = 6) {
  const completed = ms(completedIso);
  return sprints
    .filter((s) => s.state === 'closed' && String(s.id) !== String(currentId) && s.completed && ms(s.completed) < completed)
    .sort((a, b) => ms(b.completed) - ms(a.completed))
    .slice(0, limit);
}
