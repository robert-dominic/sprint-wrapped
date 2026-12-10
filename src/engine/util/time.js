import { plural } from './plural.js';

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

/**
 * Sprint length for display: days if the sprint is >= 2 days, hours if >= 2 hours, else minutes.
 * Rounded up, so a sprint touching 14 calendar days reads "14 days".
 * @param {number} ms
 * @returns {import('../types.js').LengthLabel}
 */
export function lengthLabel(ms) {
  if (ms >= 2 * DAY_MS) return { value: Math.ceil(ms / DAY_MS), unit: 'days' };
  if (ms >= 2 * HOUR_MS) return { value: Math.ceil(ms / HOUR_MS), unit: 'hours' };
  return { value: Math.max(1, Math.ceil(ms / MINUTE_MS)), unit: 'minutes' };
}

/**
 * A duration in the sprint's unit (Day/Hour/Minute rule), at most one decimal:
 * "6 days", "1.5 days", "1 day", "3 hours", "40 minutes".
 * @param {number} ms
 * @param {number} sprintLengthMs
 * @returns {string}
 */
export function durationLabel(ms, sprintLengthMs) {
  const [size, word] =
    sprintLengthMs >= 2 * DAY_MS ? [DAY_MS, 'day'] : sprintLengthMs >= 2 * HOUR_MS ? [HOUR_MS, 'hour'] : [MINUTE_MS, 'minute'];
  const value = Math.round((ms / size) * 10) / 10;
  return plural(value, word);
}
