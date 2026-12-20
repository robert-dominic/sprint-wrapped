/**
 * Pure wording rules for the slides, popups and side panels (tested in test/ui/text.test.js).
 * Zero parts are dropped from sentences, zero counts show as a plain "0", and meta lines join
 * their parts with " · ".
 */
import { plural } from '../plural.js';
import { lowerFirst, wentLabel } from './common.js';

/**
 * Meta parts joined with " · ", skipping empty ones.
 * @param {Array<string | null | undefined | false>} parts
 */
export const meta = (parts) => parts.filter(Boolean).join(' · ');

/**
 * A stat card's value: "+4" / "−2", or a plain "0" (shown dimmed) when nothing changed.
 * @param {number} n
 * @param {'+' | '−' | ''} sign
 * @returns {{ text: string, zero: boolean }}
 */
export function signedCount(n, sign) {
  if (n === 0) return { text: '0', zero: true };
  return { text: `${sign}${n}`, zero: false };
}

/**
 * Scope slide sentence, without zero parts: "The plan grew by 25% mid-sprint: 1 item added."
 * @param {number | null} netPct
 * @param {number} added
 * @param {number} removed
 */
export function scopeSentence(netPct, added, removed) {
  if (added === 0 && removed === 0) return "The plan didn't change mid-sprint.";
  const changes = [added > 0 && `${plural(added, 'item')} added`, removed > 0 && (added > 0 ? `${removed} removed` : `${plural(removed, 'item')} removed`)]
    .filter(Boolean)
    .join(' and ');
  if (netPct == null) return `Nothing was planned at the start: ${changes}.`;
  if (netPct > 0) return `The plan grew by ${netPct}% mid-sprint: ${changes}.`;
  if (netPct < 0) return `The plan shrank by ${-netPct}% mid-sprint: ${changes}.`;
  return `The plan ended the same size it started: ${changes}.`;
}

/**
 * Scope slide title, from the sizes at the start and at the end.
 * @param {number} plannedAtStart
 * @param {number} atEnd
 */
export function scopeTitle(plannedAtStart, atEnd) {
  if (atEnd > plannedAtStart) return 'The plan grew mid-sprint';
  if (atEnd < plannedAtStart) return 'The plan shrank mid-sprint';
  return 'The plan changed mid-sprint';
}

/**
 * "Did we hit our goal?" for one goal, "goals" for more.
 * @param {number} count
 */
export const goalQuestion = (count) => (count === 1 ? 'Did we hit our goal?' : 'Did we hit our goals?');

/**
 * Delivery verdict line: "Solid delivery." or, with reliable points,
 * "Solid delivery · 41 of 52 points finished · 2 items had no points."
 * @param {string} verdict
 * @param {{ finished: number, total: number, missingCount: number } | null} pts
 */
export function deliveryLine(verdict, pts) {
  if (!pts) return `${verdict}.`;
  return `${meta([verdict, `${pts.finished} of ${plural(pts.total, 'point')} finished`, pts.missingCount > 0 && `${plural(pts.missingCount, 'item')} had no points`])}.`;
}

const TIME_LINES = {
  waiting: 'of the time, work was waiting to start',
  working: 'of the time went into active work',
  review: 'of the time, work was waiting for review',
};
const TIME_SAME = { waiting: 'waiting to start', working: 'active work', review: 'waiting for review' };

/**
 * The line under the Time slide's big number. On a tie (same %) it says so:
 * "of the time went into active work, and the same to waiting for review".
 * @param {{ id: 'waiting' | 'working' | 'review', tiedWith?: string[] }} headline
 */
export function timeLine(headline) {
  const tied = (headline.tiedWith ?? []).map((id) => TIME_SAME[id]).filter(Boolean);
  const line = TIME_LINES[headline.id] ?? TIME_LINES.working;
  return tied.length ? `${line}, and the same to ${tied.join(' and to ')}` : line;
}

/**
 * The usual time under a bottleneck: "Most items started within about 0.5 days" for a To Do
 * column, else "Most items spent about 1 day in review".
 * @param {{ group?: string, usualLabel: string, where: string }} b
 */
export const usualLine = (b) => (b.group === 'waiting' ? `Most items started within about ${b.usualLabel}` : `Most items spent about ${b.usualLabel} ${b.where}`);

/**
 * A destination for chips, tags and panel meta: "→ Sprint 5", "→ Backlog".
 * @param {{ kind: 'next' | 'backlog', sprintName?: string | null }} went
 */
