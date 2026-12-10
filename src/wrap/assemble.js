/**
 * Pure: the saved parts of a wrap → engine input.
 * @param {ReadPart} read
 * @param {TracePart} trace
 * @returns {import('../engine/types.js').EngineInput}
 */
export function assembleInput(read, trace) {
  return {
    sprint: { ...read.sprint, nextSprint: trace.nextSprint },
    columns: trace.columns,
    statuses: read.statuses,
    hasBugType: trace.hasBugType,
    people: read.people,
    issues: read.issues,
    bugsReported: trace.bugsReported,
    pastSprints: trace.pastSprints,
  };
}

/**
 * Only the statuses that the items and columns use, so saved parts stay small.
 * @param {Object<string, { name: string, category: string }>} statuses all site statuses
 * @param {import('../engine/types.js').IssueInput[]} issues
 * @returns {Object<string, { name: string, category: string }>}
 */
export function usedStatuses(statuses, issues) {
  const ids = new Set();
  for (const issue of issues) {
    ids.add(String(issue.initialStatus));
    for (const c of issue.statusHistory) {
      ids.add(String(c.from));
      ids.add(String(c.to));
    }
  }
  return Object.fromEntries([...ids].filter((id) => statuses[id]).map((id) => [id, statuses[id]]));
}

/**
 * @typedef {Object} ReadPart
 * @property {number} boardId
 * @property {Omit<import('../engine/types.js').SprintInput, 'nextSprint'>} sprint
 * @property {Object<string, { name: string, category: string }>} statuses
 * @property {Object<string, { name: string, category: string }>} allStatuses every site status (columns, past sprints)
 * @property {Object<string, import('../engine/types.js').Person>} people
 * @property {import('../engine/types.js').IssueInput[]} issues
 */

/**
 * @typedef {Object} TracePart
 * @property {import('../engine/types.js').Column[]} columns
 * @property {{ id: number, name: string } | null} nextSprint
 * @property {import('../engine/types.js').PastSprint[]} pastSprints
 * @property {boolean} hasBugType
 * @property {import('../engine/types.js').BugReported[]} bugsReported
 */
