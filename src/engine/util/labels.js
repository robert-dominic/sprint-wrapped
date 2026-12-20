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
 * Date range label, e.g. "Nov 23 to Dec 6". Years are added only when the dates fall in
 * different years: "Dec 28, 2025 to Jan 10, 2026". Without an end, or when both are the same
 * day, the date is shown once: "Dec 7".
 * @param {Date | string | number} start
 * @param {Date | string | number | null} [end]
 * @returns {string}
 */
export function formatRange(start, end) {
  const a = dateParts(start);
  if (end == null) return `${MONTHS[a.month]} ${a.day}`;
  const b = dateParts(end);
  if (a.year === b.year && a.month === b.month && a.day === b.day) return `${MONTHS[a.month]} ${a.day}`;
  if (a.year === b.year) return `${MONTHS[a.month]} ${a.day} to ${MONTHS[b.month]} ${b.day}`;
  return `${MONTHS[a.month]} ${a.day}, ${a.year} to ${MONTHS[b.month]} ${b.day}, ${b.year}`;
}

/**
 * "in <column>" for sentences, lower-cased the way people say it: "In Review" → "in review",
 * "QA" → "in QA" (all-caps words are kept), "Code Review" → "in code review". A leading "In" in
 * the column name isn't repeated ("in In Progress" never appears).
 * @param {string} name board column name
 * @returns {string}
 */
export function inColumn(name) {
  const words = String(name).trim().split(/\s+/).filter(Boolean)
    .map((w) => (w.length > 1 && /^[A-Z0-9]+$/.test(w) ? w : w.toLowerCase()));
  if (words[0] === 'in') words.shift();
  return ['in', ...words].join(' ');
}
