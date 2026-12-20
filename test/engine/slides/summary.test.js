import { describe, it, expect } from 'vitest';
import { summary } from '../../../src/engine/slides/summary.js';

const run = (results) => summary({}, { results });

const delivery = (finishedItems, totalItems) => ({
  id: 'delivery',
  pct: Math.round((finishedItems / totalItems) * 100),
  finishedItems,
  totalItems,
  unfinishedItems: totalItems - finishedItems,
});
const time = (reviewPct) => ({ id: 'time', groups: [{ id: 'review', pct: reviewPct }] });
const velocity = (usual, current, record) => ({ id: 'velocity', usual, record, series: [{ value: current }] });

describe('summary', () => {
  it('picks the strongest win and problem by how far each beats its threshold (all in items)', () => {
    const slide = run({
      delivery: delivery(18, 22),
      velocity: velocity(12, 18, true),
      time: time(55),
      bottlenecks: { all: [{}] },
      quality: { reported: 7, fixed: 5, open: 2 },
      scope: { netPct: 10, added: [], removed: [] },
    });
    expect(slide.win).toEqual({ kind: 'record', text: 'A new record: 18 items finished, against a usual 12.' });
    expect(slide.problem).toEqual({ kind: 'review', text: 'Work spent 55% of its time waiting for review.' });
    expect(slide.nextStep.kind).toBe('review');
  });

  it('answers scope growth, unfinished work and open bugs with their own next step', () => {
    const scope = run({ scope: { netPct: 50, added: [1, 2, 3], removed: [] }, delivery: delivery(6, 10) });
    expect(scope.problem.kind).toBe('scope');
    expect(scope.nextStep.text).toMatch(/park new requests/);
    expect(scope.problem.text).toBe('The plan grew by 50% mid-sprint: 3 items added.');
    const both = run({ scope: { netPct: 25, added: [1, 2], removed: [3] }, delivery: delivery(9, 10) });
    expect(both.problem.text).toBe('The plan grew by 25% mid-sprint: 2 items added and 1 removed.');

    const late = run({ delivery: delivery(4, 10), velocity: velocity(6, 4, false) });
    expect(late.problem).toEqual({ kind: 'unfinished', text: "6 items (60%) didn't get finished." });
    expect(late.nextStep.text).toBe('Plan to the usual pace: about 6 items next sprint.');

    const noVelocity = run({ delivery: delivery(4, 10) });
    expect(noVelocity.nextStep.text).toBe('Plan less next sprint: about 4 items, what the team finished this time.');

    const bugs = run({ delivery: delivery(8, 10), quality: { reported: 5, fixed: 1, open: 4 } });
    expect(bugs.problem.kind).toBe('openBugs');
    expect(bugs.nextStep.text).toBe('Fix the 4 open bugs first next sprint.');
  });

  it('celebrates all bugs fixed and no bottlenecks', () => {
    expect(run({ quality: { reported: 3, fixed: 3, open: 0 }, time: time(10) }).win.kind).toBe('allBugsFixed');
    expect(run({ quality: { reported: 1, fixed: 1, open: 0 }, time: time(10) }).win.text).toBe('The one bug reported this sprint was fixed.');
    expect(run({ time: time(10) }).win.kind).toBe('noBottlenecks');
  });

  it('falls back when nothing qualifies (delivery below 75% always leaves 25% unfinished, so no delivery slide)', () => {
    const slide = run({ delivery: null, time: time(10), bottlenecks: { all: [{}] } });
    expect(slide).toEqual({
      id: 'summary',
      win: { kind: 'shipped', text: 'Nothing was finished this sprint.' },
      problem: null,
      nextStep: { kind: 'keep', text: 'Keep the same plan size.' },
    });
  });
});
