/**
 * Pure rules for choosing the board Sprint Wrapped reads sprints from.
 * A board supports sprints when Jira's sprint list for it answers. Kanban boards answer
 * 400 "The board does not support sprints". Any other failure is a real error.
 */

/**
 * @typedef {Object} Board
 * @property {number} id
 * @property {string} name
 * @property {string} type 'scrum' | 'simple' | 'kanban' (logged only; not used to decide)
 */

/**
 * Whether a failed "get sprints of a board" call means the board has no sprints feature.
 * Only a 400 whose message talks about sprints counts; anything else must be treated as an error.
 * @param {{ status: number, message: string }} failure
 * @returns {boolean}
 */
export function isNoSprintSupport({ status, message }) {
  return status === 400 && /sprint/i.test(message ?? '');
}

/**
 * Puts the board Jira gave in the page context (if it is in the list) first, keeping the rest in order.
 * @param {Board[]} boards
 * @param {number | string | null | undefined} preferredId
 * @returns {Board[]}
 */
export function preferBoard(boards, preferredId) {
  if (preferredId == null) return boards;
  const id = Number(preferredId);
  const preferred = boards.filter((b) => b.id === id);
  return [...preferred, ...boards.filter((b) => b.id !== id)];
}

/**
 * Picks the board from probe results (already in preference order): the first that has active
 * or closed sprints, else the first that supports sprints, else null.
 * @param {Array<{ board: Board, supported: boolean, hasSprints: boolean }>} probes
 * @returns {Board | null}
 */
export function pickSprintBoard(probes) {
  const withSprints = probes.find((p) => p.supported && p.hasSprints);
  if (withSprints) return withSprints.board;
  return probes.find((p) => p.supported)?.board ?? null;
}
