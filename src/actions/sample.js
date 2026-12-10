import { buildStory } from '../engine/index.js';
import { sampleSprint } from '../sample/sampleSprint.js';
import { suggestActionItem } from '../engine/actions/suggest.js';
import { checkTitle, checkDueDate, checkNote } from '../engine/actions/payloads.js';
import { EMPTY_ACTIONS } from '../storage/records.js';
import { ActionError } from '../jira/errors.js';
import { findBottleneck, findUnfinished, checkGoal, carriedOverByPerson } from './storyItems.js';

/**
 * The sample story's actions are simulated: same checks as the real ones, no Jira calls, nothing
 * saved. Every answer carries `sample: true`; created keys are SAMPLE-n.
 */

const story = () => buildStory(sampleSprint);

/** The sample story in the getStory shape. */
export function sampleStoryWithState() {
  return { story: story(), goals: {}, actions: EMPTY_ACTIONS, sample: true };
}

/** @param {unknown} fromKey */
export function sampleSuggest(fromKey) {
  const s = story();
  const bottleneck = findBottleneck(s, fromKey);
  if (!bottleneck) throw new ActionError("That item isn't a bottleneck of this sprint.");
  return { ok: true, sample: true, ...suggestActionItem(bottleneck, s), nextSprint: sampleSprint.sprint.nextSprint };
}

/** @param {{ fromKey?: unknown, title?: unknown, dueDate?: unknown }} payload */
export function sampleCreate(payload) {
  const bottleneck = findBottleneck(story(), payload.fromKey);
  if (!bottleneck) throw new ActionError("That item isn't a bottleneck of this sprint.");
  const title = checkTitle(payload.title);
  if (!title.ok) throw new ActionError(title.message);
  const dueDate = checkDueDate(payload.dueDate);
  if (!dueDate.ok) throw new ActionError(dueDate.message);
  const key = `SAMPLE-${100 + Number(bottleneck.key.split('-')[1] ?? 0)}`;
  return { ok: true, sample: true, key, url: null, sprint: sampleSprint.sprint.nextSprint, warnings: [] };
}

/** @param {unknown} issueKey */
export function sampleAssignees(issueKey) {
  const s = story();
  if (!findUnfinished(s, issueKey)) throw new ActionError("That item isn't unfinished work of this sprint.");
  const counts = carriedOverByPerson(s);
  return {
    ok: true,
    sample: true,
    nextSprint: sampleSprint.sprint.nextSprint,
    people: s.sprint.people.map((p) => ({ accountId: p.id, name: p.name, avatarUrl: p.avatarUrl, openInNext: counts[p.id] ?? 0 })),
  };
}

/** @param {{ issueKey?: unknown, accountId?: unknown, note?: unknown }} payload */
export function sampleReassign(payload) {
  const item = findUnfinished(story(), payload.issueKey);
  if (!item) throw new ActionError("That item isn't unfinished work of this sprint.");
  if (typeof payload.accountId !== 'string' || !payload.accountId) throw new ActionError('Choose who should take it.');
  const note = checkNote(payload.note);
  if (!note.ok) throw new ActionError(note.message);
  return { ok: true, sample: true, key: item.key, assigneeId: payload.accountId, warnings: [] };
}

/**
 * Nothing is saved for the sample: the answer holds only this goal, and the screen keeps the rest.
 * @param {unknown} index
 * @param {unknown} value
 */
export function sampleGoal(index, value) {
  const goal = checkGoal(story(), index, value ?? null);
  if (!goal.ok) throw new ActionError(goal.message);
  return { ok: true, sample: true, goals: goal.value ? { [goal.index]: goal.value } : {} };
}
