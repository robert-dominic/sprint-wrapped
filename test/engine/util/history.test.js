import { describe, it, expect } from 'vitest';
import { statusAt, inSprintAt, sprintIdsAt, assigneeAt, timeline, sprintIntervals, pointsAt } from '../../../src/engine/util/history.js';
import { issue, moves, at, sprintMove, HOUR, START_MS } from '../../fixtures/builders.js';

const sprint = { id: 10, start: START_MS, end: START_MS + 100 * HOUR };

describe('statusAt', () => {
  const item = issue({ statusHistory: moves([[10, '2'], [20, '3'], [30, '4']]) });

  it('is null before the item existed', () => {
    expect(statusAt(item, at(-48))).toBeNull();
  });

  it('starts from the initial status', () => {
    expect(statusAt(item, at(5))).toBe('1');
  });

  it('replays changes, including one exactly at t', () => {
    expect(statusAt(item, at(10))).toBe('2');
    expect(statusAt(item, at(25))).toBe('3');
    expect(statusAt(item, at(500))).toBe('4');
  });
});

describe('inSprintAt / sprintIntervals', () => {
  it('counts an item created inside the sprint from its creation', () => {
    const item = issue({ created: at(30) });
    expect(inSprintAt(item, 10, at(29))).toBe(false);
    expect(inSprintAt(item, 10, at(30))).toBe(true);
    expect(sprintIntervals(item, 10)).toEqual([[START_MS + 30 * HOUR, Infinity]]);
  });

  it('replays joins and leaves, comparing ids as strings', () => {
    const item = issue({
      sprintHistory: [sprintMove(-5, [], ['10']), sprintMove(40, ['10'], []), sprintMove(60, [], [10])],
    });
    expect(inSprintAt(item, 10, at(-10))).toBe(false);
    expect(inSprintAt(item, 10, at(0))).toBe(true);
    expect(inSprintAt(item, 10, at(40))).toBe(false);
    expect(inSprintAt(item, 10, at(50))).toBe(false);
    expect(inSprintAt(item, 10, at(60))).toBe(true);
  });

  it('keeps a closed sprint when the item is carried to the next one', () => {
    const item = issue({ sprintHistory: [sprintMove(-5, [], [10]), sprintMove(100.01, [10], [10, 11])] });
    expect(inSprintAt(item, 10, at(100))).toBe(true);
    expect(sprintIdsAt(item, at(101))).toEqual([10, 11]);
  });
});

describe('assigneeAt', () => {
  it('replays from the first change, or uses the assignee at completion', () => {
    const item = issue({
      assigneeId: 'u2',
      assigneeHistory: [{ at: at(20), from: 'u1', to: 'u2', by: 'u1' }],
    });
    expect(assigneeAt(item, at(10))).toBe('u1');
    expect(assigneeAt(item, at(20))).toBe('u2');
    expect(assigneeAt(issue({ assigneeId: 'u2' }), at(10))).toBe('u2');
  });
});

describe('timeline', () => {
  it('clips status periods to the sprint window', () => {
    const item = issue({ statusHistory: moves([[-10, '2'], [30, '3'], [150, '4']]) });
    const periods = timeline(item, sprint).map((p) => [p.statusId, p.ms / HOUR]);
    expect(periods).toEqual([
      ['2', 30],
      ['3', 70],
    ]);
  });

  it('counts only the time the item was in the sprint', () => {
    const item = issue({
      sprintHistory: [sprintMove(-5, [], [10]), sprintMove(20, [10], []), sprintMove(50, [], [10])],
      statusHistory: moves([[10, '2']]),
    });
    const periods = timeline(item, sprint).map((p) => [p.statusId, p.ms / HOUR]);
    expect(periods).toEqual([
      ['1', 10],
      ['2', 10],
      ['2', 50],
    ]);
  });

  it('starts at creation for items created mid-sprint', () => {
    const item = issue({ created: at(90) });
    expect(timeline(item, sprint).map((p) => p.ms / HOUR)).toEqual([10]);
  });
});

describe('pointsAt', () => {
  it('replays points history, using the first change’s old value before it', () => {
    const item = issue({
      points: 8,
      pointsHistory: [
        { at: at(10), from: 3, to: 5 },
        { at: at(300), from: 5, to: 8 },
      ],
    });
    expect(pointsAt(item, at(0))).toBe(3);
    expect(pointsAt(item, at(10))).toBe(5);
    expect(pointsAt(item, at(240))).toBe(5);
    expect(pointsAt(item, at(400))).toBe(8);
  });

  it('uses the current value without history', () => {
    expect(pointsAt(issue({ points: 2 }), at(0))).toBe(2);
    expect(pointsAt(issue({ points: null, pointsHistory: [] }), at(0))).toBeNull();
  });
});
