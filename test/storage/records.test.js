import { describe, it, expect } from 'vitest';
import { recordCreated, recordReassigned, applyGoal, EMPTY_ACTIONS, keysWithoutSprint, withSprintNames } from '../../src/storage/records.js';

describe('recordCreated', () => {
  it('appends without changing the input', () => {
    const entry = { fromKey: 'A-1', key: 'A-9', title: 'T', assigneeId: null, at: '2026-12-10T10:00:00.000Z' };
    const next = recordCreated(EMPTY_ACTIONS, entry);
    expect(next.created).toEqual([entry]);
    expect(EMPTY_ACTIONS.created).toEqual([]);
  });
});

describe('recordReassigned', () => {
  it('keeps one entry per item with the original from', () => {
    let actions = recordReassigned(EMPTY_ACTIONS, { key: 'A-1', from: 'u1', to: 'u2', at: 't1' });
    actions = recordReassigned(actions, { key: 'A-2', from: null, to: 'u3', at: 't2' });
    actions = recordReassigned(actions, { key: 'A-1', from: 'u2', to: 'u4', at: 't3' });
    expect(actions.reassigned).toEqual([
      { key: 'A-2', from: null, to: 'u3', at: 't2' },
      { key: 'A-1', from: 'u1', to: 'u4', at: 't3' },
    ]);
  });
});

describe('applyGoal', () => {
  it('sets and clears answers', () => {
    const set = applyGoal({}, 0, 'hit');
    expect(applyGoal(set, 1, 'missed')).toEqual({ 0: 'hit', 1: 'missed' });
    expect(applyGoal(set, 0, null)).toEqual({});
  });
});

describe('keysWithoutSprint / withSprintNames', () => {
  const actions = {
    created: [
      { fromKey: 'A-1', key: 'A-6', title: 'Old', assigneeId: null, at: 't' },
      { fromKey: 'A-2', key: 'A-7', title: 'Backlog', assigneeId: null, sprintName: null, at: 't' },
      { fromKey: 'A-3', key: 'A-8', title: 'Moved', assigneeId: null, sprintName: 'S2', at: 't' },
    ],
    reassigned: [],
  };
  it('lists only entries saved without a sprint (null means backlog, so it is known)', () => {
    expect(keysWithoutSprint(actions)).toEqual(['A-6']);
  });
  it('fills in found sprints and leaves the rest alone', () => {
    const filled = withSprintNames(actions, new Map([['A-6', 'SCRUM Sprint 2'], ['A-7', 'Other']]));
    expect(filled.created.map((c) => c.sprintName)).toEqual(['SCRUM Sprint 2', null, 'S2']);
    expect(keysWithoutSprint(filled)).toEqual([]);
  });
  it('keeps an entry unknown when Jira did not return it', () => {
    expect(keysWithoutSprint(withSprintNames(actions, new Map()))).toEqual(['A-6']);
  });
});
