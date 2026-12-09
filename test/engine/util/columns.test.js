import { describe, it, expect } from 'vitest';
import { columnOf, isReviewColumn, columnGroup } from '../../../src/engine/util/columns.js';
import { COLUMNS, STATUSES } from '../../fixtures/builders.js';

describe('columnOf', () => {
  it('finds the column that lists the status (ids compared as strings)', () => {
    expect(columnOf(3, COLUMNS, STATUSES).name).toBe('In Review');
  });

  it('falls back to the first column of the status category', () => {
    const statuses = { ...STATUSES, 9: { name: 'Blocked', category: 'inprogress' } };
    expect(columnOf('9', COLUMNS, statuses).name).toBe('In Progress');
  });

  it('makes a category column when the board has none of that category', () => {
    const statuses = { 9: { name: 'Shipped', category: 'done' } };
    expect(columnOf('9', COLUMNS.slice(0, 2), statuses)).toEqual({ name: 'Done', statusIds: [], category: 'done' });
  });

  it('treats an unknown status as To Do', () => {
    expect(columnOf('99', COLUMNS, STATUSES).name).toBe('To Do');
  });
});

describe('column groups', () => {
  it('groups todo, review-like and other in-progress columns', () => {
    expect(columnGroup(COLUMNS[0])).toBe('waiting');
    expect(columnGroup(COLUMNS[1])).toBe('working');
    expect(columnGroup(COLUMNS[2])).toBe('review');
    expect(columnGroup(COLUMNS[3])).toBeNull();
  });

  it('recognises QA, test, verify and approval columns', () => {
    for (const name of ['QA', 'Testing', 'Verify', 'Awaiting approval']) {
      expect(isReviewColumn({ name, statusIds: [], category: 'inprogress' })).toBe(true);
    }
    expect(isReviewColumn({ name: 'Review', statusIds: [], category: 'todo' })).toBe(false);
  });
});
