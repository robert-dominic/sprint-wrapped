import { sizeText } from '../util/labels.js';

/** Thresholds: a candidate qualifies at or above its threshold; its score is value ÷ threshold. */
export const THRESHOLDS = {
  deliveryPct: 75,
  reviewPct: 40,
  scopeGrowthPct: 20,
  unfinishedPct: 25,
  openBugs: 2,
};

/** Fixed scores for wins without a natural ratio. */
const ALL_BUGS_FIXED_SCORE = 1.1;
const NO_BOTTLENECKS_SCORE = 1;

/** Win candidates from the other slides' results. */
function wins(r, unit) {
  const list = [];
  const d = r.delivery;
  if (d && d.pct >= THRESHOLDS.deliveryPct) {
    list.push({
      kind: 'delivery',
      score: d.pct / THRESHOLDS.deliveryPct,
      text: `The team finished ${d.pct}% of the plan: ${d.finishedSize} of ${sizeText(d.totalSize, unit)}.`,
    });
  }
  const v = r.velocity;
  if (v?.record && v.usual > 0) {
    const current = v.series[v.series.length - 1].value;
    list.push({
      kind: 'record',
      score: current / v.usual,
      text: `A new record: ${sizeText(current, unit)} finished, against a usual ${v.usual}.`,
    });
  }
  const q = r.quality;
  if (q && !q.zero && q.open === 0) {
    list.push({ kind: 'allBugsFixed', score: ALL_BUGS_FIXED_SCORE, text: `All ${q.reported} bugs reported this sprint were fixed.` });
  }
  if (!r.bottlenecks && r.time) {
    list.push({ kind: 'noBottlenecks', score: NO_BOTTLENECKS_SCORE, text: 'Nothing got stuck: no bottlenecks this sprint.' });
  }
  return list;
}

/** Problem candidates, each with the next step that answers it. */
function problems(r, unit) {
  const list = [];
  const review = r.time?.groups.find((g) => g.id === 'review');
  if (review && review.pct >= THRESHOLDS.reviewPct) {
    list.push({
      kind: 'review',
      score: review.pct / THRESHOLDS.reviewPct,
      text: `Work spent ${review.pct}% of its time waiting for review.`,
      next: 'Add a second reviewer, or limit how much work can wait in review at once.',
    });
  }
  const s = r.scope;
  if (s?.netPct != null && s.netPct >= THRESHOLDS.scopeGrowthPct) {
    list.push({
      kind: 'scope',
      score: s.netPct / THRESHOLDS.scopeGrowthPct,
      text: `The plan grew by ${s.netPct}% after the sprint started: ${s.added.length} added, ${s.removed.length} removed.`,
      next: 'Protect the sprint: park new requests in the backlog until the next planning.',
    });
  }
  const d = r.delivery;
  const unfinishedPct = d && d.totalSize > 0 ? Math.round((d.unfinishedSize / d.totalSize) * 100) : 0;
  if (unfinishedPct >= THRESHOLDS.unfinishedPct) {
    const v = r.velocity;
    list.push({
      kind: 'unfinished',
      score: unfinishedPct / THRESHOLDS.unfinishedPct,
      text: `${sizeText(d.unfinishedSize, unit)} (${unfinishedPct}%) didn't get finished.`,
      next: v
        ? `Plan to the usual pace: about ${sizeText(v.usual, unit)} next sprint.`
        : `Plan less next sprint: about ${sizeText(d.finishedSize, unit)}, what the team finished this time.`,
    });
  }
  const q = r.quality;
  if (q && !q.zero && q.open >= THRESHOLDS.openBugs) {
    list.push({
      kind: 'openBugs',
      score: q.open / THRESHOLDS.openBugs,
      text: `${q.open} bugs reported this sprint are still open.`,
      next: `Fix the ${q.open} open bugs first next sprint.`,
    });
  }
  return list;
}

/** Highest score; on a tie the earlier candidate wins. */
const strongest = (list) => list.reduce((best, c) => (!best || c.score > best.score ? c : best), null);

/**
 * Slide 10: the best win, the biggest problem and the next step that answers it,
 * built from the other slides' results (ctx.results). Never null.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').SummarySlide}
 */
export function summary(input, ctx) {
  const r = ctx.results;
  const win = strongest(wins(r, ctx.unit));
  const problem = strongest(problems(r, ctx.unit));
  const finishedItems = r.delivery?.finishedItems ?? 0;
  return {
    id: 'summary',
    win: win
      ? { kind: win.kind, text: win.text }
      : { kind: 'shipped', text: `The team shipped ${sizeText(finishedItems, 'items')}.` },
    problem: problem ? { kind: problem.kind, text: problem.text } : null,
    nextStep: problem ? { kind: problem.kind, text: problem.next } : { kind: 'keep', text: 'Keep the same plan size.' },
  };
}
