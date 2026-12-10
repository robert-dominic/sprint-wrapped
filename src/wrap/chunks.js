/**
 * Splits text into pieces of at most `size` characters. KVS values are limited to 240 KiB, so big
 * JSON is stored in parts; 60 000 characters stays under the limit even at 4 bytes per character.
 * @param {string} text
 * @param {number} [size]
 * @returns {string[]} at least one piece
 */
export function splitText(text, size = 60000) {
  const parts = [];
  for (let i = 0; i < text.length; i += size) parts.push(text.slice(i, i + size));
  return parts.length ? parts : [''];
}
