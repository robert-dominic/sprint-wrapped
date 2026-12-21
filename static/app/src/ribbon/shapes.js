import { PALETTE } from './palette.js';

/**
 * Pure: slide data → the ribbon's 5 strands. Each strand is 60 points on the 1920×1080 stage, a
 * width, a colour and a sway (px of gentle movement; 0 = still). Shapes come from Rodie's
 * prototype; lengths, splits and heights come from the data. When a slide needs fewer strands,
 * the spare ones take the path of a visible strand, so they merge into it.
 * The layout helpers are shared with the slide components, so labels sit on the shapes.
 */

export const STRANDS = 5;
/** Nothing of the ribbon goes below this line: the arrows and "N / total" sit under it. */
export const RIBBON_FLOOR = 950;
export const POINTS = 60;
export const STAGE = Object.freeze({ width: 1920, height: 1080 });

/** @typedef {{ points: Array<[number, number]>, width: number, colour: string, sway: number }} Strand */

const indexes = (n) => Array.from({ length: n }, (_, i) => i);
const path = (f) => indexes(POINTS).map((k) => f(k / (POINTS - 1)));
const line = (x1, y1, x2, y2) => path((t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
const curve = (p0, p1, p2, p3) =>
  path((t) => {
    const u = 1 - t;
    return [0, 1].map((j) => u * u * u * p0[j] + 3 * u * u * t * p1[j] + 3 * u * t * t * p2[j] + t * t * t * p3[j]);
  });
const strand = (points, width, colour, sway = 0) => ({ points, width, colour, sway });
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const share = (part, whole) => (whole > 0 ? clamp(part / whole, 0, 1) : 0);

/**
 * Fills up to 5 strands: missing ones copy `main` so they merge into it.
 * @param {Strand[]} list
 * @param {Strand} main
 * @returns {Strand[]}
 */
function merge(list, main) {
  const out = list.slice(0, STRANDS);
  while (out.length < STRANDS) out.push({ ...main, points: main.points.map((p) => [...p]) });
  return out;
}

/**
 * A polyline through the given corners, rounded with radius r, sampled evenly into 60 points.
 * @param {Array<[number, number]>} corners
 * @param {number} r
 */
function rounded(corners, r) {
  const pts = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const [px, py] = corners[i - 1];
    const [cx, cy] = corners[i];
    const [nx, ny] = corners[i + 1];
    const d1 = Math.hypot(cx - px, cy - py) || 1;
    const d2 = Math.hypot(nx - cx, ny - cy) || 1;
    const a = Math.min(r, d1 / 2, d2 / 2);
    const s = [cx - ((cx - px) / d1) * a, cy - ((cy - py) / d1) * a];
    const e = [cx + ((nx - cx) / d2) * a, cy + ((ny - cy) / d2) * a];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      const u = 1 - t;
      pts.push([u * u * s[0] + 2 * u * t * cx + t * t * e[0], u * u * s[1] + 2 * u * t * cy + t * t * e[1]]);
    }
  }
  pts.push(corners[corners.length - 1]);
  const lengths = [0];
  for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = lengths[lengths.length - 1] || 1;
  return path((t) => {
    const want = t * total;
    let i = 1;
    while (i < lengths.length - 1 && lengths[i] < want) i++;
    const span = lengths[i] - lengths[i - 1] || 1;
    const f = clamp((want - lengths[i - 1]) / span, 0, 1);
    return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
  });
}

/** A strand end at (or past) a stage edge runs on this far, so it never shows a cut end in the bands. */
export const BLEED = 4000;
/** Ends within this distance of an edge run on partly, so a run-on grows smoothly during a morph. */
export const BLEED_EASE = 40;

/**
 * Straight run-ons for the ends of a strand that touch the stage's left or right edge (either end,
 * either edge), outwards along the strand's own direction there (so the curve carries on smoothly into the bands beside the
 * stage): [before, after], each null when that end is inside the stage.
 * @param {Array<[number, number]>} p
 * @returns {[[number, number] | null, [number, number] | null]}
 */
