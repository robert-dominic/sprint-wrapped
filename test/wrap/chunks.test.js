import { describe, it, expect } from 'vitest';
import { splitText } from '../../src/wrap/chunks.js';

describe('splitText', () => {
  it('splits into pieces of at most the size and joins back', () => {
    const text = 'abcdefghij';
    expect(splitText(text, 4)).toEqual(['abcd', 'efgh', 'ij']);
    expect(splitText(text, 4).join('')).toBe(text);
  });

  it('returns one empty piece for empty text', () => {
    expect(splitText('')).toEqual(['']);
  });
});
