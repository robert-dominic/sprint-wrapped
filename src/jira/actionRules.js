/** Pure: choosing the issue type and link type for an action item. */

/**
 * Task when the project has it, else the first standard (non-sub-task, non-Epic) type; null if none.
 * @param {Array<{ id: string, name: string, subtask?: boolean }>} types the project's issue types
 * @returns {{ id: string, name: string } | null}
 */
export function pickIssueType(types) {
  const standard = types.filter((t) => !t.subtask && t.name.toLowerCase() !== 'epic');
  const pick = standard.find((t) => t.name.toLowerCase() === 'task') ?? standard[0];
  return pick ? { id: String(pick.id), name: pick.name } : null;
}

/**
 * The "Relates" link type, else the first link type; null if the site has none.
 * @param {Array<{ id: string, name: string }>} types from GET /rest/api/3/issueLinkType
 * @returns {string | null} the type name
 */
export function pickLinkType(types) {
  const relates = types.find((t) => t.name.toLowerCase() === 'relates');
  return (relates ?? types[0])?.name ?? null;
}
