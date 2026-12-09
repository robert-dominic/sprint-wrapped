import { describe, it, expect } from 'vitest';
import { chooseUnit, sizeOf } from '../../../src/engine/util/size.js';
import { issue } from '../../fixtures/builders.js';

const withPoints = (n, points = 3) => Array.from({ length: n }, () => issue({ points }));
const without = (n) => Array.from({ length: n }, () => issue({ points: null }));

describe('chooseUnit', () => {
  it('uses points when exactly 80% of items have points', () => {
    expect(chooseUnit([...withPoints(8), ...without(2)])).toBe('points');
  });

  it('uses items just below 80%', () => {
    expect(chooseUnit([...withPoints(7), ...without(2)])).toBe('items');
  });

  it('uses items when there are no items or no points at all', () => {
    expect(chooseUnit([])).toBe('items');
    expect(chooseUnit(without(3))).toBe('items');
  });

  it('uses items when every item has 0 points', () => {
    expect(chooseUnit(withPoints(4, 0))).toBe('items');
  });
});

describe('sizeOf', () => {
  it('counts missing points as 0 in points mode and 1 per item in items mode', () => {
    expect(sizeOf(issue({ points: 5 }), 'points')).toBe(5);
    expect(sizeOf(issue({ points: null }), 'points')).toBe(0);
    expect(sizeOf(issue({ points: 5 }), 'items')).toBe(1);
  });
});
