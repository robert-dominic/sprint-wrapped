import { plural } from './util/plural.js';
import { AWARDS } from './slides/team.js';
import { GROUP_LABELS } from './slides/time.js';

/**
 * Pure: a wrapped story → a compact JSON summary for the Rovo agent (spec 06). Only facts from the
 * story, with item keys and people's names; lists are cut to their first few entries (the full
 * count is always given), so the result stays small enough for the model to read reliably.
 */

/** Longest list of each kind in the summary. */
export const LIST_LIMIT = 5;

/** Why a slide has no data, by slide id (the engine skips a slide without enough data). */
export const SKIPPED_REASONS = {
  delivery: 'The sprint had no items when it was completed.',
  scope: 'Nothing was added or removed mid-sprint.',
  time: 'No item spent time in a board column during the sprint.',
  bottlenecks: 'No item took far longer than the team’s usual time in a column.',
  team: 'Nobody was involved in the sprint’s history.',
  unfinished: 'Every item was finished.',
  velocity: 'Fewer than 3 earlier sprints of a similar length to compare with.',
  quality: 'The project has no Bug issue type.',
};

const METRIC_NAMES = { finished: 'itemsFinished', reviews: 'reviews', bugsFixed: 'bugsFixed', comments: 'commentsOnOthersItems', organizing: 'itemsOrganized' };
const AWARD_MEANING = {
  finisher: 'finished the most items',
  unblocker: 'did the most reviews',
  bugSquasher: 'fixed the most bugs',
  organizer: 'created, planned and assigned the most items',
  helper: 'left the most comments on teammates’ items',
};

/** The first `limit` entries, and how many were left out (only when some were). */
function capped(list, map, limit = LIST_LIMIT) {
  const shown = list.slice(0, limit).map(map);
  return list.length > limit ? { shown, notShown: list.length - limit } : { shown };
}

/**
 * @param {import('./types.js').Story} story
 * @param {{ actions?: { created: Array<{ fromKey: string, key: string, title: string, assigneeId: string | null, dueDate?: string | null, sprintName?: string | null }> },
 *   goals?: Object<string, 'hit' | 'missed'>, sample?: boolean }} [state]
 * @returns {object}
 */
