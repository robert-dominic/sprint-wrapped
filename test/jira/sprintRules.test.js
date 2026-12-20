import { describe, it, expect } from 'vitest';
import { pickNextSprint, pickPastSprints, currentSprintName } from '../../src/jira/sprintRules.js';

const sprints = [
  { id: 1, name: 'S1', state: 'closed', start: '2026-10-01T09:00:00Z', completed: '2026-10-14T17:00:00Z' },
  { id: 2, name: 'S2', state: 'closed', start: '2026-10-15T09:00:00Z', completed: '2026-10-28T17:00:00Z' },
  { id: 3, name: 'S3', state: 'closed', start: '2026-10-29T09:00:00Z', completed: '2026-11-11T17:00:00Z' },
  { id: 4, name: 'S4', state: 'active', start: '2026-11-12T09:00:00Z', completed: null },
  { id: 5, name: 'S5', state: 'future', start: null, completed: null },
];

describe('pickNextSprint', () => {
  it('takes an active sprint other than this one', () => {
    expect(pickNextSprint(sprints, 3)).toEqual({ id: 4, name: 'S4' });
  });

  it('takes the first future sprint in board order when nothing else is active', () => {
    const board = [...sprints.filter((s) => s.id !== 4), { id: 7, name: 'S7', state: 'future', start: null, completed: null }];
    expect(pickNextSprint(board, 3)).toEqual({ id: 5, name: 'S5' });
  });

  it('is never the sprint itself or a closed sprint', () => {
    expect(pickNextSprint(sprints.slice(0, 3), 3)).toBeNull();
    expect(pickNextSprint([{ id: 4, name: 'S4', state: 'active' }], 4)).toBeNull();
  });

  it('is null when there is no other sprint', () => {
    expect(pickNextSprint([], 3)).toBeNull();
  });
});

describe('pickPastSprints', () => {
  it('returns closed sprints completed before, newest first, limited', () => {
    expect(pickPastSprints(sprints, 3, '2026-11-11T17:00:00Z').map((s) => s.id)).toEqual([2, 1]);
    expect(pickPastSprints(sprints, 3, '2026-11-11T17:00:00Z', 1).map((s) => s.id)).toEqual([2]);
  });
});

describe('currentSprintName', () => {
  it('prefers the active sprint', () => {
    expect(currentSprintName([{ name: 'S1', state: 'closed' }, { name: 'S2', state: 'active' }, { name: 'S3', state: 'future' }])).toBe('S2');
  });
  it('then the first future sprint', () => {
    expect(currentSprintName([{ name: 'S1', state: 'closed' }, { name: 'S3', state: 'future' }, { name: 'S4', state: 'future' }])).toBe('S3');
  });
  it('then the last closed sprint', () => {
    expect(currentSprintName([{ name: 'S1', state: 'closed' }, { name: 'S2', state: 'closed' }])).toBe('S2');
  });
  it('is null (backlog) with no sprint', () => {
    expect(currentSprintName(null)).toBeNull();
    expect(currentSprintName([])).toBeNull();
  });
});
