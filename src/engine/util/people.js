import { toMs } from './history.js';

/**
 * People involved in the sprint: assignees and creators of its items, plus anyone who changed
 * status, sprint or assignee, or commented, inside the window. App and bot accounts are left out.
 * Sorted by name.
 * @param {import('../types.js').EngineInput} input
 * @param {{ issues: import('../types.js').IssueInput[], start: number, end: number }} ctx
 * @returns {import('../types.js').PersonOut[]}
 */
export function peopleInvolved(input, ctx) {
  const ids = new Set();
  const inWindow = (t) => toMs(t) >= ctx.start && toMs(t) <= ctx.end;
  for (const issue of ctx.issues) {
    ids.add(issue.assigneeId);
    ids.add(issue.creatorId);
    for (const change of issue.statusHistory) if (inWindow(change.at)) ids.add(change.by);
    for (const change of issue.sprintHistory) if (inWindow(change.at)) ids.add(change.by);
    for (const change of issue.assigneeHistory) {
      if (!inWindow(change.at)) continue;
      ids.add(change.by);
      ids.add(change.from);
      ids.add(change.to);
    }
    for (const comment of issue.comments) if (inWindow(comment.at)) ids.add(comment.by);
  }
  return [...ids]
    .filter((id) => id != null && !input.people[id]?.isApp)
    .map((id) => ({
      id,
      name: input.people[id]?.name ?? 'Unknown user',
      avatarUrl: input.people[id]?.avatarUrl ?? null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
