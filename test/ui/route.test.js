import { describe, it, expect } from 'vitest';
import { parsePath, toPath } from '../../static/app/src/route.js';

describe('route paths', () => {
  it('writes Home, a sprint being wrapped, a story slide and the sample', () => {
    expect(toPath({ name: 'home' })).toBe('/');
    expect(toPath({ name: 'sprint', sprintId: 4 })).toBe('/sprint/4');
    expect(toPath({ name: 'sprint', sprintId: 4, slide: 2 })).toBe('/sprint/4/slide/3');
    expect(toPath({ name: 'sample', slide: 0 })).toBe('/sample/slide/1');
  });

  it('reads them back (slides count from 1 in the path)', () => {
    expect(parsePath('/')).toEqual({ name: 'home' });
    expect(parsePath('')).toEqual({ name: 'home' });
    expect(parsePath('/sprint/4/slide/3')).toEqual({ name: 'sprint', sprintId: 4, slide: 2 });
    expect(parsePath('/sprint/4')).toEqual({ name: 'sprint', sprintId: 4, slide: 0 });
    expect(parsePath('/sample/slide/10')).toEqual({ name: 'sample', slide: 9 });
    expect(parsePath('/sample')).toEqual({ name: 'sample', slide: 0 });
  });

  it('round-trips every story route', () => {
    for (const route of [{ name: 'sprint', sprintId: 12, slide: 7 }, { name: 'sample', slide: 4 }, { name: 'home' }]) {
      expect(parsePath(toPath(route))).toEqual(route);
    }
  });

  it('treats anything unknown or malformed as Home, and a bad slide as the first', () => {
    expect(parsePath('/settings')).toEqual({ name: 'home' });
    expect(parsePath('/sprint/abc/slide/2')).toEqual({ name: 'home' });
    expect(parsePath('/sprint/4/slide/x')).toEqual({ name: 'sprint', sprintId: 4, slide: 0 });
    expect(parsePath('/sprint/4/slide/0')).toEqual({ name: 'sprint', sprintId: 4, slide: 0 });
    expect(parsePath(undefined)).toEqual({ name: 'home' });
  });
});
