import { describe, it, expect } from 'vitest';
import { delivery, verdictFor } from '../../../src/engine/slides/delivery.js';
import { createContext } from '../../../src/engine/context.js';
import { makeInput, issue, moves } from '../../fixtures/builders.js';

const run = (input) => delivery(input, createContext(input));

describe('delivery', () => {
  it('judges Done at completion, not today', () => {
    const input = makeInput({
      issues: [
        issue({ key: 'A-1', points: 5, statusHistory: moves([[10, '4']]) }),
        issue({ key: 'A-2', points: 3, statusHistory: moves([[300, '4']]) }),
        issue({ key: 'A-3', points: 2, statusHistory: moves([[10, '4'], [100, '2']]) }),
      ],
    });
    expect(run(input)).toMatchObject({
      unit: 'points',
      finishedSize: 5,
      unfinishedSize: 5,
      totalSize: 10,
      finishedItems: 1,
      totalItems: 3,
      pct: 50,
      verdict: 'Mixed delivery',
      celebrate: false,
    });
  });

  it('counts items when points are missing', () => {
    const input = makeInput({
      issues: [issue({ key: 'A-1', statusHistory: moves([[10, '4']]) }), issue({ key: 'A-2' })],
    });
    expect(run(input)).toMatchObject({ unit: 'items', finishedSize: 1, totalSize: 2, pct: 50 });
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