export function bleedEnds(p) {
  const run = (end, inner, reach) => {
    if (reach <= 0) return null;
    const dx = end[0] - inner[0];
    const dy = end[1] - inner[1];
    const length = Math.hypot(dx, dy);
    if (length === 0) return null;
    const far = BLEED * Math.min(1, reach);
    return [end[0] + (dx / length) * far, end[1] + (dy / length) * far];
  };
  const reach = (x) => Math.max(BLEED_EASE - x, x - (STAGE.width - BLEED_EASE)) / BLEED_EASE;
  const first = p[0];
  const last = p[p.length - 1];
  return [run(first, p[1], reach(first[0])), run(last, p[p.length - 2], reach(last[0]))];
}

/** Where the ribbon waits before the first slide: just off the left edge. */
export function startStrands() {
  return indexes(STRANDS).map((i) => strand(line(-400, 700 + i * 60, -300, 700 + i * 60), 38, PALETTE.blue));
}

// ---- Layouts shared with the slides ----

export const DELIVERY_BAR = Object.freeze({ x0: 120, x1: 1800, y: 825, height: 130, gap: 12 });

/**
 * Delivery bar split by items.
 * @param {{ finishedItems: number, totalItems: number }} slide
 */
export function deliveryLayout(slide) {
  const { x0, x1, gap } = DELIVERY_BAR;
  const f = share(slide.finishedItems, slide.totalItems);
  const split = f >= 1 ? x1 : f <= 0 ? x0 : x0 + (x1 - x0 - gap) * f;
  return { f, finished: [x0, split], unfinished: f >= 1 ? [x1, x1] : [f <= 0 ? x0 : split + gap, x1] };
}

export const TIME_BAR = Object.freeze({ x0: 120, x1: 1800, y: 660, height: 160, gap: 8 });
const GROUP_COLOURS = { waiting: PALETTE.blue, working: PALETTE.green, review: PALETTE.coral };

/**
 * Time bar split by each group's share of item-time.
 * @param {{ totalMs: number, groups: Array<{ id: string, ms: number }> }} slide
 * @returns {Array<{ id: string, x0: number, x1: number, colour: string }>}
 */
export function timeLayout(slide) {
  const { x0, x1, gap } = TIME_BAR;
  const usable = x1 - x0 - gap * (slide.groups.length - 1);
  let x = x0;
  return slide.groups.map((g, i) => {
    const w = usable * share(g.ms, slide.totalMs);
    const seg = { id: g.id, x0: x, x1: i === slide.groups.length - 1 ? x1 : x + w, colour: GROUP_COLOURS[g.id] ?? PALETTE.blue };
    x += w + gap;
    return seg;
  });
}

/**
 * People ordered by finished items (most first), then name: the order of the cards and strands.
 * @template {{ name: string, metrics: { finished: number } }} P
 * @param {P[]} people
 * @returns {P[]}
 */
export function teamOrder(people) {
  return [...people].sort((a, b) => b.metrics.finished - a.metrics.finished || a.name.localeCompare(b.name));
}

const TEAM_TOP = 520;
const TEAM_TWO_ROWS = [470, 690];

/**
 * Person cards: one row up to 5 people, two rows of 5 above that (10 cards at most).
 * @param {number} count people
 * @returns {Array<{ x: number, y: number, width: number, height: number, compact: boolean }>}
 */
export function teamLayout(count) {
  const shown = Math.min(count, 10);
  const perRow = shown <= 5 ? shown : 5;
  const gap = 24;
  const width = perRow > 0 ? (1680 - (perRow - 1) * gap) / perRow : 1680;
  return indexes(shown).map((i) => {
    const row = Math.floor(i / perRow);
    const compact = shown > 5;
    return {
      x: 120 + (i % perRow) * (width + gap),
      y: compact ? TEAM_TWO_ROWS[row] : TEAM_TOP,
      width,
      height: compact ? 200 : 280,
      compact,
    };
  });
}

/**
 * Award pills under the person cards: `gap` below the card, each `height` tall, `spacing` apart,
 * at most `max` per card (2 stacked still end above RIBBON_FLOOR).
 */
export const AWARD_PILLS = Object.freeze({ gap: 16, height: 56, spacing: 8, max: 2 });

