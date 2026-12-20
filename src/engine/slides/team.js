import { toMs, assigneeAt } from '../util/history.js';
import { isReviewColumn } from '../util/columns.js';

/** Metrics in tie-break order for a person's standout. */
export const METRICS = ['finished', 'reviews', 'bugsFixed', 'comments', 'organizing'];

export const AWARDS = [
  { id: 'finisher', label: 'Finisher', metric: 'finished' },
  { id: 'unblocker', label: 'Unblocker', metric: 'reviews' },
  { id: 'bugSquasher', label: 'Bug squasher', metric: 'bugsFixed' },
  { id: 'organizer', label: 'Organizer', metric: 'organizing' },
  { id: 'helper', label: 'Helper', metric: 'comments' },
];

/**
 * Per-person numbers for the sprint window.
 * - finished: items Done at completion, as assignee at completion
 * - reviews: moves out of a review column, made by someone other than the item's assignee at that moment
 * - bugsFixed: Bug items Done at completion, as assignee at completion
 * - comments: comments in the window on someone else's item (assigned to someone else at that
 *   moment; when unassigned, created by someone else)
 * - organizing: sprint items they created, plus sprint moves and reassignments to someone else they made in the window
 */
function metricsFor(ctx) {
  const zero = () => Object.fromEntries(METRICS.map((m) => [m, 0]));
  const byPerson = new Map(ctx.people.map((p) => [p.id, zero()]));
  const add = (id, metric, n = 1) => byPerson.get(id) && (byPerson.get(id)[metric] += n);
  const inWindow = (t) => toMs(t) >= ctx.start && toMs(t) <= ctx.end;

  for (const issue of ctx.issues) {
    if (ctx.inSprint(issue, ctx.end) && ctx.isDoneAt(issue, ctx.end)) {
      add(issue.assigneeId, 'finished');
      if (issue.isBug) add(issue.assigneeId, 'bugsFixed');
    }
    for (const change of issue.statusHistory) {
      if (!inWindow(change.at)) continue;
      const from = ctx.column(change.from);
      const to = ctx.column(change.to);
      if (isReviewColumn(from) && to.name !== from.name && change.by !== assigneeAt(issue, change.at)) {
        add(change.by, 'reviews');
      }
    }
    for (const comment of issue.comments) {
      if (inWindow(comment.at) && (assigneeAt(issue, comment.at) ?? issue.creatorId) !== comment.by) add(comment.by, 'comments');
    }
    add(issue.creatorId, 'organizing');
    for (const change of issue.sprintHistory) if (inWindow(change.at)) add(change.by, 'organizing');
    for (const change of issue.assigneeHistory) {
      if (inWindow(change.at) && change.to !== change.by) add(change.by, 'organizing');
    }
  }
  return byPerson;
}

/**
 * Slide 6: one card per person, with their standout number and awards.
 * Standout = the metric where the person's value is the largest share of the team's best.
 * Awards need a value > 0; ties go to the earlier name alphabetically; one person can hold several.
 * Null when nobody was involved.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').TeamSlide | null}
 */
export function team(input, ctx) {
  if (ctx.people.length === 0) return null;
  const metrics = metricsFor(ctx);
  const best = Object.fromEntries(METRICS.map((m) => [m, Math.max(...[...metrics.values()].map((x) => x[m]))]));

  const awards = [];
  for (const award of AWARDS) {
    if (best[award.metric] <= 0) continue;
    const winner = [...ctx.people]
      .sort((a, b) => a.name.localeCompare(b.name))
      .find((p) => metrics.get(p.id)[award.metric] === best[award.metric]);
    awards.push({ id: award.id, label: award.label, personId: winner.id, value: best[award.metric] });
  }

  const people = ctx.people.map((person) => {
    const mine = metrics.get(person.id);
    let standout = null;
    for (const metric of METRICS) {
      if (mine[metric] <= 0) continue;
      const share = mine[metric] / best[metric];
      if (!standout || share > standout.share) standout = { metric, value: mine[metric], share };
    }
    return {
      ...person,
      metrics: mine,
      standout: standout && { metric: standout.metric, value: standout.value },
      awards: awards.filter((a) => a.personId === person.id).map((a) => a.id),
    };
  });

  return { id: 'team', people, awards };
}
