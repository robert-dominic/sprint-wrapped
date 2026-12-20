import { describe, it, expect } from 'vitest';
import { unfinished } from '../../../src/engine/slides/unfinished.js';
import { createContext } from '../../../src/engine/context.js';
import { makeInput, issue, moves, at, sprintMove } from '../../fixtures/builders.js';

const run = (input, bottleneckKeys = []) => {
  const ctx = createContext(input);
  ctx.results.bottlenecks = bottleneckKeys.length ? { all: bottleneckKeys.map((key) => ({ key })) } : null;
  return unfinished(input, ctx);
};
const carried = (h = 240.002) => sprintMove(h, [10], [10, 11], 'u1');

describe('unfinished', () => {
  const input = makeInput({
    issues: [
      issue({ key: 'A-1', points: 3, statusHistory: moves([[5, '4']]) }),
      issue({ key: 'A-2', points: 5, statusHistory: moves([[5, '2'], [50, '3']]), sprintHistory: [sprintMove(-5, [], [10]), carried()] }),
      issue({ key: 'A-3', points: 2, created: at(60), sprintHistory: [carried()] }),
      issue({ key: 'A-4', points: 1, created: at(70) }),
    ],
  });

  it('lists open items with where they stopped and went', () => {
    const slide = run(input, ['A-2']);
    expect(slide.items).toEqual([
      { key: 'A-2', summary: 'Item', assigneeId: 'u1', points: 5, stoppedIn: 'In Review', stoppedIndex: 2, went: { kind: 'next', sprintId: 11, sprintName: 'Sprint 2' }, alsoBottleneck: true, addedMidSprint: false },
      { key: 'A-3', summary: 'Item', assigneeId: 'u1', points: 2, stoppedIn: 'To Do', stoppedIndex: 0, went: { kind: 'next', sprintId: 11, sprintName: 'Sprint 2' }, alsoBottleneck: false, addedMidSprint: true },
      { key: 'A-4', summary: 'Item', assigneeId: 'u1', points: 1, stoppedIn: 'To Do', stoppedIndex: 0, went: { kind: 'backlog' }, alsoBottleneck: false, addedMidSprint: true },
    ]);
    expect(slide.columns).toEqual(input.columns.map((c) => c.name));
    expect(slide).toMatchObject({ count: 3, points: { total: 8, missingCount: 0 }, toNext: 2, toBacklog: 1, nextSprintName: 'Sprint 2' });
  });

  it('picks the strongest insight covering at least half', () => {
    expect(run(input).insight).toEqual({ kind: 'added', count: 2, total: 3, text: '2 of the 3 were added mid-sprint' });
  });

  it('reports items that never started when that is the stronger story', () => {
    const slow = makeInput({
      issues: [
        issue({ key: 'A-1', sprintHistory: [sprintMove(-5, [], [10])] }),
        issue({ key: 'A-2', sprintHistory: [sprintMove(-5, [], [10])] }),
        issue({ key: 'A-3', statusHistory: moves([[5, '2']]) }),
      ],
    });
    expect(run(slow).insight).toEqual({ kind: 'neverStarted', count: 2, total: 3, text: '2 never started' });
  });

  it('words the insight for a single unfinished item', () => {
    const one = makeInput({ issues: [issue({ key: 'A-1', sprintHistory: [sprintMove(24, [], [10])] })] });
    expect(run(one).insight.text).toBe('It was added mid-sprint');
  });

  it('has no insight under half', () => {
    const mixed = makeInput({
      issues: [
        issue({ key: 'A-1', statusHistory: moves([[5, '2']]) }),
        issue({ key: 'A-2', statusHistory: moves([[5, '2']]) }),
        issue({ key: 'A-3', created: at(30), statusHistory: moves([[35, '2']]) }),
      ],
    });
    expect(run(mixed).insight).toBeNull();
  });

  it('has no points when too few items have them', () => {
    const noPoints = makeInput({ issues: [issue({ key: 'A-1' }), issue({ key: 'A-2', points: 3 })] });
    expect(run(noPoints)).toMatchObject({ count: 2, points: null });
  });

  it('ignores a move to another sprint long after completion', () => {
    const late = makeInput({ issues: [issue({ sprintHistory: [sprintMove(-5, [], [10]), sprintMove(260, [10], [10, 11])] })] });
    expect(run(late).items[0].went).toEqual({ kind: 'backlog' });
  });

  it('is null when everything finished', () => {
    expect(run(makeInput({ issues: [issue({ statusHistory: moves([[5, '4']]) })] }))).toBeNull();
  });
});
