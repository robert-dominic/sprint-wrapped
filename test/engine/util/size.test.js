import { describe, it, expect } from 'vitest';
import { pointsInfo } from '../../../src/engine/util/size.js';

describe('pointsInfo', () => {
  it('is reliable when exactly 80% of items have points', () => {
    expect(pointsInfo([3, 3, 3, 3, 3, 3, 3, 3, null, null])).toEqual({ reliable: true, coverage: 0.8, missing: 2 });
  });

  it('is not reliable just below 80%', () => {
    expect(pointsInfo([3, 3, 3, 3, 3, 3, 3, null, null]).reliable).toBe(false);
  });

  it('is not reliable with no items, no points, or only zeros', () => {
    expect(pointsInfo([])).toEqual({ reliable: false, coverage: 0, missing: 0 });
    expect(pointsInfo([null, null]).reliable).toBe(false);
    expect(pointsInfo([0, 0]).reliable).toBe(false);
  });
});
