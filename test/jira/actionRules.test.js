import { describe, it, expect } from 'vitest';
import { pickIssueType, pickLinkType } from '../../src/jira/actionRules.js';

describe('pickIssueType', () => {
  it('prefers Task', () => {
    expect(pickIssueType([{ id: '1', name: 'Story' }, { id: '2', name: 'Task' }])).toEqual({ id: '2', name: 'Task' });
  });

  it('falls back to the first standard type, skipping sub-tasks and Epics', () => {
    expect(pickIssueType([{ id: '1', name: 'Epic' }, { id: '2', name: 'Subtask', subtask: true }, { id: '3', name: 'Story' }])).toEqual({ id: '3', name: 'Story' });
    expect(pickIssueType([{ id: '2', name: 'Subtask', subtask: true }])).toBeNull();
  });
});

describe('pickLinkType', () => {
  it('prefers Relates, else the first type', () => {
    expect(pickLinkType([{ id: '1', name: 'Blocks' }, { id: '2', name: 'Relates' }])).toBe('Relates');
    expect(pickLinkType([{ id: '1', name: 'Blocks' }])).toBe('Blocks');
    expect(pickLinkType([])).toBeNull();
  });
});
