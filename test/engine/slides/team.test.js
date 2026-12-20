import { describe, it, expect } from 'vitest';
import { team } from '../../../src/engine/slides/team.js';
import { createContext } from '../../../src/engine/context.js';
import { makeInput, issue, moves, at, sprintMove } from '../../fixtures/builders.js';

const run = (input) => team(input, createContext(input));

const people = {
  u1: { name: 'Ann', avatarUrl: null, isApp: false },
  u2: { name: 'Ben', avatarUrl: null, isApp: false },
  u3: { name: 'Cy', avatarUrl: null, isApp: false },
  bot: { name: 'Bot', avatarUrl: null, isApp: true },
};

describe('team', () => {
  const input = makeInput({
    people,
    issues: [
      issue({ key: 'A-1', points: 5, assigneeId: 'u1', creatorId: 'u3', statusHistory: moves([[5, '2', 'u1'], [20, '3', 'u1'], [30, '4', 'u2']]) }),
      issue({ key: 'A-2', points: 3, isBug: true, assigneeId: 'u2', creatorId: 'u3', statusHistory: moves([[5, '2', 'u2'], [20, '3', 'u2'], [40, '4', 'u2']]) }),
      issue({
        key: 'A-3',
        points: 2,
        assigneeId: 'u2',
        creatorId: 'bot',
        sprintHistory: [sprintMove(10, [], [10], 'u3')],
        assigneeHistory: [
          { at: at(11), from: null, to: 'u2', by: 'u3' },
          { at: at(12), from: 'u2', to: 'u2', by: 'u2' },
        ],
        comments: [{ at: at(15), by: 'u1' }, { at: at(16), by: 'u1' }, { at: at(500), by: 'u2' }],
      }),
    ],
  });
  const slide = run(input);
  const byId = Object.fromEntries(slide.people.map((p) => [p.id, p]));

  it('counts each metric per person', () => {
    expect(byId.u1.metrics).toEqual({ finished: 1, reviews: 0, bugsFixed: 0, comments: 2, organizing: 0 });
    expect(byId.u2.metrics).toEqual({ finished: 1, reviews: 1, bugsFixed: 1, comments: 0, organizing: 0 });
    expect(byId.u3.metrics).toEqual({ finished: 0, reviews: 0, bugsFixed: 0, comments: 0, organizing: 4 });
  });

  it('does not count a move out of review by the item’s own assignee as a review', () => {
    expect(byId.u2.metrics.reviews).toBe(1);
  });

  it('gives awards to the best (ties alphabetical), and the standout where each person ranks highest (ties by metric order)', () => {
    expect(slide.awards).toEqual([
      { id: 'finisher', label: 'Finisher', personId: 'u1', value: 1 },
      { id: 'unblocker', label: 'Unblocker', personId: 'u2', value: 1 },
      { id: 'bugSquasher', label: 'Bug squasher', personId: 'u2', value: 1 },
      { id: 'organizer', label: 'Organizer', personId: 'u3', value: 4 },
      { id: 'helper', label: 'Helper', personId: 'u1', value: 2 },
    ]);
    expect(byId.u1.standout).toEqual({ metric: 'finished', value: 1 });
    expect(byId.u2.standout).toEqual({ metric: 'finished', value: 1 });
    expect(byId.u3.standout).toEqual({ metric: 'organizing', value: 4 });
    expect(byId.u2.awards).toEqual(['unblocker', 'bugSquasher']);
    expect(slide.people.map((p) => p.id)).toEqual(['u1', 'u2', 'u3']);
  });

  it('counts only comments on someone else’s item (its assignee then, or its creator when unassigned)', () => {
    const own = makeInput({
      people,
      issues: [
        issue({ key: 'A-1', assigneeId: 'u1', creatorId: 'u3', comments: [{ at: at(5), by: 'u1' }, { at: at(6), by: 'u2' }] }),
        issue({ key: 'A-2', assigneeId: null, creatorId: 'u2', comments: [{ at: at(5), by: 'u2' }, { at: at(6), by: 'u3' }] }),
        issue({
          key: 'A-3',
          assigneeId: 'u3',
          creatorId: 'u3',
          assigneeHistory: [{ at: at(10), from: 'u1', to: 'u3', by: 'u3' }],
          comments: [{ at: at(5), by: 'u1' }, { at: at(20), by: 'u1' }],
        }),
      ],
    });
    const byPerson = Object.fromEntries(run(own).people.map((p) => [p.id, p.metrics.comments]));
    expect(byPerson).toEqual({ u1: 1, u2: 1, u3: 1 });
    expect(run(own).awards.find((a) => a.id === 'helper')).toEqual({ id: 'helper', label: 'Helper', personId: 'u1', value: 1 });
  });

  it('breaks award ties alphabetically and skips awards nobody earned', () => {
    const tie = makeInput({
      people,
      issues: [
        issue({ key: 'A-1', assigneeId: 'u2', statusHistory: moves([[5, '4', 'u2']]) }),
        issue({ key: 'A-2', assigneeId: 'u1', statusHistory: moves([[5, '4', 'u1']]) }),
      ],
    });
    const awards = run(tie).awards;
    expect(awards.find((a) => a.id === 'finisher').personId).toBe('u1');
    expect(awards.map((a) => a.id)).toEqual(['finisher', 'organizer']);
  });

  it('is null with nobody involved', () => {
    expect(run(makeInput({ people }))).toBeNull();
  });
});
