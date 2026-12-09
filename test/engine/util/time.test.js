import { describe, it, expect } from 'vitest';
import { durationMs, sprintTimeLabel, lengthLabel, durationLabel, DAY_MS, HOUR_MS, MINUTE_MS } from '../../../src/engine/util/time.js';

describe('durationMs', () => {
  it('measures between ISO strings', () => {
    expect(durationMs('2026-11-23T09:00:00Z', '2026-11-23T10:30:00Z')).toBe(90 * MINUTE_MS);
  });

  it('accepts Dates and numbers', () => {
    expect(durationMs(new Date(0), 5000)).toBe(5000);
  });

  it('is negative when b is before a', () => {
    expect(durationMs(2000, 1000)).toBe(-1000);
  });
});

describe('sprintTimeLabel', () => {
  it('uses days when the sprint is exactly 2 days', () => {
    expect(sprintTimeLabel(0, 2 * DAY_MS)).toBe('Day 1');
    expect(sprintTimeLabel(DAY_MS - 1, 2 * DAY_MS)).toBe('Day 1');
    expect(sprintTimeLabel(DAY_MS, 2 * DAY_MS)).toBe('Day 2');
  });

  it('uses days for a 14-day sprint', () => {
    expect(sprintTimeLabel(13 * DAY_MS + HOUR_MS, 14 * DAY_MS)).toBe('Day 14');
  });

  it('uses hours just under 2 days', () => {
    expect(sprintTimeLabel(5 * HOUR_MS, 2 * DAY_MS - 1)).toBe('Hour 6');
  });

  it('uses hours when the sprint is exactly 2 hours', () => {
    expect(sprintTimeLabel(0, 2 * HOUR_MS)).toBe('Hour 1');
    expect(sprintTimeLabel(HOUR_MS, 2 * HOUR_MS)).toBe('Hour 2');
  });

  it('uses minutes just under 2 hours', () => {
    expect(sprintTimeLabel(30 * MINUTE_MS, 2 * HOUR_MS - 1)).toBe('Minute 31');
  });

  it('counts negative times as the first unit', () => {
    expect(sprintTimeLabel(-5000, 14 * DAY_MS)).toBe('Day 1');
  });
});

describe('lengthLabel and durationLabel', () => {
  it('rounds sprint length up in the right unit', () => {
    expect(lengthLabel(13 * DAY_MS + 8 * HOUR_MS)).toEqual({ value: 14, unit: 'days' });
    expect(lengthLabel(2 * DAY_MS)).toEqual({ value: 2, unit: 'days' });
    expect(lengthLabel(5 * HOUR_MS + 1)).toEqual({ value: 6, unit: 'hours' });
    expect(lengthLabel(30 * MINUTE_MS)).toEqual({ value: 30, unit: 'minutes' });
  });

  it('labels durations in the sprint unit with one decimal', () => {
    expect(durationLabel(6 * DAY_MS, 14 * DAY_MS)).toBe('6 days');
    expect(durationLabel(36 * HOUR_MS, 14 * DAY_MS)).toBe('1.5 days');
    expect(durationLabel(DAY_MS, 14 * DAY_MS)).toBe('1 day');
    expect(durationLabel(3 * HOUR_MS, 10 * HOUR_MS)).toBe('3 hours');
    expect(durationLabel(40 * MINUTE_MS, 90 * MINUTE_MS)).toBe('40 minutes');
  });
});
