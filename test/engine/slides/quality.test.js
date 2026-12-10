import { describe, it, expect } from 'vitest';
import { quality } from '../../../src/engine/slides/quality.js';
import { createContext } from '../../../src/engine/context.js';
import { makeInput, issue, moves, at } from '../../fixtures/builders.js';

const run = (input) => quality(input, createContext(input));
const bug = (key, created, doneAt, priority = 'Medium') => ({ key, summary: key, created: at(created), doneAt: doneAt == null ? null : at(doneAt), priority, assigneeId: 'u1' });

describe('quality', () => {
  const input = makeInput({
    issues: [
      issue({ key: 'A-1', points: 3, isBug: true, statusHistory: moves([[5, '4']]) }),
      issue({ key: 'A-2', points: 9, statusHistory: moves([[5, '4']]) }),
    ],
    bugsReported: [
      bug('B-1', 10, 22),
      bug('B-2', 20, 56),
      bug('B-3', 30, 54),
      bug('B-4', 40, null, 'Low'),
      bug('B-5', 50, 300, 'Highest'),
    ],
    pastSprints: [{ id: 9, name: 'S0', start: at(-300), completed: at(-60), finished: 4, finishedPoints: 8, bugFixShare: 0.15 }],
  });

  it('counts reported, fixed in the window and open, with the typical fix time', () => {
    expect(run(input)).toMatchObject({
      reported: 5,
      fixed: 3,
      open: 2,
      typicalFixMs: 24 * 60 * 60 * 1000,
      typicalFixLabel: '1 day',
      bugFixPct: 50,
      previousPct: 15,
    });
  });

  it('orders open bugs by priority', () => {
    expect(run(input).openList.map((b) => [b.key, b.priority])).toEqual([
      ['B-5', 'Highest'],
      ['B-4', 'Low'],
    ]);
  });

  it('returns zero when no bugs were reported, null without a Bug type', () => {
    expect(run(makeInput())).toEqual({ id: 'quality', zero: true });
    expect(run(makeInput({ hasBugType: false }))).toBeNull();
  });
});
