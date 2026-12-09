import { toMs } from '../util/history.js';
import { median, sum } from '../util/stats.js';

const PRIORITY_ORDER = ['highest', 'blocker', 'critical', 'high', 'major', 'medium', 'low', 'minor', 'lowest', 'trivial'];
const priorityRank = (p) => {
  const i = PRIORITY_ORDER.indexOf((p ?? '').toLowerCase());
  return i === -1 ? PRIORITY_ORDER.length : i;
};

/**
 * Slide 9: bugs reported in the window, how many got fixed, and the bug-fix share of finished work.
 * Null when the project has no Bug type; `{ id, zero: true }` when no bugs were reported.
 * @param {import('../types.js').EngineInput} input
 * @param {ReturnType<typeof import('../context.js').createContext>} ctx
 * @returns {import('../types.js').QualitySlide | null}
 */
export function quality(input, ctx) {
  if (!input.hasBugType) return null;
  const reported = input.bugsReported;
  if (reported.length === 0) return { id: 'quality', zero: true };

  const isFixed = (b) => b.doneAt != null && toMs(b.doneAt) >= ctx.start && toMs(b.doneAt) <= ctx.end;
  const fixed = reported.filter(isFixed);
  const open = reported.filter((b) => !isFixed(b));
  const typicalFixMs = median(fixed.map((b) => toMs(b.doneAt) - toMs(b.created)));

  const finished = ctx.atEnd.filter((i) => ctx.isDoneAt(i, ctx.end));
  const finishedSize = sum(finished.map(ctx.size));
  const bugSize = sum(finished.filter((i) => i.isBug).map(ctx.size));
  const previous = input.pastSprints[0]?.bugFixShare;

  return {
    id: 'quality',
    reported: reported.length,
    fixed: fixed.length,
    open: open.length,
    typicalFixMs,
    typicalFixLabel: typicalFixMs == null ? null : ctx.duration(typicalFixMs),
    bugFixPct: finishedSize > 0 ? Math.round((bugSize / finishedSize) * 100) : null,
    previousPct: previous == null ? null : Math.round(previous * 100),
    openList: open
      .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority) || toMs(a.created) - toMs(b.created))
      .map(({ key, summary, priority, assigneeId, created }) => ({ key, summary, priority, assigneeId, created })),
  };
}
