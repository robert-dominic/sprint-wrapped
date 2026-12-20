import { describe, it, expect } from 'vitest';
import { suggestActionItem } from '../../../src/engine/actions/suggest.js';
import { buildStory } from '../../../src/engine/index.js';
import { sampleSprint } from '../../../src/sample/sampleSprint.js';

const story = buildStory(sampleSprint);
const bottlenecks = story.slides.find((s) => s.id === 'bottlenecks');

describe('suggestActionItem', () => {
  it('names the item, the column, the time vs the usual, and the sprint', () => {
    const top = bottlenecks.all[0];
    const { title, description } = suggestActionItem(top, story);
    expect(title).toBe('Unblock reviews: SCRUM-7 waited 6 days in review');
    expect(description).toContain('SCRUM-7 "Login page" spent 6 days in review during Sprint 4 (Nov 23 to Dec 6).');
    expect(description).toMatch(/The usual time there was [\d.]+ days?, so it took [\d.]+× as long\./);
    expect(description.endsWith('Created from Sprint Wrapped.')).toBe(true);
  });

  it('words waiting and working bottlenecks differently', () => {
    const base = { key: 'A-1', summary: 'S', column: 'To Do', label: '3 days', usualLabel: '1 day', timeMs: 3, usualMs: 1 };
    expect(suggestActionItem({ ...base, group: 'waiting' }, story).title).toBe('Start work sooner: A-1 waited 3 days before it started');
    expect(suggestActionItem({ ...base, column: 'Doing', group: 'working' }, story).title).toBe('Unstick work: A-1 spent 3 days in doing');
    const waiting = suggestActionItem({ ...base, group: 'waiting' }, story).description;
    expect(waiting).toContain('A-1 "S" waited 3 days before it started during Sprint 4');
    expect(waiting).toContain('Most items started within about 1 day, so it took 3× as long.');
    expect(waiting).not.toContain('in to do');
  });

  it('keeps titles within 255 characters', () => {
    const long = { key: 'A-1', summary: 'S', column: 'X'.repeat(300), label: '3 days', usualLabel: '1 day', timeMs: 3, usualMs: 1, group: 'working' };
    expect(suggestActionItem(long, story).title.length).toBe(255);
  });
});
