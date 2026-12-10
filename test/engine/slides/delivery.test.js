import { describe, it, expect } from 'vitest';
import { delivery, verdictFor } from '../../../src/engine/slides/delivery.js';
import { createContext } from '../../../src/engine/context.js';
import { makeInput, issue, moves, at } from '../../fixtures/builders.js';

const run = (input) => delivery(input, createContext(input));

describe('delivery', () => {
  it('counts items Done at completion, not today', () => {
    const input = makeInput({
      issues: [
        issue({ key: 'A-1', points: 5, statusHistory: moves([[10, '4']]) }),
        issue({ key: 'A-2', points: 3, statusHistory: moves([[300, '4']]) }),
        issue({ key: 'A-3', points: 2, statusHistory: moves([[10, '4'], [100, '2']]) }),
      ],
    });
    expect(run(input)).toMatchObject({
      pct: 33,
      finishedItems: 1,
      unfinishedItems: 2,
      totalItems: 3,
      points: { finished: 5, total: 10, missingCount: 0 },
      verdict: 'A tough sprint',
      celebrate: false,
    });
  });

  it('uses points as they were at completion', () => {
    const input = makeInput({
      issues: [
        issue({ key: 'A-1', points: 13, pointsHistory: [{ at: at(300), from: 5, to: 13 }], statusHistory: moves([[10, '4']]) }),
        issue({ key: 'A-2', points: 3 }),
      ],
    });
    expect(run(input).points).toEqual({ finished: 5, total: 8, missingCount: 0 });
  });

  it('reports items without points when points are still reliable', () => {
    const items = Array.from({ length: 4 }, (_, i) => issue({ key: `A-${i}`, points: 2, statusHistory: moves([[10, '4']]) }));
    const input = makeInput({ issues: [...items, issue({ key: 'A-9', points: null })] });
    expect(run(input).points).toEqual({ finished: 8, total: 8, missingCount: 1 });
  });

  it('has no points when too few items have them', () => {
    const input = makeInput({
      issues: [issue({ key: 'A-1', statusHistory: moves([[10, '4']]) }), issue({ key: 'A-2', points: 3 })],
    });
    expect(run(input)).toMatchObject({ pct: 50, points: null });
  });

  it('celebrates at 90% and splits goals', () => {
    const input = makeInput({
      sprint: { goal: 'A\nB' },
      issues: [issue({ statusHistory: moves([[10, '4']]) })],
    });
    expect(run(input)).toMatchObject({ pct: 100, celebrate: true, verdict: 'Outstanding delivery', goals: ['A', 'B'] });
  });

  it('is null when nothing was in the sprint at completion', () => {
    expect(run(makeInput())).toBeNull();
  });

  it('has a verdict for each band', () => {
    expect([90, 89, 75, 74, 50, 49].map(verdictFor)).toEqual([
      'Outstanding delivery',
      'Solid delivery',
      'Solid delivery',
      'Mixed delivery',
      'Mixed delivery',
      'A tough sprint',
    ]);
  });
});