/**
 * Each person's award pills, directly under their own card (the card order of `people`): one pill
 * per award, stacked; a person with no award gets none (their space stays empty). More awards than
 * fit: the last pill becomes "+ N more" (`more` lists them).
 * @param {Array<{ id: string, awards: string[] }>} people in card order
 * @param {Array<{ x: number, y: number, width: number, height: number }>} cards
 * @returns {Array<{ personId: string, award: string | null, more: string[] | null, x: number, y: number, width: number, height: number }>}
 */
export function awardPillLayout(people, cards) {
  const { gap, height, spacing, max } = AWARD_PILLS;
  return cards.flatMap((card, i) => {
    const person = people[i];
    const awards = person?.awards ?? [];
    const overflow = awards.length > max;
    const shown = overflow ? awards.slice(0, max - 1) : awards;
    const pills = shown.map((award) => ({ award, more: null }));
    if (overflow) pills.push({ award: null, more: awards.slice(max - 1) });
    return pills.map((pill, k) => ({
      personId: person.id,
      ...pill,
      x: card.x,
      y: card.y + card.height + gap + k * (height + spacing),
      width: card.width,
      height,
    }));
  });
}

/**
 * Velocity: columns stand between x0 and x1 on the base line; the usual line starts further left at
 * `line0`, and its label sits in the gutter left of the columns (ending at `labelRight`), so it never
 * overlaps a column or a column's labels.
 */
export const VELOCITY = Object.freeze({ x0: 340, x1: 1800, line0: 300, labelRight: 288, base: 860, maxHeight: 400 });

/**
 * Columns per sprint and the usual line. The ribbon draws the last 4 columns; earlier ones (the
 * series has up to 6) are drawn by the slide in the same places. Every column stays inside x0..x1.
 * @param {{ series: Array<{ value: number, current: boolean }>, usual: number }} slide
 */
export function velocityLayout(slide) {
  const { x0, x1, base, maxHeight } = VELOCITY;
  const n = Math.max(slide.series.length, 1);
  const slot = (x1 - x0) / n;
  const width = Math.min(210, slot * 0.6);
  const max = Math.max(slide.usual, ...slide.series.map((s) => s.value), 1);
  const bars = slide.series.map((s, i) => {
    const height = (s.value / max) * maxHeight;
    return { x: x0 + slot * (i + 0.5), slot, width, height, top: base - height, current: s.current, ribbon: i >= slide.series.length - 4 };
  });
  return { bars, usualY: base - (slide.usual / max) * maxHeight };
}

/** Quality: one bar on one baseline; `minPart` keeps a part wide enough for its label ("12 fixed"). */
export const QUALITY_BAR = Object.freeze({ x0: 120, x1: 1800, y: 400, height: 120, gap: 14, minPart: 240 });

/**
 * One bar, split by count: fixed bugs (green) then open bugs (coral, one block), torn apart by a
 * small gap. Both parts have the same height on the same baseline; a part with 0 bugs is null.
 * @param {{ reported: number, fixed: number, open: number }} slide
 * @returns {{ fixed: [number, number] | null, open: [number, number] | null }}
 */
export function qualityLayout(slide) {
  const { x0, x1, gap, minPart } = QUALITY_BAR;
  const fixed = Math.max(0, slide.fixed);
  const open = Math.max(0, slide.open);
  if (open === 0) return { fixed: [x0, x1], open: null };
  if (fixed === 0) return { fixed: null, open: [x0, x1] };
  const usable = x1 - x0 - gap;
  const fixedLength = clamp(usable * share(fixed, fixed + open), minPart, usable - minPart);
  return { fixed: [x0, x0 + fixedLength], open: [x0 + fixedLength + gap, x1] };
}

// ---- Shapes per slide ----

const SCOPE_Y = 840;
/** Centre of the Bottlenecks knot (top right, beside the title). */
export const KNOT = Object.freeze({ x: 1530, y: 300 });

/**
 * The free space the knot lives in: the title block ends at `titleRight`, the cards start at
 * `cardsTop`; the tied knot stays right of the one and above the other (tested).
 */
export const BOTTLENECK_SPACE = Object.freeze({ titleRight: 1120, cardsTop: 464 });

/**
 * Untied strands on the left: one tight band (strand centres `spacing` apart) centred on `y`, in
 * the gap between the title block and the cards; they fan out into the knot's free space between
 * x `fanFrom` and `fanTo` (past the title block's right end). Tested in test/ribbon/.
 */
