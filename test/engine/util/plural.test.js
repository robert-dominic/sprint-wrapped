import { describe, it, expect } from 'vitest';
import { plural, pluralWord } from '../../../src/engine/util/plural.js';

describe('plural', () => {
  it('uses the singular only for exactly 1', () => {
    expect(plural(1, 'item')).toBe('1 item');
    expect(plural(0, 'item')).toBe('0 items');
    expect(plural(2, 'day')).toBe('2 days');
    expect(plural(1.5, 'day')).toBe('1.5 days');
  });

  it('knows irregular words', () => {
    expect(plural(1, 'person')).toBe('1 person');
    expect(plural(5, 'person')).toBe('5 people');
    expect(pluralWord(2, 'person')).toBe('people');
  });
});
