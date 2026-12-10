import { describe, it, expect } from 'vitest';
import { buildStory } from '../../src/engine/index.js';
import * as fx from '../fixtures/edgeCases.js';

const slide = (story, id) => story.slides.find((s) => s.id === id) ?? null;
const ids = (story) => story.slides.map((s) => s.id);

describe('edge cases', () => {
  it('no story points: items only, no points detail', () => {
    const story = buildStory(fx.noPoints);
    expect(story.sprint.points).toEqual({ reliable: false, coverage: 0, missing: 3 });
    expect(slide(story, 'delivery')).toMatchObject({ finishedItems: 2, totalItems: 3, pct: 67, points: null });
    expect(slide(story, 'unfinished').points).toBeNull();
  });

  it('no sprint goal: empty goal lists', () => {
    const story = buildStory(fx.noGoal);
    expect(slide(story, 'overview').goals).toEqual([]);
    expect(slide(story, 'delivery').goals).toEqual([]);
  });

  it('several goals: one per line', () => {
    expect(slide(buildStory(fx.severalGoals), 'overview').goals).toEqual([
      'Users can sign up',
      'Users can pay',
      'Admins can refund',
    ]);
  });

  it('no Bug type: the quality slide is skipped', () => {
    expect(ids(buildStory(fx.noBugType))).not.toContain('quality');
  });

  it('zero bugs: the quality slide says so', () => {
    expect(slide(buildStory(fx.zeroBugs), 'quality')).toEqual({ id: 'quality', zero: true });
  });

  it('a sprint that lasted minutes: minute labels everywhere', () => {
    const story = buildStory(fx.minutesSprint);
    expect(story.sprint.length).toEqual({ value: 45, unit: 'minutes' });
    expect(slide(story, 'scope').added[0].day).toBe('Minute 31');
    const stuck = slide(story, 'bottlenecks').all[0];
    expect(stuck).toMatchObject({ key: 'M-4', column: 'In Review', label: '39 minutes' });
  });

  it('fewer than 3 similar past sprints: no velocity slide', () => {
    expect(ids(buildStory(fx.fewPastSprints))).not.toContain('velocity');
  });

  it('nothing added or removed: no scope slide', () => {
    expect(ids(buildStory(fx.noScopeChange))).not.toContain('scope');
  });

  it('everything finished: no unfinished slide, a celebrated delivery', () => {
    const story = buildStory(fx.allFinished);
    expect(ids(story)).not.toContain('unfinished');
    expect(slide(story, 'delivery')).toMatchObject({ pct: 100, celebrate: true });
    expect(slide(story, 'summary').win.kind).toBe('delivery');
  });

  it('a single person: one card holding every earned award', () => {
    const team = slide(buildStory(fx.singlePerson), 'team');
    expect(team.people.map((p) => p.id)).toEqual(['solo']);
    expect(team.awards.map((a) => [a.id, a.personId])).toEqual([
      ['finisher', 'solo'],
      ['bugSquasher', 'solo'],
      ['organizer', 'solo'],
    ]);
  });

  it('an app account in the history: never listed as a person', () => {
    const story = buildStory(fx.botInHistory);
    expect(story.sprint.people.map((p) => p.id)).toEqual(['u1', 'u2']);
    expect(slide(story, 'team').people.map((p) => p.id)).toEqual(['u1', 'u2']);
  });
});
