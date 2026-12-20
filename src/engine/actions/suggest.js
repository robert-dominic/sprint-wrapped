import { round1 } from '../util/stats.js';
import { inColumn } from '../util/labels.js';

/** Jira's limit for a work item summary. */
export const MAX_TITLE = 255;

const OPENERS = {
  review: (b) => `Unblock reviews: ${b.key} waited ${b.label} in review`,
  waiting: (b) => `Start work sooner: ${b.key} waited ${b.label} before it started`,
  working: (b) => `Unstick work: ${b.key} spent ${b.label} ${inColumn(b.column)}`,
};

const NEXT_STEPS = {
  review: 'Find out why the review took so long (no reviewer free, too big to review, unclear what to check) and change how reviews are picked up.',
  waiting: 'Find out why it waited to start (blocked, unclear, too many items started at once) and fix that before the next sprint.',
  working: 'Find out what slowed the work down (blockers, unclear scope, too big for one item) and fix the cause.',
};

/**
 * Prefilled title and description for an action item on a bottleneck. Plain text, real numbers.
 * @param {import('../types.js').Bottleneck} bottleneck
 * @param {import('../types.js').Story} story
 * @returns {{ title: string, description: string }}
 */
export function suggestActionItem(bottleneck, story) {
  const group = OPENERS[bottleneck.group] ? bottleneck.group : 'working';
  const title = OPENERS[group](bottleneck).slice(0, MAX_TITLE);
  const times = bottleneck.usualMs > 0 ? round1(bottleneck.timeMs / bottleneck.usualMs) : null;
  const usual = group === 'waiting' ? `Most items started within about ${bottleneck.usualLabel}` : `The usual time there was ${bottleneck.usualLabel}`;
  const comparison = times ? `${usual}, so it took ${times}× as long.` : `${usual}.`;
  const what = group === 'waiting' ? `waited ${bottleneck.label} before it started` : `spent ${bottleneck.label} ${inColumn(bottleneck.column)}`;
  const description = [
    `${bottleneck.key} "${bottleneck.summary}" ${what} during ${story.sprint.name} (${story.sprint.range}). ${comparison}`,
    NEXT_STEPS[group],
    `Created from Sprint Wrapped.`,
  ].join('\n\n');
  return { title, description };
}