export function agentSummary(story, { actions, goals = {}, sample = false } = {}) {
  const names = new Map(story.sprint.people.map((p) => [p.id, p.name]));
  const nameOf = (id) => (id ? (names.get(id) ?? 'someone') : 'nobody (unassigned)');
  const slide = (id) => story.slides.find((s) => s.id === id) ?? null;
  const created = actions?.created ?? [];
  const createdFor = (key) => created.find((c) => c.fromKey === key)?.key ?? null;
  const wentTo = (went) => (went.kind === 'backlog' ? 'Backlog' : (went.sprintName ?? 'the next sprint'));

  const out = {
    sample,
    sprint: {
      name: story.sprint.name,
      dates: story.sprint.range,
      length: plural(story.sprint.length.value, story.sprint.length.unit.replace(/s$/, '')),
      people: story.sprint.people.map((p) => p.name),
      pointsUsed: story.sprint.points.reliable,
    },
  };

  const overview = slide('overview');
  if (overview) Object.assign(out.sprint, { items: overview.itemCount, goals: overview.goals });

  const d = slide('delivery');
  if (d) {
    out.delivery = {
      finishedPct: d.pct,
      finishedItems: d.finishedItems,
      unfinishedItems: d.unfinishedItems,
      totalItems: d.totalItems,
      verdict: d.verdict,
      ...(d.points && { points: { finished: d.points.finished, total: d.points.total, itemsWithoutPoints: d.points.missingCount } }),
      goals: d.goals.map((goal, i) => ({ goal, answer: goals[i] ?? 'not answered yet' })),
    };
  }

  const s = slide('scope');
  if (s) {
    const item = (i) => ({ key: i.key, title: i.summary, by: i.by ? nameOf(i.by) : 'not recorded', when: i.day.toLowerCase() });
    out.scope = {
      plannedAtStart: s.plannedAtStart,
      addedMidSprint: s.added.length,
      removedMidSprint: s.removed.length,
      inSprintAtEnd: s.atEnd,
      netChangePct: s.netPct,
      added: capped(s.added, (i) => ({ ...item(i), finished: Boolean(i.finished) })),
      removed: capped(s.removed, (i) => ({ ...item(i), wentTo: wentTo(i.went) })),
    };
  }

  const t = slide('time');
  if (t) {
    out.timeSpent = {
      largest: { group: GROUP_LABELS[t.headline.id], pctOfItemTime: t.headline.pct, sameShareAs: (t.headline.tiedWith ?? []).map((id) => GROUP_LABELS[id]) },
      groups: t.groups.map((g) => ({ group: g.label, pctOfItemTime: g.pct })),
      columns: t.columns.map((c) => ({ column: c.name, pctOfItemTime: c.pct })),
    };
  }

  const b = slide('bottlenecks');
  if (b) {
    out.bottlenecks = {
      count: b.all.length,
      shownOnSlide: b.top.map((x) => x.key),
      items: capped(b.all, (x) => ({
        key: x.key,
        title: x.summary,
        assignee: nameOf(x.assigneeId),
        time: `${x.label} ${x.where}`,
        usualTime: x.usualLabel,
        timesTheUsual: x.usualMs > 0 ? Math.round((x.timeMs / x.usualMs) * 10) / 10 : null,
        finished: x.finished,
        actionItem: createdFor(x.key),
      })),
    };
  }

  const team = slide('team');
  if (team) {
    const label = new Map(AWARDS.map((a) => [a.id, a.label]));
    out.team = {
      awards: team.awards.map((a) => ({ award: a.label, person: nameOf(a.personId), meaning: AWARD_MEANING[a.id], value: a.value })),
      people: capped(team.people, (p) => ({
        name: p.name,
        ...Object.fromEntries(Object.entries(METRIC_NAMES).map(([metric, name]) => [name, p.metrics[metric] ?? 0])),
        awards: p.awards.map((id) => label.get(id) ?? id),
      }), 10),
    };
  }

  const u = slide('unfinished');
  if (u) {
    out.unfinished = {
      count: u.count,
      toNextSprint: u.toNext,
      toBacklog: u.toBacklog,
      nextSprint: u.nextSprintName,
      ...(u.points && { points: u.points.total }),
      ...(u.insight && { pattern: u.insight.text }),
      items: capped(u.items, (i) => ({
        key: i.key,
        title: i.summary,
        assignee: nameOf(i.assigneeId),
        stoppedIn: i.stoppedIn,
        wentTo: wentTo(i.went),
        addedMidSprint: i.addedMidSprint,
        alsoABottleneck: i.alsoBottleneck,
      })),
    };
  }

  const v = slide('velocity');
  if (v) {
    out.velocity = {
      thisSprint: v.series[v.series.length - 1].value,
      usual: v.usual,
      differenceFromUsual: v.series[v.series.length - 1].value - v.usual,
      fastestYet: v.record,
      finishedPerSprint: v.series.map((p) => ({ sprint: p.name, finished: p.value })),
      planningTip: v.tip.text,
    };
  }

  const q = slide('quality');
  if (q?.zero) out.quality = { bugsReported: 0 };
  else if (q) {
    out.quality = {
      bugsReported: q.reported,
      bugsFixed: q.fixed,
      bugsOpen: q.open,
      typicalFixTime: q.typicalFixLabel,
      pctOfFinishedThatWereBugFixes: q.bugFixPct,
      previousSprintPct: q.previousPct,
      openBugs: capped(q.openList ?? [], (x) => ({ key: x.key, title: x.summary, priority: x.priority, assignee: nameOf(x.assigneeId) })),
    };
  }

  const sum = slide('summary');
  if (sum) out.summary = { win: sum.win.text, problem: sum.problem?.text ?? null, nextStep: sum.nextStep.text };

  out.actionItems = created.map((c) => ({
    key: c.key,
    fromBottleneck: c.fromKey,
    title: c.title,
    assignee: c.assigneeId ? nameOf(c.assigneeId) : 'unassigned',
    due: c.dueDate ?? null,
    sprint: c.sprintName === undefined ? 'unknown' : (c.sprintName ?? 'Backlog'),
  }));

  const skipped = Object.keys(SKIPPED_REASONS).filter((id) => !slide(id)).map((id) => ({ slide: id, why: SKIPPED_REASONS[id] }));
  if (skipped.length) out.notAvailable = skipped;
  return out;
}
