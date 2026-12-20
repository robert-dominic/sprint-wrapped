import { describe, it, expect } from 'vitest';
import { overview } from '../../../src/engine/slides/overview.js';
import { createContext } from '../../../src/engine/context.js';
import { makeInput, issue, moves, at, sprintMove } from '../../fixtures/builders.js';

const run = (input) => overview(input, createContext(input));

describe('overview', () => {
  it('shows name, range, length, item count at completion and goals', () => {
    const input = makeInput({
      sprint: { name: 'Sprint 7', goal: 'Sign up\n\n  Pay  \n' },
      issues: [
        issue({ key: 'A-1' }),
        issue({ key: 'A-2', sprintHistory: [sprintMove(-5, [], [10]), sprintMove(50, [10], [])] }),
        issue({ key: 'A-3', isSubtask: true }),
      ],
    });
    const slide = run(input);
    expect(slide).toMatchObject({
      id: 'overview',
      name: 'Sprint 7',
      range: 'Jan 5 to Jan 15',
      length: { value: 10, unit: 'days' },
      itemCount: 1,
      goals: ['Sign up', 'Pay'],
    });
  });

  it('lists everyone involved in the window, sorted, without apps', () => {
    const input = makeInput({
      people: {
        u1: { name: 'Zoe', avatarUrl: 'z.png', isApp: false },
        u2: { name: 'Ben', avatarUrl: null, isApp: false },
        u3: { name: 'Cy', avatarUrl: null, isApp: false },
        u4: { name: 'Late', avatarUrl: null, isApp: false },
        bot: { name: 'Bot', avatarUrl: null, isApp: true },
      },
      issues: [
        issue({
          assigneeId: 'u1',
          creatorId: 'bot',
          statusHistory: moves([[5, '2', 'u2'], [300, '3', 'u4']]),
          comments: [{ at: at(10), by: 'u3' }, { at: at(12), by: 'bot' }],
        }),
      ],
    });
    expect(run(input).people).toEqual([
      { id: 'u2', name: 'Ben', avatarUrl: null },
      { id: 'u3', name: 'Cy', avatarUrl: null },
      { id: 'u1', name: 'Zoe', avatarUrl: 'z.png' },
    ]);
  });
});
