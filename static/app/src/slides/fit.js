/**
 * Pure: the font size for a title that should fit on 1 line, and on 2 at most.
 * Tries 1 line from `max` down to `min`; if it never fits, tries `lines` lines from `max` down;
 * if nothing fits, `min` wrapped. `wrapMax` caps the size once it wraps (a 2-line title at the
 * 1-line size would be too tall). Tested in test/ui/fit.test.js.
 * @param {{ max: number, min: number, step?: number, lines?: number, wrapMax?: number }} options
 * @param {(size: number, wrap: boolean) => boolean} fits measures the title at a size
 * @returns {{ size: number, wrap: boolean }}
 */
export function fitFontSize({ max, min, step = 4, lines = 2, wrapMax = max }, fits) {
  const sizes = [];
  for (let s = max; s > min; s -= step) sizes.push(s);
  sizes.push(min);
  for (const size of sizes) if (fits(size, false)) return { size, wrap: false };
  if (lines > 1) for (const size of sizes.filter((s) => s <= wrapMax)) if (fits(size, true)) return { size, wrap: true };
  return { size: min, wrap: lines > 1 };
}

/**
 * Pure: the first size (largest first) at which the content fits, else the last one. For text that
 * steps down the type scale (e.g. [40, 32, 25]) or a range of label sizes. Tested in test/ui/fit.test.js.
 * @param {number[]} sizes largest first
 * @param {(size: number) => boolean} fits measures the content at a size
 * @returns {number}
 */
export function firstFitting(sizes, fits) {
  for (const size of sizes) if (fits(size)) return size;
  return sizes[sizes.length - 1];
}

/**
 * Pure: whole pixel sizes from `max` down to `min`.
 * @param {number} max
 * @param {number} min
 * @returns {number[]}
 */
export const sizeRange = (max, min) => Array.from({ length: Math.max(0, max - min) + 1 }, (_, i) => max - i);

/**
 * Pure: row counts to try for a short list in a fixed-height card, most first: up to `max` rows,
 * down to 0 (then only "+ N more" shows). `rowsToTry(5)` → [2, 1, 0]; `rowsToTry(1)` → [1, 0].
 * @param {number} total items in the list
 * @param {number} [max]
 * @returns {number[]}
 */
export function rowsToTry(total, max = 2) {
  return Array.from({ length: Math.min(total, max) + 1 }, (_, i) => Math.min(total, max) - i);
}
