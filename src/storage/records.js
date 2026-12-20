/** Pure updates of the remembered actions and goal answers. */

/**
 * @typedef {{ fromKey: string, key: string, title: string, assigneeId: string | null, dueDate?: string | null,
 *   sprintName?: string | null, at: string }} Created sprintName: the sprint it was moved into, null = backlog
 * @typedef {{ key: string, from: string | null, to: string, at: string }} Reassigned
 * @typedef {{ created: Created[], reassigned: Reassigned[] }} Actions
 */

/** @type {Actions} */
export const EMPTY_ACTIONS = Object.freeze({ created: [], reassigned: [] });

/**
 * Adds a created action item.
 * @param {Actions} actions
 * @param {Created} entry
 * @returns {Actions}
 */
export function recordCreated(actions, entry) {
  return { ...actions, created: [...actions.created, entry] };
}

/**
 * Records a reassignment. One entry per work item: a later reassignment replaces the earlier
 * one but keeps the original `from`, so the story shows who had it and who has it now.
 * @param {Actions} actions
 * @param {Reassigned} entry
 * @returns {Actions}
 */
export function recordReassigned(actions, entry) {
  const earlier = actions.reassigned.find((r) => r.key === entry.key);
  const rest = actions.reassigned.filter((r) => r.key !== entry.key);
  return { ...actions, reassigned: [...rest, { ...entry, from: earlier ? earlier.from : entry.from }] };
}

/**
 * Sets (hit / missed) or clears (null) one goal's answer.
 * @param {Object<string, 'hit' | 'missed'>} goals
 * @param {number} index
 * @param {'hit' | 'missed' | null} value
 * @returns {Object<string, 'hit' | 'missed'>}
 */
export function applyGoal(goals, index, value) {
  const next = { ...goals };
  if (value === null) delete next[index];
  else next[index] = value;
  return next;
}

/**
 * Keys of action items saved before the sprint they went into was remembered (no `sprintName`
 * at all; null means the backlog).
 * @param {Actions} actions
 * @returns {string[]}
 */
export function keysWithoutSprint(actions) {
  return actions.created.filter((c) => !Object.hasOwn(c, 'sprintName')).map((c) => c.key);
}

/**
 * Fills in `sprintName` for the keys found (key → sprint name, null = backlog); others unchanged.
 * @param {Actions} actions
 * @param {Map<string, string | null>} names
 * @returns {Actions}
 */
export function withSprintNames(actions, names) {
  return {
    ...actions,
    created: actions.created.map((c) => (!Object.hasOwn(c, 'sprintName') && names.has(c.key) ? { ...c, sprintName: names.get(c.key) } : c)),
  };
}
