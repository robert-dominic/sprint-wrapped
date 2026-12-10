import { describe, it, expect } from 'vitest';
import { sampleStoryWithState, sampleSuggest, sampleCreate, sampleAssignees, sampleReassign, sampleGoal } from '../../src/actions/sample.js';
import { ActionError } from '../../src/jira/errors.js';

describe('sample actions (simulated, no Jira)', () => {
  it('returns the story in the getStory shape', () => {
    const result = sampleStoryWithState();
    expect(result).toMatchObject({ goals: {}, actions: { created: [], reassigned: [] }, sample: true });
    expect(result.story.sprint.name).toBe('Sprint 4');
  });

  it('suggests and creates with fake keys', () => {
    expect(sampleSuggest('SCRUM-7')).toMatchObject({ sample: true, title: 'Unblock reviews: SCRUM-7 waited 6 days in review', nextSprint: { name: 'Sprint 5' } });
    expect(sampleCreate({ fromKey: 'SCRUM-7', title: 'Fix reviews' })).toMatchObject({ ok: true, sample: true, key: 'SAMPLE-107', url: null });
  });

  it('applies the same checks as the real actions', () => {
    expect(() => sampleCreate({ fromKey: 'SCRUM-7', title: ' ' })).toThrow(ActionError);
    expect(() => sampleCreate({ fromKey: 'SCRUM-1', title: 'T' })).toThrow("That item isn't a bottleneck of this sprint.");
    expect(() => sampleReassign({ issueKey: 'SCRUM-9' })).toThrow('Choose who should take it.');
  });

  it('lists the sample team with their next-sprint load, and reassigns', () => {
    const { people } = sampleAssignees('SCRUM-9');
    expect(people.map((p) => p.name)).toEqual(expect.arrayContaining(['Jane', 'Tom', 'Ada', 'Sam', 'Kofi']));
    expect(people.reduce((n, p) => n + p.openInNext, 0)).toBe(3);
    expect(sampleReassign({ issueKey: 'SCRUM-9', accountId: 'tom', note: 'Yours' })).toMatchObject({ ok: true, sample: true, assigneeId: 'tom' });
  });

  it('answers goals without saving', () => {
    expect(sampleGoal(0, 'hit').goals).toEqual({ 0: 'hit' });
    expect(sampleGoal(0, null).goals).toEqual({});
  });
});