export const wentMeta = (went) => `→ ${wentLabel(went)}`;

/** "1 pt" / "5 pts" for one-line meta. */
export const points = (n) => `${n} ${n === 1 ? 'pt' : 'pts'}`;

/**
 * Where an item went, inside a sentence: "the Backlog", "Sprint 5", "the next sprint".
 * @param {'next' | 'backlog'} kind
 * @param {string | null | undefined} sprintName
 */
const destination = (kind, sprintName) => (kind === 'backlog' ? 'the Backlog' : (sprintName ?? 'the next sprint'));

/**
 * Unfinished slide subtitle: where the items went first, points as a detail.
 * "It went to the Backlog" · "Both went to the Backlog · 13 points" · "3 went to Sprint 5, 1 to the Backlog".
 * @param {{ count: number, toNext: number, toBacklog: number, nextSprintName?: string | null,
 *   points?: { total: number } | null }} slide
 */
export function unfinishedSubtitle(slide) {
  const { count, toNext, toBacklog } = slide;
  const next = destination('next', slide.nextSprintName);
  let where;
  if (toNext === count || toBacklog === count) {
    const to = toNext === count ? next : destination('backlog');
    where = count === 1 ? `It went to ${to}` : count === 2 ? `Both went to ${to}` : `All ${count} went to ${to}`;
  } else {
    where = `${toNext} went to ${next}, ${toBacklog} to the Backlog`;
  }
  return meta([where, slide.points && slide.points.total > 0 && plural(slide.points.total, 'point')]);
}

/**
 * One short meta line for an unfinished row: "SCRUM-3 · Robert Dominic · 5 pts".
 * @param {{ key: string, points?: number | null }} item
 * @param {string} owner
 * @param {{ reassigned?: boolean, pointsReliable?: boolean }} options
 */
export function unfinishedMeta(item, owner, { reassigned = false, pointsReliable = false } = {}) {
  return meta([item.key, reassigned ? `${owner} (reassigned)` : owner, pointsReliable && item.points != null && points(item.points)]);
}

/**
 * Side panel meta for an added item: "Added by Robert Dominic · minute 8 · finished".
 * @param {{ by: string | null, day: string, finished?: boolean }} item
 * @param {(id: string | null) => string} nameOf
 */
export const addedMeta = (item, nameOf) => meta([`Added by ${nameOf(item.by)}`, lowerFirst(item.day), item.finished ? 'finished' : 'unfinished']);

/**
 * Side panel meta for a removed item: "Removed by Kofi · day 1 · → Backlog"; "Removed · day 3 · …"
 * when Jira didn't record who removed it.
 * @param {{ by: string | null, day: string, went: { kind: 'next' | 'backlog', sprintName?: string | null } }} item
 * @param {(id: string | null) => string} nameOf
 */
export const removedMeta = (item, nameOf) => meta([item.by ? `Removed by ${nameOf(item.by)}` : 'Removed', lowerFirst(item.day), wentMeta(item.went)]);

/**
 * Side panel meta for an unfinished item: "Kofi (reassigned) · 5 pts · → Sprint 5".
 * @param {{ points?: number | null, went: { kind: 'next' | 'backlog', sprintName?: string | null } }} item
 * @param {string} owner
 * @param {{ reassigned?: boolean, pointsReliable?: boolean }} options
 */
export const unfinishedPanelMeta = (item, owner, { reassigned = false, pointsReliable = false } = {}) =>
  meta([reassigned ? `${owner} (reassigned)` : owner, pointsReliable && item.points != null && points(item.points), wentMeta(item.went)]);

/**
 * A person's load in the Reassign list: "1 item in Sprint 5", "nothing in Sprint 5 yet"; nothing
 * without a next sprint.
 * @param {number} openInNext
 * @param {{ name: string } | null} nextSprint
 */
export function loadInNext(openInNext, nextSprint) {
  if (!nextSprint) return null;
  return openInNext > 0 ? `${plural(openInNext, 'item')} in ${nextSprint.name}` : `nothing in ${nextSprint.name} yet`;
}

/**
 * Side panel meta for an action item: "from SCRUM-3 · Robert Dominic · due Dec 11".
 * @param {{ fromKey: string, assigneeId: string | null }} action
 * @param {(id: string | null) => string} nameOf
 * @param {string | null} due short date
 */
