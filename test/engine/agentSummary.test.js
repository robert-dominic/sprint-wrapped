import { describe, it, expect } from 'vitest';
import { agentSummary, LIST_LIMIT, SKIPPED_REASONS } from '../../src/engine/agentSummary.js';
import { buildStory } from '../../src/engine/index.js';
import { sampleSprint } from '../../src/sample/sampleSprint.js';
import * as edge from '../fixtures/edgeCases.js';

const sample = buildStory(sampleSprint);

describe('agentSummary', () => {
  it('summarises the sample story with its real numbers, keys and names', () => {
    const s = agentSummary(sample, { sample: true });
    expect(s.sample).toBe(true);
    expect(s.sprint).toMatchObject({ name: 'Sprint 4', dates: 'Nov 23 to Dec 6', length: '14 days', items: 22, people: ['Ada', 'Jane', 'Kofi', 'Sam', 'Tom'] });
    expect(s.delivery).toMatchObject({ finishedPct: 82, finishedItems: 18, totalItems: 22, verdict: 'Solid delivery', points: { finished: 41, total: 52 } });
    expect(s.scope).toMatchObject({ plannedAtStart: 20, addedMidSprint: 4, removedMidSprint: 2, inSprintAtEnd: 22, netChangePct: 10 });
    expect(s.scope.added.shown[0]).toEqual({ key: 'SCRUM-19', title: 'Copy tweak on paywall', by: 'Jane', when: 'day 5', finished: true });
    expect(s.timeSpent.largest).toEqual({ group: 'Waiting for review', pctOfItemTime: 55, sameShareAs: [] });
    expect(s.bottlenecks.count).toBe(3);
    expect(s.bottlenecks.shownOnSlide).toEqual(['SCRUM-7', 'SCRUM-9']);
    expect(s.bottlenecks.items.shown[0]).toMatchObject({ key: 'SCRUM-7', assignee: 'Jane', time: '6 days in review', usualTime: '1.7 days', actionItem: null });
    expect(s.team.awards.map((a) => [a.award, a.person])).toEqual([
      ['Finisher', 'Jane'], ['Unblocker', 'Tom'], ['Bug squasher', 'Ada'], ['Organizer', 'Kofi'], ['Helper', 'Sam'],
    ]);
    expect(s.team.people.shown.find((p) => p.name === 'Tom')).toMatchObject({ reviews: 17, awards: ['Unblocker'] });
    expect(s.unfinished).toMatchObject({ count: 4, toNextSprint: 3, toBacklog: 1, nextSprint: 'Sprint 5', points: 11 });
    expect(s.velocity).toMatchObject({ thisSprint: 18, usual: 12, differenceFromUsual: 6, fastestYet: true, planningTip: 'Plan about 12 to 18 items.' });
    expect(s.quality).toMatchObject({ bugsReported: 7, bugsFixed: 5, bugsOpen: 2, typicalFixTime: '1.5 days', pctOfFinishedThatWereBugFixes: 28, previousSprintPct: 15 });
    expect(s.summary).toEqual({
      win: 'A new record: 18 items finished, against a usual 12.',
      problem: 'Work spent 55% of its time waiting for review.',
      nextStep: 'Add a second reviewer, or limit how much work can wait in review at once.',
    });
    expect(s.actionItems).toEqual([]);
    expect(s).not.toHaveProperty('notAvailable');
  });

  it('stays small enough for the model to read reliably', () => {
    expect(JSON.stringify(agentSummary(sample)).length).toBeLessThan(6000);
  });

  it('includes action items, goal answers and which bottleneck has an action item', () => {
    const s = agentSummary(sample, {
      actions: { created: [{ fromKey: 'SCRUM-7', key: 'SCRUM-31', title: 'Unblock reviews', assigneeId: 'ada', dueDate: '2026-12-13', sprintName: 'Sprint 5' }] },
      goals: { 0: 'hit' },
    });
    expect(s.actionItems).toEqual([{ key: 'SCRUM-31', fromBottleneck: 'SCRUM-7', title: 'Unblock reviews', assignee: 'Ada', due: '2026-12-13', sprint: 'Sprint 5' }]);
    expect(s.bottlenecks.items.shown[0].actionItem).toBe('SCRUM-31');
    expect(s.delivery.goals).toEqual([{ goal: 'Users can sign up', answer: 'hit' }, { goal: 'Users can pay', answer: 'not answered yet' }]);
  });

  it('says why a slide has no data, instead of leaving the model to guess', () => {
    for (const input of [edge.noScopeChange, edge.allFinished, edge.fewPastSprints, edge.noBugType, edge.zeroBugs, edge.singlePerson, edge.noPoints, edge.noGoal]) {
      const story = buildStory(input);
      const s = agentSummary(story);
      for (const { slide, why } of s.notAvailable ?? []) {
        expect(story.slides.some((x) => x.id === slide)).toBe(false);
        expect(why).toBe(SKIPPED_REASONS[slide]);
      }
    }
    expect(agentSummary(buildStory(edge.noBugType)).notAvailable).toContainEqual({ slide: 'quality', why: SKIPPED_REASONS.quality });
    expect(agentSummary(buildStory(edge.zeroBugs)).quality).toEqual({ bugsReported: 0 });
    expect(agentSummary(buildStory(edge.noPoints)).delivery).not.toHaveProperty('points');
  });

  it('cuts long lists and says how many were left out', () => {
    const many = { ...sample, slides: sample.slides.map((s) => (s.id === 'scope' ? { ...s, added: Array.from({ length: 9 }, (_, i) => ({ ...s.added[0], key: `A-${i}` })) } : s)) };
    const added = agentSummary(many).scope.added;
    expect(added.shown).toHaveLength(LIST_LIMIT);
    expect(added.notShown).toBe(9 - LIST_LIMIT);
  });
});
