import { describe, it, expect } from 'vitest';
import {
  ribbonFor,
  startStrands,
  deliveryLayout,
  timeLayout,
  teamLayout,
  awardPillLayout,
  teamOrder,
  AWARD_PILLS,
  velocityLayout,
  qualityLayout,
  STRANDS,
  POINTS,
  RIBBON_FLOOR,
  VELOCITY,
  QUALITY_BAR,
  BOTTLENECK_SPACE,
  bleedEnds,
  BLEED,
  UNTIED_BAND,
  knotState,
} from '../../static/app/src/ribbon/shapes.js';
import { personColours, PALETTE } from '../../static/app/src/ribbon/palette.js';
import { buildStory } from '../../src/engine/index.js';
import { sampleSprint } from '../../src/sample/sampleSprint.js';

const people = (n) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
const ctx = (extra = {}) => ({ colourOf: personColours(people(10)), ...extra });

/** Every strand is 5 × 60 finite points inside the stage, with a width and a colour. */
function expectValid(strands) {
  expect(strands).toHaveLength(STRANDS);
  for (const s of strands) {
    expect(s.points).toHaveLength(POINTS);
    expect(Number.isFinite(s.width) && s.width > 0).toBe(true);
    expect(s.colour).toMatch(/^#[0-9A-F]{6}$/i);
    expect(Number.isFinite(s.sway)).toBe(true);
    for (const [x, y] of s.points) {
      expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(1920);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(1080);
    }
  }
}

const length = (s) => s.points[POINTS - 1][0] - s.points[0][0];
const samePath = (a, b) => JSON.stringify(a.points) === JSON.stringify(b.points);

const delivery = (finishedItems, totalItems) => ({ id: 'delivery', finishedItems, totalItems });
const bottleneck = (key) => ({ key, assigneeId: 'p0' });
const team = (n) => ({ id: 'team', people: people(n).map((p, i) => ({ ...p, metrics: { finished: n - i } })) });
const unfinished = (n) => ({
  id: 'unfinished',
  columns: ['To Do', 'In Progress', 'In Review', 'Done'],
  items: Array.from({ length: n }, (_, i) => ({ key: `A-${i}`, assigneeId: `p${i % 3}`, stoppedIndex: i % 3 })),
});

describe('ribbonFor', () => {
  it('draws every slide of the sample story', () => {
    const story = buildStory(sampleSprint);
    const colourOf = personColours(story.sprint.people);
    expect(story.slides.map((s) => s.id)).toHaveLength(10);
    for (const slide of story.slides) expectValid(ribbonFor(slide, { colourOf }));
  });

  it('splits the delivery bar by items, at 0% and 100% too', () => {
    const half = ribbonFor(delivery(11, 22), ctx());
    expectValid(half);
    expect(length(half[0])).toBeCloseTo(length(half[1]), 0);
    const none = ribbonFor(delivery(0, 22), ctx());
    expectValid(none);
    expect(length(none[0])).toBe(0);
    expect(none.slice(2).every((s) => samePath(s, none[1]))).toBe(true);
    const all = ribbonFor(delivery(22, 22), ctx());
    expectValid(all);
    expect(length(all[1])).toBe(0);
    expect(all.slice(2).every((s) => samePath(s, all[0]))).toBe(true);
    expectValid(ribbonFor(delivery(0, 0), ctx()));
  });

  it('reads as one strand with others joining and leaving, the main strand on top', () => {
    const both = ribbonFor({ id: 'scope', plannedAtStart: 20, added: [{}, {}], removed: [{}] }, ctx());
    expectValid(both);
    const main = both[STRANDS - 1];
    expect(main.colour).toBe(PALETTE.blue);
    expect(main.width).toBeLessThanOrEqual(40);
    expect(both.slice(0, 2).map((s) => s.colour)).toEqual([PALETTE.green, PALETTE.coral]);
    // The joining strand ends on the main strand; the leaving one starts on it.
    const near = (p, q) => Math.abs(p[1] - q[1]) < 12;
    const yAt = (x) => main.points.reduce((best, p) => (Math.abs(p[0] - x) < Math.abs(best[0] - x) ? p : best));
    expect(near(both[0].points[POINTS - 1], yAt(both[0].points[POINTS - 1][0]))).toBe(true);
    expect(near(both[1].points[0], yAt(both[1].points[0][0]))).toBe(true);
    const addedOnly = ribbonFor({ id: 'scope', plannedAtStart: 0, added: [{}], removed: [] }, ctx());
    expectValid(addedOnly);
    expect(addedOnly.slice(1, STRANDS - 1).every((s) => samePath(s, addedOnly[0]))).toBe(true);
    const none = ribbonFor({ id: 'scope', plannedAtStart: 4, added: [], removed: [] }, ctx());
    expect(none.every((s) => s.colour === PALETTE.blue)).toBe(true);
  });

  it('splits time by group shares, including a group with no time', () => {
    const slide = { id: 'time', totalMs: 100, groups: [{ id: 'waiting', ms: 0 }, { id: 'working', ms: 30 }, { id: 'review', ms: 70 }] };
    const strands = ribbonFor(slide, ctx());
    expectValid(strands);
    expect(length(strands[0])).toBe(0);
    expect(length(strands[2])).toBeGreaterThan(length(strands[1]));
    expect(samePath(strands[3], strands[2])).toBe(true);
  });

  it('knot state: tied until every card shown has an action item, then untied; nothing in between', () => {
    const slide = { id: 'bottlenecks', top: [bottleneck('A-1'), bottleneck('A-2')], more: 1 };
    expect(knotState(slide, [])).toBe('tied');
    expect(knotState(slide, undefined)).toBe('tied');
    expect(knotState(slide, ['A-1'])).toBe('tied');
    expect(knotState(slide, ['A-3'])).toBe('tied'); // behind "+ N more": doesn't count
    expect(knotState(slide, ['A-2', 'A-1'])).toBe('untied');
    expect(knotState({ top: [bottleneck('A-1')] }, ['A-1'])).toBe('untied');
    expect(knotState({ top: [bottleneck('A-1')] }, [])).toBe('tied');
  });

  it('the tied knot is a coral trefoil in its free space, unmoved by some action items', () => {
    const slide = { id: 'bottlenecks', top: [bottleneck('A-1'), bottleneck('A-2')] };
    const tied = ribbonFor(slide, ctx());
    expectValid(tied);
    expect(tied.every((s) => s.colour === PALETTE.coral)).toBe(true);
    const knot = tied[STRANDS - 1];
    const [first, last] = [knot.points[0], knot.points[POINTS - 1]];
    expect(Math.hypot(first[0] - last[0], first[1] - last[1])).toBeLessThan(1);
    for (const st of tied) {
      for (const [x, y] of st.points) {
        expect(x - st.width / 2).toBeGreaterThanOrEqual(BOTTLENECK_SPACE.titleRight);
        expect(y + st.width / 2).toBeLessThanOrEqual(BOTTLENECK_SPACE.cardsTop - 16);
      }
    }
    // Fewer than all: exactly the tied shape (no loosened step).
    expect(ribbonFor(slide, ctx({ createdKeys: ['A-1'] }))).toEqual(tied);
    expect(ribbonFor(slide, ctx({ createdKeys: ['A-3', 'A-2'] }))).toEqual(tied);
  });

  it('untied: calm coral strands edge to edge, a tight band on the left fanning out on the right', () => {
    const slide = { id: 'bottlenecks', top: [bottleneck('A-1'), bottleneck('A-2')] };
    const untied = ribbonFor(slide, ctx({ createdKeys: ['A-1', 'A-2'] }));
    expectValid(untied);
    expect(untied.every((s) => s.colour === PALETTE.coral && s.sway <= 4)).toBe(true);
    const distinct = untied.slice(0, 3);
    for (let k = 0; k < POINTS; k++) {
      for (const [a, b] of [[0, 1], [1, 2]]) {
        const gap = distinct[b].points[k][1] - distinct[a].points[k][1];
        expect(gap).toBeGreaterThanOrEqual(UNTIED_BAND.spacing - 0.001);
        expect(gap).toBeLessThanOrEqual(48.001);
      }
    }
    // From the left edge to the right edge, with run-ons past both, above the cards all the way
    // and low while passing under the title block: no strand end ever shows.
    for (const st of untied) {
      expect(st.points[0][0]).toBe(0);
      expect(st.points[POINTS - 1][0]).toBe(1920);
      const [before, after] = bleedEnds(st.points);
      expect(before).not.toBeNull();
      expect(after).not.toBeNull();
      for (const [x, y] of st.points) {
        expect(y + st.width / 2).toBeLessThanOrEqual(BOTTLENECK_SPACE.cardsTop - 16);
        if (x < BOTTLENECK_SPACE.titleRight) expect(y - st.width / 2).toBeGreaterThanOrEqual(BOTTLENECK_SPACE.cardsTop - 80);
      }
    }
    // One card only: untied once that card has its action item.
    expect(ribbonFor({ id: 'bottlenecks', top: [bottleneck('A-1')] }, ctx({ createdKeys: ['A-1'] }))).toEqual(untied);
  });

  it('gives one strand per person up to 5, for 1, 2, 5 and 10 people', () => {
    for (const n of [1, 2, 5, 10]) {
      const strands = ribbonFor(team(n), ctx());
      expectValid(strands);
      const distinct = new Set(strands.map((s) => JSON.stringify(s.points))).size;
      expect(distinct).toBe(Math.min(n, 5));
    }
    expectValid(ribbonFor(team(0), ctx()));
  });

  it('draws one loose end per unfinished item, at most 4', () => {
    for (const n of [1, 4, 10]) {
      const strands = ribbonFor(unfinished(n), ctx());
      expectValid(strands);
      expect(new Set(strands.map((s) => JSON.stringify(s.points))).size).toBe(1 + Math.min(n, 4));
    }
    const far = ribbonFor({ ...unfinished(1), items: [{ key: 'A', assigneeId: null, stoppedIndex: 2 }] }, ctx());
    const early = ribbonFor({ ...unfinished(1), items: [{ key: 'A', assigneeId: null, stoppedIndex: 0 }] }, ctx());
    expect(length(far[1])).toBeGreaterThan(length(early[1]));
  });

  it('stands the last 4 sprints up as columns with the usual line', () => {
    const slide = {
      id: 'velocity',
      usual: 12,
      series: [8, 10, 14, 12, 0, 18].map((value, i, a) => ({ name: `S${i}`, value, current: i === a.length - 1 })),
    };
    const strands = ribbonFor(slide, ctx());
    expectValid(strands);
    expect(strands[3].colour).toBe(PALETTE.yellow);
    expect(strands[4].colour).toBe(PALETTE.purple);
    expect(strands[2].points[0]).toEqual(strands[2].points[POINTS - 1]);
  });

  it('shows fixed bugs whole and open bugs torn, with 0 bugs as one calm strand', () => {
    expectValid(ribbonFor({ id: 'quality', reported: 7, fixed: 5, open: 2 }, ctx()));
    expectValid(ribbonFor({ id: 'quality', reported: 3, fixed: 0, open: 3 }, ctx()));
    expectValid(ribbonFor({ id: 'quality', reported: 2, fixed: 2, open: 0 }, ctx()));
    const zero = ribbonFor({ id: 'quality', zero: true }, ctx());
    expectValid(zero);
    expect(zero.every((s) => s.colour === PALETTE.green)).toBe(true);
  });

  it('ties the bow and drifts on the overview', () => {
    expectValid(ribbonFor({ id: 'summary' }, ctx()));
    const overview = ribbonFor({ id: 'overview' }, ctx());
    expectValid(overview);
    expect(overview.every((s) => s.sway > 0)).toBe(true);
  });

  it('starts off the left edge', () => {
    const start = startStrands();
    expect(start).toHaveLength(STRANDS);
    expect(start.every((s) => s.points.every(([x]) => x < 0))).toBe(true);
  });
});

describe('ribbon floor', () => {
  /**
   * The lowest edge a strand can reach: each point plus its sway and the vertical half of the
   * stroke there (strokes have flat ends, so a vertical column ends exactly at its last point).
   */
  const bottom = (strands) =>
    Math.max(
      ...strands.flatMap((s) =>
        s.points.map(([x, y], k) => {
          const [px, py] = s.points[Math.max(0, k - 1)];
          const [nx, ny] = s.points[Math.min(POINTS - 1, k + 1)];
          const len = Math.hypot(nx - px, ny - py) || 1;
          return y + s.sway + (s.width / 2) * (Math.abs(nx - px) / len);
        }),
      ),
    );

  it('keeps every slide clear of the arrows and "N / total"', () => {
    const story = buildStory(sampleSprint);
    const colourOf = personColours(story.sprint.people);
    for (const slide of story.slides) expect(bottom(ribbonFor(slide, { colourOf })), slide.id).toBeLessThanOrEqual(RIBBON_FLOOR);
  });

  it('holds at the extremes', () => {
    const slides = [
      delivery(0, 0),
      delivery(1, 1),
      { id: 'scope', plannedAtStart: 0, added: [{}], removed: [{}] },
      { id: 'bottlenecks', top: [bottleneck('A-1')] },
      unfinished(1),
      unfinished(12),
      team(1),
      team(10),
      { id: 'quality', zero: true },
      { id: 'overview' },
      { id: 'summary' },
    ];
    for (const slide of slides) expect(bottom(ribbonFor(slide, ctx())), slide.id).toBeLessThanOrEqual(RIBBON_FLOOR);
  });
});

describe('layouts', () => {
  it('delivery: no gap at 0% or 100%', () => {
    expect(deliveryLayout({ finishedItems: 0, totalItems: 4 })).toMatchObject({ finished: [120, 120], unfinished: [120, 1800] });
    expect(deliveryLayout({ finishedItems: 4, totalItems: 4 })).toMatchObject({ finished: [120, 1800], unfinished: [1800, 1800] });
  });

  it('time: segments end at the bar end', () => {
    const segs = timeLayout({ totalMs: 3, groups: [{ id: 'waiting', ms: 1 }, { id: 'working', ms: 1 }, { id: 'review', ms: 1 }] });
    expect(segs[2].x1).toBe(1800);
    expect(segs[1].x0).toBeGreaterThan(segs[0].x1);
  });

  it('team: one row up to 5, two compact rows up to 10', () => {
    expect(teamLayout(2).every((c) => !c.compact && c.y === 520)).toBe(true);
    const ten = teamLayout(12);
    expect(ten).toHaveLength(10);
    expect(new Set(ten.map((c) => c.y)).size).toBe(2);
    expect(ten.every((c) => c.x + c.width <= 1800.001)).toBe(true);
  });

  it('velocity: tallest column reaches the full height; the line sits at the usual', () => {
    const { bars, usualY } = velocityLayout({ usual: 10, series: [{ value: 10, current: false }, { value: 20, current: true }] });
    expect(bars[1].height).toBe(VELOCITY.maxHeight);
    expect(usualY).toBe(VELOCITY.base - VELOCITY.maxHeight / 2);
    expect(bars.every((b) => b.ribbon)).toBe(true);
  });

  it('velocity: the usual label gutter is clear of every column and its labels (1 to 6 sprints)', () => {
    for (let n = 1; n <= 6; n += 1) {
      const series = Array.from({ length: n }, (_, i) => ({ value: i + 1, current: i === n - 1 }));
      const { bars } = velocityLayout({ usual: 3, series });
      for (const b of bars) {
        expect(b.x - b.width / 2).toBeGreaterThanOrEqual(VELOCITY.x0);
        expect(b.x + b.width / 2).toBeLessThanOrEqual(VELOCITY.x1);
        // The value and name labels are 300 wide, centred on the column, but only as wide as its slot.
        expect(b.slot).toBeCloseTo((VELOCITY.x1 - VELOCITY.x0) / n, 5);
        expect(b.x - Math.min(150, b.slot / 2)).toBeGreaterThan(VELOCITY.labelRight);
      }
    }
    expect(VELOCITY.line0).toBeLessThan(VELOCITY.x0);
    expect(VELOCITY.labelRight).toBeLessThan(VELOCITY.line0);
  });

  it('quality: one bar on one baseline, split by count, open bugs as one block', () => {
    const both = qualityLayout({ reported: 7, fixed: 5, open: 2 });
    expect(both.fixed[0]).toBe(QUALITY_BAR.x0);
    expect(both.open[1]).toBe(QUALITY_BAR.x1);
    expect(both.open[0] - both.fixed[1]).toBe(QUALITY_BAR.gap);
    const fixedShare = (both.fixed[1] - both.fixed[0]) / (QUALITY_BAR.x1 - QUALITY_BAR.x0 - QUALITY_BAR.gap);
    expect(fixedShare).toBeCloseTo(5 / 7, 5);
    // A small part keeps room for its label.
    const tiny = qualityLayout({ reported: 41, fixed: 40, open: 1 });
    expect(tiny.open[1] - tiny.open[0]).toBeGreaterThanOrEqual(QUALITY_BAR.minPart);
    expect(qualityLayout({ reported: 2, fixed: 2, open: 0 })).toEqual({ fixed: [120, 1800], open: null });
    expect(qualityLayout({ reported: 3, fixed: 0, open: 3 })).toEqual({ fixed: null, open: [120, 1800] });
    // The ribbon: every strand at the same height and width (one baseline).
    const strands = ribbonFor({ id: 'quality', reported: 7, fixed: 5, open: 2 }, ctx());
    expect(new Set(strands.flatMap((st) => st.points.map(([, y]) => y))).size).toBe(1);
    expect(new Set(strands.map((st) => st.width)).size).toBe(1);
  });
});

describe('full bleed', () => {
  it('runs a strand on past the stage edges it touches, along its own direction', () => {
    const [before, after] = bleedEnds([[0, 500], [100, 500], [1820, 600], [1920, 600]]);
    expect(before).toEqual([-BLEED, 500]);
    expect(after).toEqual([1920 + BLEED, 600]);
  });

  it('leaves ends inside the stage alone', () => {
    expect(bleedEnds([[120, 825], [1800, 825]])).toEqual([null, null]);
  });

  it('runs on from either end at either edge (the Bottlenecks tails start at the right edge)', () => {
    const [before, after] = bleedEnds([[1920, 210], [1720, 210], [1530, 248]]);
    expect(before).toEqual([1920 + BLEED, 210]);
    expect(after).toBeNull();
  });

  it('grows the run-on smoothly as an end nears an edge', () => {
    const [half] = bleedEnds([[20, 0], [120, 0]]);
    expect(half).toEqual([20 - BLEED / 2, 0]);
  });

  it('gives every edge-touching end on slides 1 and 5 a run-on, so no cut ends show', () => {
    const story = buildStory(sampleSprint);
    const colourOf = personColours(story.sprint.people);
    for (const id of ['overview', 'bottlenecks']) {
      const strands = ribbonFor(story.slides.find((s) => s.id === id), { colourOf });
      for (const { points } of strands) {
        const [before, after] = bleedEnds(points);
        const atEdge = (x) => x <= 0 || x >= 1920;
        if (atEdge(points[0][0])) expect(before).not.toBeNull();
        if (atEdge(points[points.length - 1][0])) expect(after).not.toBeNull();
      }
    }
  });
});

describe('award pills', () => {
  it('sit directly under their own person’s card, in card order, not in award order', () => {
    const story = buildStory(sampleSprint);
    const team = story.slides.find((s) => s.id === 'team');
    const people = teamOrder(team.people);
    const cards = teamLayout(people.length);
    const pills = awardPillLayout(people, cards);
    expect(people.map((p) => p.name)).toEqual(['Jane', 'Ada', 'Sam', 'Kofi', 'Tom']);
    expect(pills.map((p) => [people.find((x) => x.id === p.personId).name, p.award])).toEqual([
      ['Jane', 'finisher'], ['Ada', 'bugSquasher'], ['Sam', 'helper'], ['Kofi', 'organizer'], ['Tom', 'unblocker'],
    ]);
    pills.forEach((pill) => {
      const card = cards[people.findIndex((p) => p.id === pill.personId)];
      expect(pill.x).toBe(card.x);
      expect(pill.width).toBe(card.width);
      expect(pill.y).toBe(card.y + card.height + AWARD_PILLS.gap);
    });
  });

  it('stack two awards under one card, leave a card without an award empty, and stay above the ribbon floor', () => {
    const people = [{ id: 'a', awards: ['finisher', 'organizer'] }, { id: 'b', awards: [] }, { id: 'c', awards: ['helper'] }];
    const cards = teamLayout(3);
    const pills = awardPillLayout(people, cards);
    expect(pills.map((p) => [p.personId, p.award])).toEqual([['a', 'finisher'], ['a', 'organizer'], ['c', 'helper']]);
    expect(pills[1].y).toBe(pills[0].y + AWARD_PILLS.height + AWARD_PILLS.spacing);
    expect(pills.every((p) => p.y + p.height <= RIBBON_FLOOR)).toBe(true);
  });

  it('more awards than fit: the last pill says how many more', () => {
    const pills = awardPillLayout([{ id: 'a', awards: ['finisher', 'unblocker', 'organizer', 'helper'] }], teamLayout(1));
    expect(pills).toHaveLength(AWARD_PILLS.max);
    expect(pills[0]).toMatchObject({ award: 'finisher', more: null });
    expect(pills[1]).toMatchObject({ award: null, more: ['unblocker', 'organizer', 'helper'] });
    expect(pills.every((p) => p.y + p.height <= RIBBON_FLOOR)).toBe(true);
  });
});
