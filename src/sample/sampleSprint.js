/**
 * The built-in sample sprint ("Try a sample sprint"): a complete, made-up engine input that runs
 * through the same engine as real data. Placeholder until Eugene's story arrives.
 * Sprint 4, Nov 23 → Dec 6 (14 days), team Jane, Tom, Ada, Sam and Kofi.
 * Times in the tables are hours from the sprint start.
 */

const START = Date.parse('2026-11-23T09:00:00.000Z');
const COMPLETED_H = 320;
const at = (hours) => new Date(START + hours * 3600 * 1000).toISOString();

const SPRINT_ID = 4;
const NEXT_SPRINT = { id: 5, name: 'Sprint 5' };
const S = { todo: '1', progress: '2', review: '3', done: '4' };

/**
 * One sprint item.
 * - joined: null when planned before the start, else the hour it joined (created inside or moved in)
 * - path: [hour, status, by] moves after creation, starting from To Do
 * - left: [hour, sprintIdsAfter] when it left mid-sprint; carried: true when it went to Sprint 5 at completion
 */
function item({ key, summary, type = 'Story', points, assignee, creator = 'kofi', joined = null, createdInSprint = false, path, left, carried = false, comments = [] }) {
  const isBug = type === 'Bug';
  const created = joined != null && createdInSprint ? at(joined) : at(-100);
  const sprintHistory = [];
  if (joined == null) sprintHistory.push({ at: at(-72), sprintIdsBefore: [], sprintIdsAfter: [SPRINT_ID], by: 'kofi' });
  if (joined != null && !createdInSprint) sprintHistory.push({ at: at(joined), sprintIdsBefore: [], sprintIdsAfter: [SPRINT_ID], by: 'kofi' });
  if (left) sprintHistory.push({ at: at(left[0]), sprintIdsBefore: [SPRINT_ID], sprintIdsAfter: left[1], by: 'kofi' });
  if (carried) sprintHistory.push({ at: at(COMPLETED_H + 0.001), sprintIdsBefore: [SPRINT_ID], sprintIdsAfter: [SPRINT_ID, NEXT_SPRINT.id], by: 'jane' });

  let from = S.todo;
  const statusHistory = path.map(([hours, to, by = assignee]) => {
    const change = { at: at(hours), from, to, by };
    from = to;
    return change;
  });

  return {
    key,
    summary,
    type,
    isBug,
    isSubtask: false,
    points,
    assigneeId: assignee,
    creatorId: creator,
    created,
    initialStatus: S.todo,
    statusHistory,
    sprintHistory,
    assigneeHistory: [],
    comments: comments.map(([hours, by]) => ({ at: at(hours), by })),
  };
}

/** A finished item: picked up at `pick`, worked for `work` hours, reviewed for `review` hours. */
const finished = (key, summary, type, points, assignee, pick, work, review, reviewer = 'tom', extra = {}) =>
  item({
    key,
    summary,
    type,
    points,
    assignee,
    path: [
      [pick, S.progress],
      [pick + work, S.review],
      [pick + work + review, S.done, reviewer],
    ],
    ...extra,
  });

const issues = [
  finished('SCRUM-1', 'Sign-up form', 'Story', 5, 'jane', 6, 26, 40, 'tom', { comments: [[20, 'sam'], [40, 'tom']] }),
  finished('SCRUM-2', 'Email verification', 'Story', 3, 'jane', 9, 24, 36),
  finished('SCRUM-3', 'Password rules', 'Story', 2, 'sam', 10, 18, 30),
  finished('SCRUM-4', 'Fix sign-up crash on Safari', 'Bug', 3, 'ada', 7, 14, 44, 'tom', { comments: [[15, 'sam']] }),
  finished('SCRUM-5', 'Welcome email', 'Story', 2, 'sam', 11, 20, 38),
  finished('SCRUM-6', 'Fix typo in terms', 'Bug', 1.5, 'ada', 8, 10, 32),
  finished('SCRUM-7', 'Login page', 'Story', 5, 'jane', 9, 30, 144, 'tom', { comments: [[60, 'sam'], [110, 'jane'], [150, 'sam'], [160, 'automation']] }),
  finished('SCRUM-8', 'Fix double charge', 'Bug', 3, 'ada', 7, 26, 46, 'tom', { comments: [[30, 'sam']] }),
  finished('SCRUM-10', 'Card form', 'Story', 2, 'tom', 10, 30, 42, 'sam'),
  finished('SCRUM-11', 'Pricing page', 'Story', 2, 'sam', 12, 22, 40),
  finished('SCRUM-12', 'Fix broken reset link', 'Bug', 2, 'kofi', 8, 16, 34),
  finished('SCRUM-13', 'Receipt email', 'Story', 2, 'jane', 11, 26, 42),
  finished('SCRUM-14', 'Fix slow checkout', 'Bug', 2, 'ada', 9, 24, 48, 'tom', { comments: [[70, 'sam']] }),
  finished('SCRUM-15', 'Analytics events', 'Task', 2, 'kofi', 12, 20, 36),
  finished('SCRUM-16', 'Onboarding copy', 'Task', 1, 'sam', 10, 14, 28),
  finished('SCRUM-17', 'Update payment SDK', 'Task', 1.5, 'tom', 8, 28, 40, 'sam'),
  finished('SCRUM-18', 'Accessibility pass', 'Story', 1, 'jane', 11, 26, 50),
  finished('SCRUM-19', 'Copy tweak on paywall', 'Task', 1, 'kofi', 104, 20, 30, 'tom', { joined: 100, createdInSprint: true, creator: 'jane' }),
  item({
    key: 'SCRUM-9',
    summary: 'Payment screen',
    points: 5,
    assignee: 'tom',
    joined: 190,
    path: [
      [194, S.progress],
      [224, S.review],
    ],
    carried: true,
    comments: [[230, 'sam'], [260, 'jane']],
  }),
  item({
    key: 'SCRUM-20',
    summary: 'Saved cards',
    points: 3,
    assignee: 'sam',
    joined: 260,
    path: [[276, S.progress]],
    carried: true,
  }),
  item({ key: 'SCRUM-21', summary: 'Refund flow', points: 2, assignee: 'ada', joined: 280, createdInSprint: true, path: [] }),
  item({
    key: 'SCRUM-22',
    summary: 'Invoice PDF',
    points: 1,
    assignee: 'kofi',
    path: [
      [10, S.progress],
      [40, S.review],
      [80, S.done, 'tom'],
      [308, S.progress, 'jane'],
    ],
    carried: true,
  }),
  item({ key: 'SCRUM-23', summary: 'Dark mode toggle', points: 3, assignee: 'sam', path: [], left: [12, []] }),
  item({ key: 'SCRUM-24', summary: 'Social login', points: 5, assignee: 'tom', path: [], left: [15, [NEXT_SPRINT.id]] }),
];

