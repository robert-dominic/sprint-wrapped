import { describe, it, expect } from 'vitest';
import { scope } from '../../../src/engine/slides/scope.js';
import { createContext } from '../../../src/engine/context.js';
import { makeInput, issue, at, sprintMove } from '../../fixtures/builders.js';

const run = (input) => scope(input, createContext(input));
const planned = (key) => issue({ key, sprintHistory: [sprintMove(-5, [], [10])] });

describe('scope', () => {
  it('counts planned, added, removed and the net change', () => {
    const input = makeInput({
      issues: [
        planned('A-1'),
        planned('A-2'),
        planned('A-3'),
        planned('A-4'),
        issue({ key: 'A-5', sprintHistory: [sprintMove(-5, [], [10]), sprintMove(30, [10], [], 'u2')] }),
        issue({ key: 'A-6', sprintHistory: [sprintMove(-5, [], [10]), sprintMove(40, [10], [11])] }),
        issue({ key: 'A-7', sprintHistory: [sprintMove(-5, [], []), sprintMove(50, [], [10], 'u2')] }),
        issue({ key: 'A-8', created: at(60), creatorId: 'u2' }),
      ],
    });
    const slide = run(input);
    expect(slide).toMatchObject({ plannedAtStart: 6, atEnd: 6, netPct: 0 });
    expect(slide.added).toEqual([
      { key: 'A-7', summary: 'Item', by: 'u2', at: at(50), day: 'Day 3', finished: false },
      { key: 'A-8', summary: 'Item', by: 'u2', at: at(60), day: 'Day 3', finished: false },
    ]);
    expect(slide.removed).toEqual([
      { key: 'A-5', summary: 'Item', by: 'u2', at: at(30), day: 'Day 2', went: { kind: 'backlog' } },
      { key: 'A-6', summary: 'Item', by: 'u1', at: at(40), day: 'Day 2', went: { kind: 'next', sprintId: 11, sprintName: 'Sprint 2' } },
    ]);
  });

  it('marks added items that were Done at completion', () => {
    const input = makeInput({
      issues: [planned('A-1'), issue({ key: 'A-2', created: at(20), statusHistory: [{ at: at(30), from: '1', to: '4', by: 'u1' }] })],
    });
    expect(run(input).added).toMatchObject([{ key: 'A-2', finished: true }]);
  });

  it('counts an item added and removed again in both lists', () => {
    const input = makeInput({
      issues: [planned('A-1'), issue({ key: 'A-2', sprintHistory: [sprintMove(20, [], [10]), sprintMove(30, [10], [])] })],
    });
    const slide = run(input);
    expect(slide.added.map((a) => a.key)).toEqual(['A-2']);
    expect(slide.removed.map((a) => a.key)).toEqual(['A-2']);
    expect(slide.netPct).toBe(0);
  });

  it('does not count items carried over at completion as removed', () => {
    const input = makeInput({
      issues: [planned('A-1'), issue({ key: 'A-2', created: at(10), sprintHistory: [sprintMove(240.001, [10], [10, 11])] })],
    });
    const slide = run(input);
    expect(slide.removed).toEqual([]);
    expect(slide.added.map((a) => a.key)).toEqual(['A-2']);
    expect(slide.netPct).toBe(100);
  });

  it('is null when nothing was added or removed', () => {
    expect(run(makeInput({ issues: [planned('A-1')] }))).toBeNull();
  });
});
