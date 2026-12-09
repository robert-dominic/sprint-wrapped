/** Board columns: which column holds a status, and how columns group on the time slide. */

const CATEGORY_NAMES = { todo: 'To Do', inprogress: 'In Progress', done: 'Done' };
const REVIEW_NAME = /review|qa|test|verify|approval/i;

/**
 * The board column that holds a status. Fallback when no column lists it: the first column of
 * the status's category, else a column named after the category.
 * @param {string | number} statusId
 * @param {import('../types.js').Column[]} columns
 * @param {Object<string, { name: string, category: import('../types.js').Category }>} statuses
 * @returns {import('../types.js').Column}
 */
export function columnOf(statusId, columns, statuses) {
  const id = String(statusId);
  const direct = columns.find((c) => c.statusIds.some((s) => String(s) === id));
  if (direct) return direct;
  const category = statuses[id]?.category ?? 'todo';
  return (
    columns.find((c) => c.category === category) ?? {
      name: CATEGORY_NAMES[category],
      statusIds: [],
      category,
    }
  );
}

/**
 * Whether a column is where work waits for review (an in-progress column with a review-like name).
 * @param {import('../types.js').Column} column
 * @returns {boolean}
 */
export function isReviewColumn(column) {
  return column.category === 'inprogress' && REVIEW_NAME.test(column.name);
}

/**
 * Time-slide group of a column; null for Done columns.
 * @param {import('../types.js').Column} column
 * @returns {import('../types.js').TimeGroup | null}
 */
export function columnGroup(column) {
  if (column.category === 'done') return null;
  if (column.category === 'todo') return 'waiting';
  return isReviewColumn(column) ? 'review' : 'working';
}
