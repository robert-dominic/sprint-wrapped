import { describe, it, expect } from 'vitest';
import { buildStory } from '../../src/engine/index.js';
import { sampleSprint } from '../../src/sample/sampleSprint.js';

const story = buildStory(sampleSprint);
const slide = (id) => story.slides.find((s) => s.id === id);

describe('sample sprint reproduces the designer prototype', () => {
  it('has all 10 slides', () => {
    expect(story.slides.map((s) => s.id)).toEqual([
      'overview', 'delivery', 'scope', 'time', 'bottlenecks', 'team', 'unfinished', 'velocity', 'quality', 'summary',
    ]);
  });

  it('overview: Sprint 4, Nov 23 – Dec 6, 14 days, five people, 22 items, two goals', () => {
    expect(slide('overview')).toMatchObject({
      name: 'Sprint 4',
      range: 'Nov 23 – Dec 6',
      length: { value: 14, unit: 'days' },
      itemCount: 22,
      goals: ['Users can sign up', 'Users can pay'],
    });
    expect(slide('overview').people.map((p) => p.name)).toEqual(['Ada', 'Jane', 'Kofi', 'Sam', 'Tom']);
  });

  it('delivery: 79%, 41 of 52 points, 18 of 22 items', () => {
    expect(slide('delivery')).toMatchObject({
      unit: 'points', pct: 79, finishedSize: 41, totalSize: 52, unfinishedSize: 11, finishedItems: 18, totalItems: 22,
    });
  });

  it('scope: 20 planned, +4, −2, 22 at the end, net +10%', () => {
    const scope = slide('scope');
    expect([scope.plannedAtStart, scope.added.length, scope.removed.length, scope.atEnd, scope.netPct]).toEqual([20, 4, 2, 22, 10]);
  });

  it('time: 15% waiting to start, 30% being worked on, 55% waiting for review', () => {
    expect(slide('time').groups.map((g) => [g.id, g.pct])).toEqual([
      ['waiting', 15],
      ['working', 30],
      ['review', 55],
    ]);
  });

  it('bottlenecks: Login page 6 days in review, Payment screen 4 days in review, plus 1 more', () => {
    const b = slide('bottlenecks');
    expect(b.top.map((x) => [x.key, x.summary, x.column, x.label, x.finished])).toEqual([
      ['SCRUM-7', 'Login page', 'In Review', '6 days', true],
      ['SCRUM-9', 'Payment screen', 'In Review', '4 days', false],
    ]);
    expect(b.more).toBe(1);
  });

  it('unfinished: 4 items, 11 points, 3 to Sprint 5, 1 to Backlog, 3 of 4 added mid-sprint', () => {
    expect(slide('unfinished')).toMatchObject({
      totalSize: 11,
      toNext: 3,
      toBacklog: 1,
      nextSprintName: 'Sprint 5',
      insight: { kind: 'added', count: 3, total: 4 },
    });
    expect(slide('unfinished').items).toHaveLength(4);
  });

  it('velocity: in the story unit (points), a record above the usual', () => {
    const v = slide('velocity');
    expect(v.series.map((s) => s.value)).toEqual([25, 33, 29, 41]);
    expect(v).toMatchObject({ unit: 'points', usual: 29, record: true });
    expect(v.tip.text).toBe('Plan about 29 to 41 points');
  });

  it('velocity in items would match the prototype (10, 14, 12 → 18)', () => {
    const past = sampleSprint.pastSprints.slice(0, 3).reverse().map((p) => p.finished);
    expect([...past, slide('delivery').finishedItems]).toEqual([10, 14, 12, 18]);
  });

  it('quality: 7 reported, 5 fixed, typical fix 1.5 days, 28% bug-fix share, previous 15%', () => {
    expect(slide('quality')).toMatchObject({
      reported: 7, fixed: 5, open: 2, typicalFixLabel: '1.5 days', bugFixPct: 28, previousPct: 15,
    });
  });

  it('team: one award each for Jane, Tom, Ada and Kofi', () => {
    expect(slide('team').awards.map((a) => [a.id, a.personId])).toEqual([
      ['finisher', 'jane'],
      ['unblocker', 'tom'],
      ['bugSquasher', 'ada'],
      ['organizer', 'kofi'],
    ]);
  });

  it('summary: the record, the review wait, and a reviewer next step', () => {
    expect(slide('summary')).toMatchObject({ win: { kind: 'record' }, problem: { kind: 'review' }, nextStep: { kind: 'review' } });
  });
});
