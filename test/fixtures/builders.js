/**
 * Small builders for hand-made engine inputs. Times are given in hours from the sprint start.
 * Statuses: '1' To Do, '2' In Progress, '3' In Review, '4' Done.
 */

export const HOUR = 60 * 60 * 1000;
export const DAY = 24 * HOUR;
export const START_MS = Date.parse('2026-01-05T09:00:00.000Z');

/** ISO time `hours` after the sprint start. */
export const at = (hours) => new Date(START_MS + hours * HOUR).toISOString();

export const COLUMNS = [
  { name: 'To Do', statusIds: ['1'], category: 'todo' },
  { name: 'In Progress', statusIds: ['2'], category: 'inprogress' },
  { name: 'In Review', statusIds: ['3'], category: 'inprogress' },
  { name: 'Done', statusIds: ['4'], category: 'done' },
];

export const STATUSES = {
  1: { name: 'To Do', category: 'todo' },
  2: { name: 'In Progress', category: 'inprogress' },
  3: { name: 'In Review', category: 'inprogress' },
  4: { name: 'Done', category: 'done' },
};

/**
 * Status history from a list of [hours, toStatus, by], chaining `from` from the initial status.
 * @param {Array<[number, string, string?]>} list
 * @param {string} [initial]
 */
export function moves(list, initial = '1') {
  let from = initial;
  return list.map(([hours, to, by = 'u1']) => {
    const change = { at: at(hours), from, to, by };
    from = to;
    return change;
  });
}

/** A sprint item with sensible defaults: created a day before the start, inside the sprint, To Do. */
export function issue(overrides = {}) {
  return {
    key: 'T-1',
    summary: 'Item',
    type: 'Story',
    isBug: false,
    isSubtask: false,
    points: null,
    assigneeId: 'u1',
    creatorId: 'u1',
    created: at(-24),
    initialStatus: '1',
    statusHistory: [],
    sprintHistory: [],
    assigneeHistory: [],
    comments: [],
    ...overrides,
  };
}

/** A 10-day sprint (id 10) with the four standard columns and two people plus a bot. */
export function makeInput(overrides = {}) {
  return {
    sprint: {
      id: 10,
      name: 'Sprint 1',
      goal: '',
      start: at(0),
      completed: at(240),
      plannedEnd: at(240),
      nextSprint: { id: 11, name: 'Sprint 2' },
      ...overrides.sprint,
    },
    columns: COLUMNS,
    statuses: STATUSES,
    hasBugType: true,
    people: {
      u1: { name: 'Ann', avatarUrl: null, isApp: false },
      u2: { name: 'Ben', avatarUrl: null, isApp: false },
      bot: { name: 'Automation for Jira', avatarUrl: null, isApp: true },
    },
    issues: [],
    bugsReported: [],
    pastSprints: [],
    ...overrides,
    sprint: {
      id: 10,
      name: 'Sprint 1',
      goal: '',
      start: at(0),
      completed: at(240),
      plannedEnd: at(240),
      nextSprint: { id: 11, name: 'Sprint 2' },
      ...overrides.sprint,
    },
  };
}

/** A sprint-history entry at `hours` moving the item between sprint id lists. */
export const sprintMove = (hours, before, after, by = 'u1') => ({
  at: at(hours),
  sprintIdsBefore: before,
  sprintIdsAfter: after,
  by,
});
