export const MINUTE_MS = 60 * 1000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

/**
 * Milliseconds from a to b (negative if b is before a).
 * @param {Date | string | number} a
 * @param {Date | string | number} b
 * @returns {number}
 */
export function durationMs(a, b) {
  return new Date(b).getTime() - new Date(a).getTime();
}

/**
 * Label for a moment inside a sprint, given as time since the sprint started.
 * Unit depends on sprint length: "Day N" if the sprint is >= 2 days,
 * "Hour N" if >= 2 hours, otherwise "Minute N". N counts from 1.
 * @param {number} ms time since sprint start (negative values count as 0)
 * @param {number} sprintLengthMs
 * @returns {string}
 */
export function sprintTimeLabel(ms, sprintLengthMs) {
  const elapsed = Math.max(0, ms);
  if (sprintLengthMs >= 2 * DAY_MS) return `Day ${Math.floor(elapsed / DAY_MS) + 1}`;
  if (sprintLengthMs >= 2 * HOUR_MS) return `Hour ${Math.floor(elapsed / HOUR_MS) + 1}`;
  return `Minute ${Math.floor(elapsed / MINUTE_MS) + 1}`;
}
