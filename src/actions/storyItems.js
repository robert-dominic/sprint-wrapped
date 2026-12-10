/** Pure checks of an action's payload against the wrapped story. */

const slideOf = (story, id) => story.slides.find((s) => s.id === id) ?? null;

/**
 * The bottleneck with this key, or null.
 * @param {import('../engine/types.js').Story} story
 * @param {unknown} key
 */
export function findBottleneck(story, key) {
  return slideOf(story, 'bottlenecks')?.all.find((b) => b.key === key) ?? null;
}

/**
 * The unfinished item with this key, or null.
 * @param {import('../engine/types.js').Story} story
 * @param {unknown} key
 */
export function findUnfinished(story, key) {
  return slideOf(story, 'unfinished')?.items.find((i) => i.key === key) ?? null;
}

/**
 * A valid goal answer for this story, or an error message.
 * @param {import('../engine/types.js').Story} story
 * @param {unknown} index
 * @param {unknown} value
 * @returns {{ ok: true, index: number, value: 'hit' | 'missed' | null } | { ok: false, message: string }}
 */
export function checkGoal(story, index, value) {
  const goals = slideOf(story, 'delivery')?.goals ?? [];
  const i = Number(index);
  if (!Number.isInteger(i) || i < 0 || i >= goals.length) return { ok: false, message: 'That sprint goal no longer exists.' };
  if (value !== 'hit' && value !== 'missed' && value !== null) return { ok: false, message: 'Choose Hit or Missed.' };
  return { ok: true, index: i, value };
}

/**
 * Unfinished items per person that went to the next sprint (the sample's stand-in for Jira's
 * next-sprint load).
 * @param {import('../engine/types.js').Story} story
 * @returns {Object<string, number>}
 */
export function carriedOverByPerson(story) {
  const counts = {};
  for (const item of slideOf(story, 'unfinished')?.items ?? []) {
    if (item.went.kind === 'next' && item.assigneeId) counts[item.assigneeId] = (counts[item.assigneeId] ?? 0) + 1;
  }
  return counts;
}
