/** Display helpers shared by the slides, popups and side panel (wording only, no calculation). */

/** Person card titles for the same metrics. */
export const METRIC_TITLES = {
  finished: 'Items finished',
  reviews: 'Reviews',
  bugsFixed: 'Bugs fixed',
  comments: 'Comments on others’ work',
  organizing: 'Items organized',
};

/**
 * Account id → display name for a story.
 * @param {{ sprint: { people: Array<{ id: string, name: string }> } }} story
 * @returns {(id: string | null) => string}
 */
export function namesOf(story) {
  const names = new Map(story.sprint.people.map((p) => [p.id, p.name]));
  return (id) => (id ? (names.get(id) ?? 'Someone') : 'Unassigned');
}

/**
 * Where an item went: "Sprint 5" or "Backlog".
 * @param {{ kind: 'next' | 'backlog', sprintName?: string | null }} went
 */
export function wentLabel(went) {
  if (went.kind === 'backlog') return 'Backlog';
  return went.sprintName ?? 'Next sprint';
}

/** "Day 6" → "day 6" for the middle of a sentence. */
export const lowerFirst = (text) => (text ? text[0].toLowerCase() + text.slice(1) : text);

/**
 * "Jane, Ada and Tom"; above `max` names, "Jane, Ada, Tom and 7 others".
 * @param {string[]} names
 * @param {number} [max]
 */
export function listNames(names, max = 5) {
  if (names.length <= 1) return names.join('');
  if (names.length > max) return `${names.slice(0, 3).join(', ')} and ${names.length - 3} others`;
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/**
 * Who has an unfinished item now: the newest reassignment, else the assignee in the story.
 * @param {{ key: string, assigneeId: string | null }} item
 * @param {Array<{ key: string, to: string }>} reassigned
 */
export function currentOwner(item, reassigned) {
  return reassigned.find((r) => r.key === item.key)?.to ?? item.assigneeId;
}

/**
 * Due date "2026-12-13" → "Dec 13".
 * @param {string | null | undefined} date
 */
export function shortDate(date) {
  if (!date) return null;
  const [, m, d] = /^\d{4}-(\d{2})-(\d{2})/.exec(date) ?? [];
  if (!m) return null;
  return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]} ${Number(d)}`;
}
