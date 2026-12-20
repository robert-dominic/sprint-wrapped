import { describe, it, expect } from 'vitest';
import { buildStory } from '../../src/engine/index.js';
import { makeInput, issue, moves } from '../fixtures/builders.js';

describe('buildStory', () => {
  it('removes null slides and keeps the story order', () => {
    const input = makeInput({
      hasBugType: false,
      sprint: { goal: 'Ship it' },
      issues: [issue({ key: 'A-1', statusHistory: moves([[5, '2'], [20, '4']]) })],
    });
    const story = buildStory(input);
    expect(story.slides.map((s) => s.id)).toEqual(['overview', 'delivery', 'time', 'team', 'summary']);
  });

  it('describes the sprint for the player', () => {
    const story = buildStory(makeInput({ issues: [issue()] }));
    expect(story.sprint).toEqual({
      id: 10,
      name: 'Sprint 1',
      start: '2026-01-05T09:00:00.000Z',
      end: '2026-01-15T09:00:00.000Z',
      days: 10,
      length: { value: 10, unit: 'days' },
      range: 'Jan 5 to Jan 15',
      points: { reliable: false, coverage: 0, missing: 1 },
      people: [{ id: 'u1', name: 'Ann', avatarUrl: null }],
    });
  });

  it('never shows sub-tasks', () => {
    const story = buildStory(makeInput({ issues: [issue({ key: 'A-1' }), issue({ key: 'A-2', isSubtask: true })] }));
    expect(story.slides[0].itemCount).toBe(1);
  });
});
