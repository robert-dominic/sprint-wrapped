import { describe, it, expect } from 'vitest';
import { median } from '../../../src/engine/util/stats.js';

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
