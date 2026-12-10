import { describe, it, expect } from 'vitest';
import { pickNextSprint, pickPastSprints } from '../../src/jira/sprintRules.js';

const sprints = [
  { id: 1, name: 'S1', state: 'closed', start: '2026-10-01T09:00:00Z', completed: '2026-10-14T17:00:00Z' },
  { id: 2, name: 'S2', state: 'closed', start: '2026-10-15T09:00:00Z', completed: '2026-10-28T17:00:00Z' },
  { id: 3, name: 'S3', state: 'closed', start: '2026-10-29T09:00:00Z', completed: '2026-11-11T17:00:00Z' },
  { id: 4, name: 'S4', state: 'active', start: '2026-11-12T09:00:00Z', completed: null },
  { id: 5, name: 'S5', state: 'future', start: null, completed: null },
];

describe('pickNextSprint', () => {
  it('takes the first sprint started after the completion', () => {
    expect(pickNextSprint(sprints, 3, '2026-11-11T17:00:00Z')).toEqual({ id: 4, name: 'S4' });
  });

  it('falls back to a future sprint, else null', () => {
    expect(pickNextSprint(sprints.filter((s) => s.id !== 4), 3, '2026-11-11T17:00:00Z')).toEqual({ id: 5, name: 'S5' });
    expect(pickNextSprint(sprints.slice(0, 3), 3, '2026-11-11T17:00:00Z')).toBeNull();
  });
});

describe('pickPastSprints', () => {
  it('returns closed sprints completed before, newest first, limited', () => {
    expect(pickPastSprints(sprints, 3, '2026-11-11T17:00:00Z').map((s) => s.id)).toEqual([2, 1]);
    expect(pickPastSprints(sprints, 3, '2026-11-11T17:00:00Z', 1).map((s) => s.id)).toEqual([2]);
  });
});
