import { describe, it, expect } from 'vitest';
import { time } from '../../../src/engine/slides/time.js';
import { createContext } from '../../../src/engine/context.js';
import { makeInput, issue, moves, sprintMove, HOUR } from '../../fixtures/builders.js';

const run = (input) => time(input, createContext(input));

describe('time', () => {
  it('splits item-time into groups and columns, adding up to 100', () => {
    const input = makeInput({
      issues: [
        issue({ key: 'A-1', statusHistory: moves([[10, '2'], [40, '3'], [110, '4']]) }),
        issue({ key: 'A-2', statusHistory: moves([[20, '2'], [50, '4']]) }),
      ],
    });
    const slide = run(input);
    expect(slide.totalMs).toBe(160 * HOUR);
    expect(slide.groups).toEqual([
      { id: 'waiting', label: 'Waiting to start', ms: 30 * HOUR, pct: 19 },
      { id: 'working', label: 'Being worked on', ms: 60 * HOUR, pct: 37 },
      { id: 'review', label: 'Waiting for review', ms: 70 * HOUR, pct: 44 },
    ]);
    expect(slide.columns.map((c) => [c.name, c.group, c.pct])).toEqual([
      ['To Do', 'waiting', 19],
      ['In Progress', 'working', 37],
      ['In Review', 'review', 44],
    ]);
    expect(slide.headline).toEqual({ id: 'review', label: 'Waiting for review', pct: 44, tiedWith: [] });
    expect(slide).not.toHaveProperty('sentence');
  });

  it('lists the groups that show the same % as the headline', () => {
    const input = makeInput({
      issues: [issue({ key: 'A-1', statusHistory: moves([[10, '2'], [20, '3'], [30, '4']]) })],
    });
    const slide = run(input);
    expect(slide.groups.map((g) => g.pct)).toEqual([34, 33, 33]);
    expect(slide.headline).toMatchObject({ id: 'waiting', tiedWith: [] });

    const tied = run(makeInput({ issues: [issue({ key: 'A-1', statusHistory: moves([[20, '2'], [40, '4']]) })] }));
    expect(tied.headline).toMatchObject({ id: 'waiting', pct: 50, tiedWith: ['working'] });
  });

  it('ignores time outside the window and while out of the sprint', () => {
    const input = makeInput({
      issues: [
        issue({
          statusHistory: moves([[-48, '2'], [300, '4']]),
          sprintHistory: [sprintMove(-5, [], [10]), sprintMove(100, [10], [])],
        }),
      ],
    });
    expect(run(input).totalMs).toBe(100 * HOUR);
  });

  it('is null when no time was spent in a non-Done column', () => {
    const input = makeInput({ issues: [issue({ initialStatus: '4' })] });
    expect(run(input)).toBeNull();
  });
});
