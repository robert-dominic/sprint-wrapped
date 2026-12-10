/** Irregular plurals; everything else adds "s". */
const IRREGULAR = { person: 'people' };

/**
 * The word for a count: pluralWord(1, 'item') → "item", pluralWord(2, 'person') → "people".
 * @param {number} n
 * @param {string} word singular
 * @returns {string}
 */
export function pluralWord(n, word) {
  return n === 1 ? word : (IRREGULAR[word] ?? `${word}s`);
}

/**
 * A count with its word: plural(1, 'item') → "1 item", plural(3, 'person') → "3 people".
 * @param {number} n
 * @param {string} word singular
 * @returns {string}
 */
export function plural(n, word) {
  return `${n} ${pluralWord(n, word)}`;
}
