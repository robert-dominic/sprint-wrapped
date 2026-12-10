import { describe, it, expect } from 'vitest';
import { findBottleneck, findUnfinished, checkGoal, carriedOverByPerson } from '../../src/actions/storyItems.js';
import { buildStory } from '../../src/engine/index.js';
import { sampleSprint } from '../../src/sample/sampleSprint.js';

const story = buildStory(sampleSprint);

describe('story item checks', () => {
  it('finds only the story’s own bottlenecks and unfinished items', () => {
    expect(findBottleneck(story, 'SCRUM-7')?.key).toBe('SCRUM-7');
    expect(findBottleneck(story, 'SCRUM-999')).toBeNull();
    expect(findBottleneck(story, { key: 'SCRUM-7' })).toBeNull();
    expect(findUnfinished(story, 'SCRUM-9')?.key).toBe('SCRUM-9');
    expect(findUnfinished(story, 'SCRUM-7')).toBeNull();
  });

  it('checks goal answers against the sprint’s goals', () => {
    expect(checkGoal(story, 0, 'hit')).toEqual({ ok: true, index: 0, value: 'hit' });
    expect(checkGoal(story, '0', null)).toEqual({ ok: true, index: 0, value: null });
    expect(checkGoal(story, 99, 'hit').ok).toBe(false);
    expect(checkGoal(story, 0, 'maybe').ok).toBe(false);
  });

  it('counts carried-over items per person', () => {
    const counts = carriedOverByPerson(story);
    expect(Object.values(counts).reduce((a, b) => a + b, 0)).toBe(3);
  });

  it('has no items on a story without those slides', () => {
    const bare = { sprint: story.sprint, slides: [] };
    expect(findBottleneck(bare, 'SCRUM-7')).toBeNull();
    expect(checkGoal(bare, 0, 'hit').ok).toBe(false);
  });
});
