/**
 * Hand-made sprints for the edge cases in spec 02. Each export is a complete engine input.
 */
import { makeInput, issue, moves, at, sprintMove } from './builders.js';

const finished = (key, extra = {}) => issue({ key, statusHistory: moves([[5, '2'], [30, '3'], [50, '4']]), ...extra });
const open = (key, extra = {}) => issue({ key, statusHistory: moves([[5, '2']]), ...extra });
const pastSprint = (n, ago) => ({
  id: 100 + n,
  name: `Past ${n}`,
  start: at(-24 * (ago + 10)),
  completed: at(-24 * ago),
  finished: 5,
  finishedPoints: 10,
  bugFixShare: null,
});

/** No item has story points: the story counts items. */
export const noPoints = makeInput({ issues: [finished('N-1'), finished('N-2'), open('N-3')] });

/** No sprint goal. */
export const noGoal = makeInput({ sprint: { goal: '' }, issues: [finished('G-1')] });

/** Several goals, one per line, with blank lines and spaces. */
export const severalGoals = makeInput({
  sprint: { goal: 'Users can sign up\n\n  Users can pay  \r\nAdmins can refund' },
  issues: [finished('G-1')],
});

/** The project has no Bug issue type. */
export const noBugType = makeInput({ hasBugType: false, issues: [finished('Q-1')] });

/** Bug type exists, but no bug was reported in the window. */
export const zeroBugs = makeInput({ hasBugType: true, bugsReported: [], issues: [finished('Q-1')] });

/** A 45-minute sprint: lengths, day labels and durations in minutes. */
export const minutesSprint = makeInput({
  sprint: { completed: at(0.75) },
  issues: [
    issue({ key: 'M-1', points: 2, statusHistory: moves([[0.1, '2'], [0.2, '3'], [0.3, '4']]) }),
    issue({ key: 'M-2', points: 2, statusHistory: moves([[0.1, '2'], [0.2, '3'], [0.25, '4']]) }),
    issue({ key: 'M-3', points: 2, statusHistory: moves([[0.1, '2'], [0.2, '3'], [0.28, '4']]) }),
    issue({ key: 'M-4', points: 3, statusHistory: moves([[0.05, '2'], [0.1, '3']]) }),
    issue({ key: 'M-5', points: 1, created: at(0.5) }),
  ],
});

/** Only 2 past sprints of similar length (and one of a very different length). */
export const fewPastSprints = makeInput({
  issues: [finished('V-1')],
  pastSprints: [pastSprint(3, 1), pastSprint(2, 12), { ...pastSprint(1, 23), completed: at(-24 * 23 + 24 * 30) }],
});

/** Nothing added or removed after the start. */
export const noScopeChange = makeInput({
  issues: [finished('S-1', { sprintHistory: [sprintMove(-5, [], [10])] }), open('S-2', { sprintHistory: [sprintMove(-5, [], [10])] })],
});

/** Every item was Done at completion. */
export const allFinished = makeInput({
  issues: [finished('F-1', { points: 3 }), finished('F-2', { points: 5 })],
  bugsReported: [{ key: 'B-1', summary: 'Crash', created: at(10), doneAt: at(30), priority: 'High', assigneeId: 'u1' }],
});

/** One person did everything. */
export const singlePerson = makeInput({
  people: { solo: { name: 'Solo', avatarUrl: null, isApp: false } },
  issues: [
    finished('P-1', { assigneeId: 'solo', creatorId: 'solo', isBug: true, statusHistory: moves([[5, '2', 'solo'], [30, '4', 'solo']]) }),
    open('P-2', { assigneeId: 'solo', creatorId: 'solo', statusHistory: moves([[5, '2', 'solo']]) }),
  ],
});

/** An automation account creates items, moves them and comments. */
export const botInHistory = makeInput({
  issues: [
    finished('X-1', {
      creatorId: 'bot',
      statusHistory: moves([[5, '2', 'bot'], [30, '3', 'u1'], [50, '4', 'u2']]),
      sprintHistory: [sprintMove(-5, [], [10], 'bot')],
      comments: [{ at: at(10), by: 'bot' }],
    }),
  ],
});
