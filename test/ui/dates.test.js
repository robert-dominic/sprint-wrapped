import { describe, it, expect } from 'vitest';
import { addDays, addMonths, isoDay, longLabel, monthGrid, monthLabel, today } from '../../static/app/src/dates.js';

describe('calendar days', () => {
  it('rolls over months and years', () => {
    expect(isoDay(2026, 11, 32)).toBe('2027-01-01');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });

  it('keeps a month step inside shorter months', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2026-01-10', -1)).toBe('2025-12-10');
  });

  it('takes today from the viewer’s own calendar', () => {
    expect(today(new Date(2026, 11, 19, 23, 30))).toBe('2026-12-19');
  });

  it('labels months and days', () => {
    expect(monthLabel(2026, 11)).toBe('December 2026');
    expect(longLabel('2026-12-13')).toBe('Sunday, December 13, 2026');
  });
});

describe('monthGrid', () => {
  it('lays out weeks Monday first, blanks outside the month', () => {
    const weeks = monthGrid(2026, 11); // Dec 1, 2026 is a Tuesday
    expect(weeks[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks[weeks.length - 1]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
  });
});
