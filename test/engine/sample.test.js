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

  it('overview: Sprint 4, Nov 23 to Dec 6, 14 days, five people, 22 items, two goals', () => {
    expect(slide('overview')).toMatchObject({
      name: 'Sprint 4',
      range: 'Nov 23 to Dec 6',
      length: { value: 14, unit: 'days' },
      itemCount: 22,
      goals: ['Users can sign up', 'Users can pay'],
    });
    expect(slide('overview').people.map((p) => p.name)).toEqual(['Ada', 'Jane', 'Kofi', 'Sam', 'Tom']);
  });

  it('delivery: 18 of 22 items (82%), with 41 of 52 points as the detail', () => {
    expect(slide('delivery')).toMatchObject({
      pct: 82, finishedItems: 18, unfinishedItems: 4, totalItems: 22, points: { finished: 41, total: 52, missingCount: 0 },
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
      count: 4,
      points: { total: 11, missingCount: 0 },
      toNext: 3,
      toBacklog: 1,
      nextSprintName: 'Sprint 5',
      insight: { kind: 'added', count: 3, total: 4 },
    });
    expect(slide('unfinished').items).toHaveLength(4);
  });

  it('velocity: past 10, 14, 12 → this sprint 18 items, usual 12, record', () => {
    const v = slide('velocity');
    expect(v.series.map((s) => s.value)).toEqual([10, 14, 12, 18]);
    expect(v).toMatchObject({ usual: 12, record: true });
    expect(v.tip.text).toBe('Plan about 12 to 18 items.');
  });

  it('quality: 7 reported, 5 fixed, typical fix 1.5 days, 28% bug-fix share, previous 15%', () => {
    expect(slide('quality')).toMatchObject({
      reported: 7, fixed: 5, open: 2, typicalFixLabel: '1.5 days', bugFixPct: 28, previousPct: 15,
    });
  });

  it('team: one award each for Jane, Tom, Ada, Kofi and Sam', () => {
    expect(slide('team').awards.map((a) => [a.id, a.personId])).toEqual([
      ['finisher', 'jane'],
      ['unblocker', 'tom'],
      ['bugSquasher', 'ada'],
      ['organizer', 'kofi'],
      ['helper', 'sam'],
    ]);
  });

  it('summary: the record, the review wait, and a reviewer next step', () => {
    expect(slide('summary')).toMatchObject({ win: { kind: 'record' }, problem: { kind: 'review' }, nextStep: { kind: 'review' } });
  });

  it('quality: lists every reported bug with fixed or open, and bottlenecks carry their column group', () => {
    const q = slide('quality');
    expect(q.all).toHaveLength(7);
    expect(q.all.filter((b) => b.status === 'fixed')).toHaveLength(5);
    expect(q.all.filter((b) => b.status === 'open').every((b) => b.doneAt === null)).toBe(true);
    expect(slide('bottlenecks').all[0]).toMatchObject({ key: 'SCRUM-7', column: 'In Review', group: 'review' });
  });
});
