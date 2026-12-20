import { describe, it, expect } from 'vitest';
import { formatRange, inColumn } from '../../../src/engine/util/labels.js';

describe('formatRange', () => {
  it('shows days in the same month', () => {
    expect(formatRange('2026-11-02T09:00:00.000Z', '2026-11-13T17:00:00.000Z')).toBe('Nov 2 to Nov 13');
  });

  it('shows different months in the same year without the year', () => {
    expect(formatRange('2026-11-23T09:00:00.000+01:00', '2026-12-06T17:00:00.000+01:00')).toBe('Nov 23 to Dec 6');
  });

  it('adds both years when the range crosses a year', () => {
    expect(formatRange('2025-12-28T09:00:00.000Z', '2026-01-10T17:00:00.000Z')).toBe('Dec 28, 2025 to Jan 10, 2026');
  });

  it('keeps the calendar date Jira wrote, whatever its offset', () => {
    expect(formatRange('2026-11-23T23:30:00.000+10:00', '2026-12-06T00:30:00.000-05:00')).toBe('Nov 23 to Dec 6');
  });

  it('accepts Date objects (UTC)', () => {
    expect(formatRange(new Date(Date.UTC(2026, 0, 5)), new Date(Date.UTC(2026, 0, 19)))).toBe('Jan 5 to Jan 19');
  });

  it('shows a one-day sprint’s date once', () => {
    expect(formatRange('2026-12-07T09:00:00.000Z', '2026-12-07T17:00:00.000Z')).toBe('Dec 7');
    expect(formatRange('2025-12-07T09:00:00.000Z', '2026-12-07T17:00:00.000Z')).toBe('Dec 7, 2025 to Dec 7, 2026');
  });

  it('shows only the start when there is no end', () => {
    expect(formatRange('2026-11-23T09:00:00.000Z', null)).toBe('Nov 23');
  });
});

describe('inColumn', () => {
  it('lower-cases the column after "in" without repeating "in"', () => {
    expect(inColumn('In Review')).toBe('in review');
    expect(inColumn('In Progress')).toBe('in progress');
    expect(inColumn('in review')).toBe('in review');
  });

  it('keeps all-caps words', () => {
    expect(inColumn('QA')).toBe('in QA');
    expect(inColumn('Ready for QA')).toBe('in ready for QA');
  });

  it('handles other names and spacing', () => {
    expect(inColumn('Code Review')).toBe('in code review');
    expect(inColumn('  Doing ')).toBe('in doing');
    expect(inColumn('Inbox')).toBe('in inbox');
  });
});
