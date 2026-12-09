import { describe, it, expect } from 'vitest';
import { median, percentages, sum, round1 } from '../../../src/engine/util/stats.js';

describe('median', () => {
  it('returns null for an empty list', () => {
    expect(median([])).toBeNull();
  });

  it('returns the single value', () => {
    expect(median([7])).toBe(7);
  });

  it('returns the middle value of an odd list, unsorted input', () => {
    expect(median([9, 1, 5])).toBe(5);
  });

  it('returns the mean of the two middle values of an even list', () => {
    expect(median([4, 1, 3, 2])).toBe(2.5);
  });

  it('does not change the input', () => {
    const input = [3, 1, 2];
    median(input);
    expect(input).toEqual([3, 1, 2]);
  });
});

describe('percentages', () => {
  it('adds up to exactly 100', () => {
    expect(percentages([1, 1, 1])).toEqual([34, 33, 33]);
    expect(sum(percentages([15.4, 29.6, 55]))).toBe(100);
  });

  it('is all zeros for a zero total', () => {
    expect(percentages([0, 0])).toEqual([0, 0]);
  });

  it('round1 keeps one decimal', () => {
    expect(round1(11.5)).toBe(11.5);
    expect(round1(2.345)).toBe(2.3);
  });
});
