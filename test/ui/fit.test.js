import { describe, it, expect } from 'vitest';
import { fitFontSize, firstFitting, sizeRange, rowsToTry } from '../../static/app/src/slides/fit.js';

// A fake title: `chars` characters, each 0.6 × size wide, in a box `width` wide.
const titleIn = (chars, width) => (size, wrap) => {
  const textWidth = chars * size * 0.6;
  return wrap ? textWidth <= width * 2 : textWidth <= width;
};

describe('fitFontSize', () => {
  it('keeps the largest size when the title fits on one line', () => {
    expect(fitFontSize({ max: 88, min: 56 }, titleIn(10, 1680))).toEqual({ size: 88, wrap: false });
  });
  it('shrinks to fit one line before wrapping', () => {
    const { size, wrap } = fitFontSize({ max: 88, min: 56 }, titleIn(36, 1680));
    expect(wrap).toBe(false);
    expect(size).toBeLessThan(88);
    expect(36 * size * 0.6).toBeLessThanOrEqual(1680);
  });
  it('wraps to two lines only when one line would go below the minimum', () => {
    expect(fitFontSize({ max: 88, min: 56 }, titleIn(60, 1680))).toEqual({ size: 88, wrap: true });
  });
  it('a one-line title that never fits stays at the minimum, unwrapped', () => {
    expect(fitFontSize({ max: 88, min: 56, lines: 1 }, titleIn(80, 1680))).toEqual({ size: 56, wrap: false });
  });
  it('"SCRUM Sprint 1" in the overview column fits on one line', () => {
    const { wrap } = fitFontSize({ max: 160, min: 96 }, titleIn('SCRUM Sprint 1'.length, 1080));
    expect(wrap).toBe(false);
  });
});

describe('fitFontSize with wrapMax', () => {
  it('caps the size once the title wraps', () => {
    expect(fitFontSize({ max: 160, min: 96, wrapMax: 112 }, titleIn(30, 1080))).toEqual({ size: 112, wrap: true });
  });
});

describe('firstFitting', () => {
  it('takes the largest size that fits, stepping down the scale', () => {
    expect(firstFitting([40, 32, 25], () => true)).toBe(40);
    expect(firstFitting([40, 32, 25], (s) => s <= 32)).toBe(32);
    expect(firstFitting([40, 32, 25], (s) => s <= 25)).toBe(25);
  });

  it('falls back to the smallest when nothing fits', () => {
    expect(firstFitting([40, 32, 25], () => false)).toBe(25);
  });

  it('sizeRange lists whole sizes from max down to min', () => {
    expect(sizeRange(25, 22)).toEqual([25, 24, 23, 22]);
    expect(sizeRange(25, 25)).toEqual([25]);
  });
});

describe('rowsToTry', () => {
  it('tries up to 2 rows, then fewer, down to none', () => {
    expect(rowsToTry(5)).toEqual([2, 1, 0]);
    expect(rowsToTry(2)).toEqual([2, 1, 0]);
    expect(rowsToTry(1)).toEqual([1, 0]);
    expect(rowsToTry(0)).toEqual([0]);
  });

  it('with the card measure, shows fewer rows and a bigger "+ N more" instead of reaching the edge', () => {
    // Card room 124 (172 minus the 24 padding top and bottom): title 38, each row 38 + 4 gap, "+ N more" 30 + 4 gap.
    const fits = (total) => (n) => 38 + n * 42 + (total > n ? 34 : 0) <= 124;
    const shown = firstFitting(rowsToTry(4), fits(4));
    expect(shown).toBe(1);
    expect(4 - shown).toBe(3);
    expect(firstFitting(rowsToTry(2), fits(2))).toBe(2);
  });
});
