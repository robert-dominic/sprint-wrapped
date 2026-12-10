/** Pure rules over a board's sprint list (as returned by sprints.listSprints). */

const ms = (iso) => (iso ? Date.parse(iso) : null);

/**
 * The sprint after a completed one: the earliest sprint that started at or after the completion,
 * else the first future sprint (Jira order). null when there is none.
 * @param {Array<{ id: number, name: string, state: string, start: string | null }>} sprints
 * @param {number | string} currentId
 * @param {string} completedIso
 * @returns {{ id: number, name: string } | null}
 */
export function pickNextSprint(sprints, currentId, completedIso) {
  const completed = ms(completedIso);
  const others = sprints.filter((s) => String(s.id) !== String(currentId));
  const started = others
    .filter((s) => s.start && ms(s.start) >= completed)
    .sort((a, b) => ms(a.start) - ms(b.start));
  const next = started[0] ?? others.find((s) => s.state === 'future');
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