export const UNTIED_BAND = Object.freeze({ y: BOTTLENECK_SPACE.cardsTop - 43, spacing: 12, fanFrom: BOTTLENECK_SPACE.titleRight, fanTo: 1500 });

/** 0 → 1 with a smooth start and end (values outside 0..1 clamp). @param {number} v */
const smoothstep = (v) => {
  const c = Math.max(0, Math.min(1, v));
  return c * c * (3 - 2 * c);
};

/**
 * Whether the Bottlenecks knot is tied or untied. It stays 'tied' until every card shown on the
 * slide (`top`) has an action item, then it's 'untied'. There's no state in between, and items
 * behind "+ N more" don't count.
 * @param {{ top: Array<{ key: string }> }} slide
 * @param {string[] | undefined} createdKeys keys of the bottlenecks that have an action item
 * @returns {'tied' | 'untied'}
 */
export function knotState(slide, createdKeys) {
  const created = new Set(createdKeys ?? []);
  return slide.top.length > 0 && slide.top.every((b) => created.has(b.key)) ? 'untied' : 'tied';
}


const SHAPES = {
  overview() {
    const colours = [PALETTE.blue, PALETTE.green, PALETTE.coral, PALETTE.yellow, PALETTE.purple];
    return colours.map((c, i) => strand(path((t) => [1920 * t, 720 + i * 34 + 40 * Math.sin(t * 7 + i * 0.4)]), 32, c, 12));
  },

  delivery(slide) {
    const { y, height } = DELIVERY_BAR;
    const { f, finished, unfinished } = deliveryLayout(slide);
    const done = strand(line(finished[0], y, finished[1], y), height, PALETTE.green);
    const rest = strand(line(unfinished[0], y, unfinished[1], y), height, PALETTE.dim);
    return merge([done, rest], f > 0 ? done : rest);
  },

  scope(slide) {
    // One strand runs through; added work joins it from the upper left, removed work peels off
    // to the upper right. The main strand is drawn last, so joined parts tuck under it.
    const y = SCOPE_Y;
    const main = strand(path((t) => [1920 * t, y + 6 * Math.sin(t * 5)]), 40, PALETTE.blue, 4);
    const base = Math.max(slide.plannedAtStart, 1);
    const width = (n) => 14 + 18 * share(n, base);
    const list = [];
    if (slide.added.length > 0) list.push(strand(curve([0, y - 110], [420, y - 110], [560, y], [980, y]), width(slide.added.length), PALETTE.green, 3));
    if (slide.removed.length > 0) list.push(strand(curve([900, y], [1300, y], [1460, y - 110], [1920, y - 110]), width(slide.removed.length), PALETTE.coral, 3));
    return [...merge(list.length ? list : [main], list[0] ?? main).slice(0, STRANDS - 1), main];
  },

  time(slide) {
    const { y, height } = TIME_BAR;
    const segments = timeLayout(slide);
    const list = segments.map((s) => strand(line(s.x0, y, s.x1, y), height, s.colour));
    const largest = list.reduce((best, s) => (s.points[POINTS - 1][0] - s.points[0][0] > best.points[POINTS - 1][0] - best.points[0][0] ? s : best), list[0]);
    return merge(list, largest);
  },

  bottlenecks(slide, ctx) {
    const { x, y } = KNOT;
    if (knotState(slide, ctx.createdKeys) === 'untied') {
      // Untied: calm parallel coral strands across the whole stage, edge to edge (so the full-bleed
      // run-ons carry them past both edges of the player). On the left they run as one tight band
      // in the gap between the title block and the cards; past the title they fan out and drift
      // up through the knot's free space to the right edge.
      const calm = indexes(3).map((i) =>
        strand(
          path((t) => {
            const px = STAGE.width * t;
            const left = UNTIED_BAND.y + (i - 1) * UNTIED_BAND.spacing;
            const u = Math.max(0, (px - 1160) / 760);
            const right = y - 40 + i * 48 - 60 * u + 18 * Math.sin(u * 3.2);
            const blend = smoothstep((px - UNTIED_BAND.fanFrom) / (UNTIED_BAND.fanTo - UNTIED_BAND.fanFrom));
            return [px, left + (right - left) * blend];
          }),
          30,
          PALETTE.coral,
          4,
        ),
      );
      return merge(calm, calm[1]);
    }
    // Tied: a tight trefoil, both ends pulled to the right edge.
    const tailTop = strand(curve([1920, y - 90], [1800, y - 90], [1760, y - 20], [x + 190, y - 10]), 40, PALETTE.coral);
    const tailBottom = strand(curve([1920, y + 90], [1800, y + 90], [1760, y + 30], [x + 185, y + 25]), 40, PALETTE.coral);
    const knot = strand(
      path((t) => {
        const s = t * 2 * Math.PI;
        return [x + 62 * (Math.sin(s) + 2 * Math.sin(2 * s)), y + 52 * (Math.cos(s) - 2 * Math.cos(2 * s))];
      }),
      40,
      PALETTE.coral,
    );
    return merge([tailTop, tailBottom, knot], knot);
  },

  team(slide, ctx) {
    const cards = teamLayout(slide.people.length);
    const list = teamOrder(slide.people).slice(0, Math.min(5, cards.length)).map((p, i) => {
      const card = cards[i];
      const x = card.x + 80;
      const level = card.y - 60 - i * 24;
      return strand(rounded([[0, level], [x, level], [x, card.y]], 30), 20, ctx.colourOf(p.id));
    });
    if (list.length === 0) list.push(strand(line(0, 400, 1920, 400), 20, PALETTE.blue));
    return merge(list, list[0]);
  },

  unfinished(slide, ctx) {
    const crossing = strand(line(0, 790, 1920, 790), 28, PALETTE.green);
    const columns = Math.max(slide.columns?.length ?? 0, 1);
    const ends = slide.items.slice(0, 4).map((item, j) => {
      const progress = clamp(((item.stoppedIndex ?? -1) + 1) / columns, 0.15, 0.95);
      const end = 300 + 1300 * progress;
      return strand(path((t) => [end * t, 832 + j * 26 + t * t * 10 * Math.sin(t * 9 + j)]), 18, ctx.colourOf(item.assigneeId), 8);
    });
    return merge([crossing, ...ends], crossing);
  },

  velocity(slide) {
    const { bars, usualY } = velocityLayout(slide);
    const { base, x1 } = VELOCITY;
    const columns = bars.filter((b) => b.ribbon).map((b) => strand(line(b.x, base, b.x, b.top), b.width, b.current ? PALETTE.yellow : PALETTE.dim));
    const usual = strand(line(VELOCITY.line0, usualY, x1, usualY), 6, PALETTE.purple);
    return merge([...columns, usual], usual);
  },

  quality(slide) {
    const { y, height } = QUALITY_BAR;
    if (slide.zero) {
      const whole = strand(line(120, y, 1800, y), height, PALETTE.green);
      return merge([whole], whole);
    }
    const { fixed, open } = qualityLayout(slide);
    const parts = [];
    if (fixed) parts.push(strand(line(fixed[0], y, fixed[1], y), height, PALETTE.green));
    if (open) parts.push(strand(line(open[0], y, open[1], y), height, PALETTE.coral));
    return merge(parts, parts[0]);
  },

  summary() {
    const c = 1490;
    const y = 330;
    const loop = (side) => path((t) => [c + side * 300 * Math.sin(Math.PI * t), y - 20 + 125 * Math.sin(2 * Math.PI * t)]);
    return [
      strand(curve([c, y], [c - 40, y + 80], [c - 60, y + 120], [c - 170, y + 200]), 46, PALETTE.blue),
      strand(curve([c, y], [c + 40, y + 80], [c + 60, y + 120], [c + 170, y + 200]), 46, PALETTE.green),
      strand(loop(-1), 46, PALETTE.coral, 3),
      strand(loop(1), 46, PALETTE.yellow, 3),
      strand(line(c - 42, y - 10, c + 42, y - 10), 92, PALETTE.purple),
    ];
  },
};

/**
 * The ribbon for one slide.
 * @param {{ id: string }} slide
 * @param {{ colourOf: (personId: string | null) => string, createdKeys?: string[] }} ctx createdKeys: bottlenecks with an action item
 * @returns {Strand[]} always 5 strands of 60 points
 */
export function ribbonFor(slide, ctx) {
  const make = SHAPES[slide.id] ?? SHAPES.overview;
  return make(slide, ctx);
}