const bug = (key, summary, createdH, fixHours, priority, assignee) => ({
  key,
  summary,
  created: at(createdH),
  doneAt: fixHours == null ? null : at(createdH + fixHours),
  priority,
  assigneeId: assignee,
});

const pastSprint = (id, name, startDay, days, finished, finishedPoints, bugFixShare) => ({
  id,
  name,
  start: new Date(START + startDay * 86400000).toISOString(),
  completed: new Date(START + (startDay + days) * 86400000).toISOString(),
  finished,
  finishedPoints,
  bugFixShare,
});

/** @type {import('../engine/types.js').EngineInput} */
export const sampleSprint = {
  sprint: {
    id: SPRINT_ID,
    name: 'Sprint 4',
    goal: 'Users can sign up\nUsers can pay',
    start: at(0),
    completed: at(COMPLETED_H),
    plannedEnd: at(COMPLETED_H),
    nextSprint: NEXT_SPRINT,
  },
  columns: [
    { name: 'To Do', statusIds: [S.todo], category: 'todo' },
    { name: 'In Progress', statusIds: [S.progress], category: 'inprogress' },
    { name: 'In Review', statusIds: [S.review], category: 'inprogress' },
    { name: 'Done', statusIds: [S.done], category: 'done' },
  ],
  statuses: {
    [S.todo]: { name: 'To Do', category: 'todo' },
    [S.progress]: { name: 'In Progress', category: 'inprogress' },
    [S.review]: { name: 'In Review', category: 'inprogress' },
    [S.done]: { name: 'Done', category: 'done' },
  },
  hasBugType: true,
  people: {
    jane: { name: 'Jane', avatarUrl: null, isApp: false },
    tom: { name: 'Tom', avatarUrl: null, isApp: false },
    ada: { name: 'Ada', avatarUrl: null, isApp: false },
    sam: { name: 'Sam', avatarUrl: null, isApp: false },
    kofi: { name: 'Kofi', avatarUrl: null, isApp: false },
    automation: { name: 'Automation for Jira', avatarUrl: null, isApp: true },
  },
  issues,
  bugsReported: [
    bug('SCRUM-25', 'Checkout button hidden on small screens', 10, 20, 'High', 'ada'),
    bug('SCRUM-26', 'Wrong currency symbol', 30, 30, 'Medium', 'ada'),
    bug('SCRUM-27', 'Session expires too early', 60, 36, 'High', 'kofi'),
    bug('SCRUM-28', 'Duplicate welcome email', 90, 44, 'Low', 'sam'),
    bug('SCRUM-29', 'Card number not masked', 120, 60, 'Highest', 'tom'),
    bug('SCRUM-30', 'Receipt shows old address', 200, null, 'Medium', 'jane'),
    bug('SCRUM-31', 'Refund total off by a cent', 290, null, 'High', 'ada'),
  ],
  pastSprints: [
    pastSprint(3, 'Sprint 3', -14, 14, 12, 29, 0.15),
    pastSprint(2, 'Sprint 2', -28, 14, 14, 33, 0.2),
    pastSprint(1, 'Sprint 1', -42, 14, 10, 25, 0.1),
    pastSprint(0, 'Sprint 0', -47, 5, 4, 8, null),
  ],
};
