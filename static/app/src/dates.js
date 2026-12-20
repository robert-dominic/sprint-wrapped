/**
 * Pure calendar helpers for the due date picker (tested in test/ui/dates.test.js). Dates are
 * plain calendar days, "YYYY-MM-DD", with no time zone: what the person picks is what Jira gets.
 */

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** Week starts on Monday. */
export const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

const pad = (n) => String(n).padStart(2, '0');

/**
 * @param {number} year
 * @param {number} month 0–11 (overflow rolls into the next year)
 * @param {number} day
 * @returns {string} "YYYY-MM-DD"
 */
export function isoDay(year, month, day) {
  const d = new Date(Date.UTC(year, month, day));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

/**
 * @param {string} iso "YYYY-MM-DD" (a longer ISO string keeps the date as written)
 * @returns {{ year: number, month: number, day: number }}
 */
export function parts(iso) {
  const [, y, m, d] = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return { year: Number(y), month: Number(m) - 1, day: Number(d) };
}

/** Today on the viewer's own calendar. @param {Date} now */
export const today = (now) => isoDay(now.getFullYear(), now.getMonth(), now.getDate());

/** @param {string} iso @param {number} n */
export function addDays(iso, n) {
  const { year, month, day } = parts(iso);
  return isoDay(year, month, day + n);
}

/**
 * The same day n months later, kept inside shorter months: Jan 31 + 1 month → Feb 28.
 * @param {string} iso
 * @param {number} n
 */
export function addMonths(iso, n) {
  const { year, month, day } = parts(iso);
  const last = new Date(Date.UTC(year, month + n + 1, 0)).getUTCDate();
  return isoDay(year, month + n, Math.min(day, last));
}

/** "December 2026" @param {number} year @param {number} month */
export const monthLabel = (year, month) => `${MONTHS[month]} ${year}`;

/** "Sunday, December 13, 2026", for screen readers. @param {string} iso */
export function longLabel(iso) {
  const { year, month, day } = parts(iso);
  const weekday = new Date(Date.UTC(year, month, day)).toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' });
  return `${weekday}, ${MONTHS[month]} ${day}, ${year}`;
}

/**
 * The weeks of a month, Monday first; days outside the month are null.
 * @param {number} year
 * @param {number} month 0–11
 * @returns {Array<Array<string | null>>}
 */
export function monthGrid(year, month) {
  const first = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => isoDay(year, month, i + 1))];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}