export const actionMeta = (action, nameOf, due) => meta([`from ${action.fromKey}`, action.assigneeId ? nameOf(action.assigneeId) : 'Unassigned', due && `due ${due}`]);

/**
 * The sprint tag of an action item: its sprint, "Backlog", or null while unknown (never a guess).
 * @param {{ sprintName?: string | null }} action
 * @returns {string | null}
 */
export function actionSprintTag(action) {
  if (!Object.hasOwn(action, 'sprintName') || action.sprintName === undefined) return null;
  return action.sprintName ?? 'Backlog';
}

/**
 * Summary line about the action items: "1 action item created: SCRUM-6" (the "See list" link follows).
 * @param {Array<{ key: string }>} created
 */
export function actionsLine(created) {
  if (created.length === 0) return 'No action items created yet';
  return `${plural(created.length, 'action item')} created: ${created.map((c) => c.key).join(', ')}`;
}

const METRIC_WORDS = {
  finished: ['item finished', 'items finished'],
  reviews: ['review', 'reviews'],
  bugsFixed: ['bug fixed', 'bugs fixed'],
  comments: ['comment on others’ work', 'comments on others’ work'],
  organizing: ['item organized', 'items organized'],
};

/**
 * The words under a team number, agreeing with it: "1 item finished", "5 items finished".
 * @param {string} metric
 * @param {number} n
 */
export function metricLabel(metric, n) {
  const [one, many] = METRIC_WORDS[metric] ?? [metric, metric];
  return n === 1 ? one : many;
}

/**
 * Team slide subtitle: "5 people · 5 different strengths"; just "1 person" when there's nothing
 * to compare.
 * @param {number} people
 * @param {number} strengths
 */
export function teamSubtitle(people, strengths) {
  return people > 1 && strengths > 1 ? meta([plural(people, 'person'), plural(strengths, 'different strength')]) : plural(people, 'person');
}

/** One plain line per award, shown on hover. */
export const AWARD_TIPS = {
  finisher: 'Finished the most items.',
  unblocker: 'Did the most reviews, so teammates’ work could move forward.',
  bugSquasher: 'Fixed the most bugs.',
  organizer: 'Created, planned and assigned the most items.',
  helper: 'Left the most comments on teammates’ items.',
};

/** One plain line per team number, shown on hover. */
export const METRIC_TIPS = {
  finished: 'Items assigned to them that were done when the sprint ended.',
  reviews: 'Times they moved a teammate’s item on from review.',
  bugsFixed: 'Bugs assigned to them that were done when the sprint ended.',
  comments: 'Comments they left on teammates’ items.',
  organizing: 'Items they created, moved between sprints or assigned to someone else.',
};

/** Priority → tag tone on the Quality slide: Highest coral, High yellow, others grey. */
export const priorityTone = (priority) => ({ highest: 'coral', high: 'yellow' })[String(priority ?? '').toLowerCase()] ?? 'grey';

/**
 * Quality slide caption under the bug-fix share: "of finished items · last sprint 15%".
 * @param {number | null} previousPct
 */
export const bugShareCaption = (previousPct) => meta(['of finished items', previousPct != null && `last sprint ${previousPct}%`]);

/**
 * The text "Copy summary" puts on the clipboard.
 * @param {{ sprint: { name: string, range: string }, delivery?: { finishedItems: number, totalItems: number, pct: number } | null,
 *   lines: Array<[string, string]>, created: Array<{ key: string, assigneeId: string | null, dueDate?: string | null }>,
 *   nameOf: (id: string | null) => string, dateOf: (date: string | null | undefined) => string | null }} parts
 */
export function summaryCopy({ sprint, delivery, lines, created, nameOf, dateOf }) {
  const action = (a) => {
    const due = dateOf(a.dueDate);
    return `${a.key} (${[a.assigneeId ? nameOf(a.assigneeId) : 'Unassigned', due && `due ${due}`].filter(Boolean).join(', ')})`;
  };
  return [
    `${sprint.name} (${sprint.range})`,
    delivery && `Delivered: ${delivery.finishedItems} of ${plural(delivery.totalItems, 'item')} (${delivery.pct}%)`,
    ...lines.map(([label, line]) => `${label}: ${line}`),
    created.length > 0 && `Action items: ${created.map(action).join(', ')}`,
    'Made with Sprint Wrapped',
  ]
    .filter(Boolean)
    .join('\n');
}
