import { describe, it, expect } from 'vitest';
import { bottlenecks } from '../../../src/engine/slides/bottlenecks.js';
import { createContext } from '../../../src/engine/context.js';
import { makeInput, issue, moves, HOUR } from '../../fixtures/builders.js';

const run = (input) => bottlenecks(input, createContext(input));

/** An item picked up at `pick`, in review for `reviewHours`, then done (or not, if done is false). */
const reviewed = (key, pick, workHours, reviewHours, done = true) =>
  issue({
    key,
    statusHistory: moves([
      [pick, '2'],
      [pick + workHours, '3'],
      ...(done ? [[pick + workHours + reviewHours, '4']] : []),
    ]),
  });

describe('bottlenecks', () => {
  it('flags items >= 2x the column median and >= 5% of the sprint, ranked by excess', () => {
    const input = makeInput({
      issues: [
        reviewed('A-1', 0, 10, 10),
        reviewed('A-2', 0, 10, 12),
        reviewed('A-3', 0, 10, 14),
        reviewed('A-4', 0, 10, 100),
        reviewed('A-5', 0, 10, 60),
        reviewed('A-6', 0, 10, 230, false),
      ],
    });
    const slide = run(input);
    expect(slide.all.map((b) => [b.key, b.column, b.timeMs / HOUR, b.usualMs / HOUR])).toEqual([
      ['A-6', 'In Review', 230, 37],
      ['A-4', 'In Review', 100, 37],
    ]);
    expect(slide.top).toHaveLength(2);
    expect(slide.more).toBe(0);
    expect(slide.all[0]).toMatchObject({ finished: false, alsoUnfinished: true, label: '9.6 days', usualLabel: '1.5 days' });
    expect(slide.all[1]).toMatchObject({ finished: true, alsoUnfinished: false });
    expect(slide.all[0].where).toBe('in review');
    expect(slide.title).toBe('Work got stuck in review');
    expect(slide.sentence).toBe("2 items took far longer than this team's usual.");
  });

  it('adds "The worst 2:" when more items are behind "+ more", and words a single item', () => {
    const many = makeInput({
      issues: [
        reviewed('A-1', 0, 10, 10), reviewed('A-2', 0, 10, 10), reviewed('A-3', 0, 10, 10), reviewed('A-4', 0, 10, 10),
        reviewed('A-5', 0, 10, 60), reviewed('A-6', 0, 10, 70), reviewed('A-7', 0, 10, 80),
      ],
    });
    expect(run(many).sentence).toBe("3 items took far longer than this team's usual. The worst 2:");
    const one = makeInput({
      issues: [reviewed('A-1', 0, 10, 10), reviewed('A-2', 0, 10, 10), reviewed('A-3', 0, 10, 10), reviewed('A-4', 0, 10, 100)],
    });
    expect(run(one).sentence).toBe("1 item took far longer than this team's usual.");
  });

  it('titles a slide led by waiting to start differently', () => {
    const waiting = makeInput({
      issues: [
        reviewed('A-1', 10, 10, 10), reviewed('A-2', 10, 10, 10), reviewed('A-3', 10, 10, 10),
        reviewed('A-4', 200, 10, 10),
      ],
    });
    const slide = run(waiting);
    expect(slide.top[0]).toMatchObject({ group: 'waiting', where: 'before it started' });
    expect(slide.title).toBe('Work waited too long to start');
  });

  it('needs at least 5% of the sprint length', () => {
    const input = makeInput({
      issues: [reviewed('A-1', 0, 1, 1), reviewed('A-2', 0, 1, 1), reviewed('A-3', 0, 1, 1), reviewed('A-4', 0, 1, 11)],
    });
    expect(run(input)).toBeNull();
  });

  it('uses the board-wide median when fewer than 3 items passed through a column', () => {
    const input = makeInput({
      issues: [
        issue({ key: 'A-1', statusHistory: moves([[10, '2'], [20, '4']]) }),
        issue({ key: 'A-2', statusHistory: moves([[10, '2'], [20, '4']]) }),
        issue({ key: 'A-3', statusHistory: moves([[10, '2'], [20, '3'], [80, '4']]) }),
      ],
    });
    const slide = run(input);
    expect(slide.all.map((b) => [b.key, b.column, b.usualMs / HOUR])).toEqual([['A-3', 'In Review', 10]]);
  });

  it('is null without any stuck item', () => {
    const input = makeInput({ issues: [reviewed('A-1', 0, 10, 10), reviewed('A-2', 0, 10, 10), reviewed('A-3', 0, 10, 10)] });
    expect(run(input)).toBeNull();
  });
});
