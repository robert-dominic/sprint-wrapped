const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Calendar date parts. For ISO strings the date as written is used (Jira's own offset),
 * so "2026-11-23T23:00:00+10:00" stays Nov 23. Other inputs use UTC.
 * @param {Date | string | number} value
 * @returns {{ year: number, month: number, day: number }}
 */
function dateParts(value) {
  const match = typeof value === 'string' && /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (match) return { year: Number(match[1]), month: Number(match[2]) - 1, day: Number(match[3]) };
  const d = new Date(value);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth(), day: d.getUTCDate() };
}

/**
 * Date range label, e.g. "Nov 23 – Dec 6". Years are added only when the dates fall in
 * different years: "Dec 28, 2025 – Jan 10, 2026". Without an end, only the start is shown.
 * @param {Date | string | number} start
 * @param {Date | string | number | null} [end]
 * @returns {string}
 */
export function formatRange(start, end) {
  const a = dateParts(start);
  if (end == null) return `${MONTHS[a.month]} ${a.day}`;
  const b = dateParts(end);
  if (a.year === b.year) return `${MONTHS[a.month]} ${a.day} – ${MONTHS[b.month]} ${b.day}`;
  return `${MONTHS[a.month]} ${a.day}, ${a.year} – ${MONTHS[b.month]} ${b.day}, ${b.year}`;
}

/**
 * Size with its unit word: "41 points", "1 point", "18 items", "1 item".
 * @param {number} value
 * @param {import('../types.js').Unit} unit
 * @returns {string}
 */
export function sizeText(value, unit) {
  const word = unit === 'points' ? 'point' : 'item';
  return `${value} ${value === 1 ? word : `${word}s`}`;
}
