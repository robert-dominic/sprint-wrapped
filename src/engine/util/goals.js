/**
 * Sprint goals: the goal text split on new lines, trimmed, empty lines dropped.
 * @param {string | null | undefined} goal
 * @returns {string[]}
 */
export function splitGoals(goal) {
  return (goal ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}
