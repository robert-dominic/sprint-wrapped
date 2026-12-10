/** Display helper (the frontend can't import the engine): plural(1, 'person') → "1 person". */
const IRREGULAR = { person: 'people' };

/**
 * @param {number} n
 * @param {string} word singular
 * @returns {string}
 */
export function plural(n, word) {
  return `${n} ${n === 1 ? word : (IRREGULAR[word] ?? `${word}s`)}`;
}
