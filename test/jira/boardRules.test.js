import { describe, it, expect } from 'vitest';
import { isNoSprintSupport, preferBoard, pickSprintBoard } from '../../src/jira/boardRules.js';

describe('isNoSprintSupport', () => {
  it("is true for Jira's 400 'board does not support sprints' answer", () => {
    const message = '{"errorMessages":["The board does not support sprints"],"errors":{}}';
    expect(isNoSprintSupport({ status: 400, message })).toBe(true);
  });

  it('is false for a 400 about something else', () => {
    expect(isNoSprintSupport({ status: 400, message: '{"errorMessages":["Invalid maxResults"]}' })).toBe(false);
  });

  it('is false for permission, missing-board and server errors', () => {
    expect(isNoSprintSupport({ status: 401, message: 'sprint' })).toBe(false);
    expect(isNoSprintSupport({ status: 403, message: 'sprint' })).toBe(false);
    expect(isNoSprintSupport({ status: 404, message: 'Board does not exist' })).toBe(false);
    expect(isNoSprintSupport({ status: 500, message: '' })).toBe(false);
  });
});

describe('preferBoard', () => {
  const boards = [
    { id: 1, name: 'A', type: 'scrum' },
    { id: 2, name: 'B', type: 'simple' },
    { id: 3, name: 'C', type: 'kanban' },
  ];

  it('moves the context board first, accepting a string id', () => {
    expect(preferBoard(boards, '2').map((b) => b.id)).toEqual([2, 1, 3]);
  });

  it('keeps the order when there is no context board', () => {
    expect(preferBoard(boards, undefined).map((b) => b.id)).toEqual([1, 2, 3]);
  });

  it('keeps the order when the context board is not in the list', () => {
    expect(preferBoard(boards, 99).map((b) => b.id)).toEqual([1, 2, 3]);
  });
});

describe('pickSprintBoard', () => {
  const a = { id: 1, name: 'A', type: 'kanban' };
  const b = { id: 2, name: 'B', type: 'simple' };
  const c = { id: 3, name: 'C', type: 'scrum' };

  it('picks the first board with sprints, whatever its type', () => {
    expect(
      pickSprintBoard([
        { board: a, supported: false, hasSprints: false },
        { board: b, supported: true, hasSprints: true },
        { board: c, supported: true, hasSprints: true },
      ])
    ).toBe(b);
  });

  it('falls back to the first board that supports sprints when none has any yet', () => {
    expect(
      pickSprintBoard([
        { board: a, supported: false, hasSprints: false },
        { board: c, supported: true, hasSprints: false },
      ])
    ).toBe(c);
  });

  it('returns null when no board supports sprints', () => {
    expect(pickSprintBoard([{ board: a, supported: false, hasSprints: false }])).toBeNull();
    expect(pickSprintBoard([])).toBeNull();
  });
});
