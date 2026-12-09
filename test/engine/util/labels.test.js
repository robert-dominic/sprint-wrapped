import { describe, it, expect } from 'vitest';
import { formatRange, sizeText } from '../../../src/engine/util/labels.js';

describe('formatRange', () => {
  it('shows days in the same month', () => {
    expect(formatRange('2026-11-02T09:00:00.000Z', '2026-11-13T17:00:00.000Z')).toBe('Nov 2 – Nov 13');
  });

  it('shows different months in the same year without the year', () => {
    expect(formatRange('2026-11-23T09:00:00.000+01:00', '2026-12-06T17:00:00.000+01:00')).toBe('Nov 23 – Dec 6');
  });

  it('adds both years when the range crosses a year', () => {
    expect(formatRange('2025-12-28T09:00:00.000Z', '2026-01-10T17:00:00.000Z')).toBe('Dec 28, 2025 – Jan 10, 2026');
  });

  it('keeps the calendar date Jira wrote, whatever its offset', () => {
    expect(formatRange('2026-11-23T23:30:00.000+10:00', '2026-12-06T00:30:00.000-05:00')).toBe('Nov 23 – Dec 6');
  });

  it('accepts Date objects (UTC)', () => {
    expect(formatRange(new Date(Date.UTC(2026, 0, 5)), new Date(Date.UTC(2026, 0, 19)))).toBe('Jan 5 – Jan 19');
  });

  it('shows only the start when there is no end', () => {
    expect(formatRange('2026-11-23T09:00:00.000Z', null)).toBe('Nov 23');
  });
});

describe('sizeText', () => {
  it('uses singular and plural unit words', () => {
    expect(sizeText(41, 'points')).toBe('41 points');
    expect(sizeText(1, 'points')).toBe('1 point');
    expect(sizeText(1, 'items')).toBe('1 item');
    expect(sizeText(11.5, 'points')).toBe('11.5 points');
  });
});
