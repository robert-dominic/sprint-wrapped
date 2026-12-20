import { describe, it, expect } from 'vitest';
import { velocity } from '../../../src/engine/slides/velocity.js';
import { createContext } from '../../../src/engine/context.js';
import { makeInput, issue, moves, at } from '../../fixtures/builders.js';

const run = (input) => velocity(input, createContext(input));

/** A past sprint of `days` length ending `ago` days before this one started. */
const past = (name, finished, days = 10, ago = 1) => ({
  id: name,
  name,
  start: at(-24 * (ago + days)),
  completed: at(-24 * ago),
  finished,
  bugFixShare: null,
});

const done = (n, points = null) =>
  Array.from({ length: n }, (_, i) => issue({ key: `A-${i}`, points, statusHistory: moves([[5, '4']]) }));

describe('velocity', () => {
  it('uses similar-length past sprints, oldest first, with the usual and a tip', () => {
    const input = makeInput({
      issues: done(18),
      pastSprints: [past('S3', 12), past('S2', 14, 11), past('S1', 10, 9), past('Short', 30, 3)],
    });
    expect(run(input)).toEqual({
      id: 'velocity',
      series: [
        { name: 'S1', value: 10, current: false },
        { name: 'S2', value: 14, current: false },
        { name: 'S3', value: 12, current: false },
        { name: 'Sprint 1', value: 18, current: true },
      ],
      usual: 12,
      record: true,
      tip: { from: 12, to: 18, text: 'Plan about 12 to 18 items.' },
    });
  });

  it('counts items even when points are reliable, and keeps only the last 5', () => {
    const sprints = ['S6', 'S5', 'S4', 'S3', 'S2', 'S1'].map((n, i) => past(n, 20 + i));
    const slide = run(makeInput({ issues: done(4, 5), pastSprints: sprints }));
    expect(slide.series.map((s) => [s.name, s.value])).toEqual([
      ['S2', 24], ['S3', 23], ['S4', 22], ['S5', 21], ['S6', 20], ['Sprint 1', 4],
    ]);
    expect(slide).toMatchObject({ usual: 22, record: false });
    expect(slide.tip.text).toBe('Plan about 22 items.');
  });

  it('is null with fewer than 3 similar sprints', () => {
    const input = makeInput({ issues: done(3), pastSprints: [past('S2', 5), past('S1', 5), past('Long', 5, 20)] });
    expect(run(input)).toBeNull();
  });

  it('rounds the usual to a whole number', () => {
    const slide = run(makeInput({ issues: done(9), pastSprints: [past('S4', 13), past('S3', 12), past('S2', 11), past('S1', 10)] }));
    expect(slide.usual).toBe(12);
    expect(slide.tip).toEqual({ from: 12, to: 12, text: 'Plan about 12 items.' });
  });

  it('writes the tip with the right plural', () => {
    const slide = run(makeInput({ issues: done(1), pastSprints: [past('S3', 1), past('S2', 1), past('S1', 1)] }));
    expect(slide.tip.text).toBe('Plan about 1 item.');
  });
});
