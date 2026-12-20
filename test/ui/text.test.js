import { describe, it, expect } from 'vitest';
import {
  meta, signedCount, scopeSentence, unfinishedSubtitle, unfinishedMeta, addedMeta, removedMeta, actionMeta,
  actionSprintTag, actionsLine, points, scopeTitle, goalQuestion, deliveryLine, timeLine, usualLine, wentMeta,
  unfinishedPanelMeta, loadInNext, metricLabel, priorityTone, bugShareCaption, summaryCopy, AWARD_TIPS, METRIC_TIPS,
} from '../../static/app/src/slides/text.js';

const nameOf = (id) => ({ rd: 'Robert Dominic', kofi: 'Kofi' })[id] ?? 'Unassigned';

describe('meta', () => {
  it('joins parts with " · " and skips empty ones', () => {
    expect(meta(['SCRUM-3', null, 'Robert Dominic', false, '', '5 pts'])).toBe('SCRUM-3 · Robert Dominic · 5 pts');
  });
});

describe('signedCount', () => {
  it('shows zero as a plain "0", never "−0" or "+0"', () => {
    expect(signedCount(0, '−')).toEqual({ text: '0', zero: true });
    expect(signedCount(0, '+')).toEqual({ text: '0', zero: true });
  });
  it('signs other counts', () => {
    expect(signedCount(4, '+')).toEqual({ text: '+4', zero: false });
    expect(signedCount(2, '−')).toEqual({ text: '−2', zero: false });
  });
});

describe('scopeSentence', () => {
  it('drops a zero part', () => {
    expect(scopeSentence(25, 1, 0)).toBe('The plan grew by 25% mid-sprint: 1 item added.');
    expect(scopeSentence(-50, 0, 2)).toBe('The plan shrank by 50% mid-sprint: 2 items removed.');
  });
  it('keeps both parts when both happened', () => {
    expect(scopeSentence(10, 4, 2)).toBe('The plan grew by 10% mid-sprint: 4 items added and 2 removed.');
  });
  it('says so when nothing changed', () => {
    expect(scopeSentence(0, 0, 0)).toBe("The plan didn't change mid-sprint.");
  });
  it('handles an empty plan and an even swap', () => {
    expect(scopeSentence(null, 3, 0)).toBe('Nothing was planned at the start: 3 items added.');
    expect(scopeSentence(0, 1, 1)).toBe('The plan ended the same size it started: 1 item added and 1 removed.');
  });
});

describe('unfinishedSubtitle', () => {
  it('leads with where items went; points are a detail', () => {
    expect(unfinishedSubtitle({ count: 2, toNext: 0, toBacklog: 2, points: { total: 13 } })).toBe('Both went to the Backlog · 13 points');
  });
  it('one item, no points', () => {
    expect(unfinishedSubtitle({ count: 1, toNext: 1, toBacklog: 0, nextSprintName: 'Sprint 5', points: null })).toBe('It went to Sprint 5');
  });
  it('mixed destinations', () => {
    expect(unfinishedSubtitle({ count: 4, toNext: 3, toBacklog: 1, nextSprintName: 'Sprint 5', points: { total: 11 } })).toBe(
      '3 went to Sprint 5, 1 to the Backlog · 11 points',
    );
  });
  it('many to the same place; zero points left out', () => {
    expect(unfinishedSubtitle({ count: 5, toNext: 5, toBacklog: 0, nextSprintName: null, points: { total: 0 } })).toBe('All 5 went to the next sprint');
  });
});

describe('row and panel meta', () => {
  it('unfinished row on one short line', () => {
    expect(unfinishedMeta({ key: 'SCRUM-3', points: 5 }, 'Robert Dominic', { pointsReliable: true })).toBe('SCRUM-3 · Robert Dominic · 5 pts');
    expect(unfinishedMeta({ key: 'SCRUM-3', points: 5 }, 'Robert Dominic', { pointsReliable: false })).toBe('SCRUM-3 · Robert Dominic');
    expect(unfinishedMeta({ key: 'SCRUM-3', points: null }, 'Kofi', { reassigned: true, pointsReliable: true })).toBe('SCRUM-3 · Kofi (reassigned)');
    expect(points(1)).toBe('1 pt');
  });
  it('added and removed items', () => {
    expect(addedMeta({ by: 'rd', day: 'Minute 8', finished: true }, nameOf)).toBe('Added by Robert Dominic · minute 8 · finished');
    expect(addedMeta({ by: 'kofi', day: 'Day 11', finished: false }, nameOf)).toBe('Added by Kofi · day 11 · unfinished');
    expect(removedMeta({ by: 'kofi', day: 'Day 1', went: { kind: 'backlog' } }, nameOf)).toBe('Removed by Kofi · day 1 · → Backlog');
    expect(removedMeta({ by: 'kofi', day: 'Day 1', went: { kind: 'next', sprintName: 'Sprint 5' } }, nameOf)).toBe('Removed by Kofi · day 1 · → Sprint 5');
    expect(removedMeta({ by: null, day: 'Day 3', went: { kind: 'backlog' } }, nameOf)).toBe('Removed · day 3 · → Backlog');
  });
  it('action items', () => {
    expect(actionMeta({ fromKey: 'SCRUM-3', assigneeId: 'rd' }, nameOf, 'Dec 11')).toBe('from SCRUM-3 · Robert Dominic · due Dec 11');
    expect(actionMeta({ fromKey: 'SCRUM-3', assigneeId: null }, nameOf, null)).toBe('from SCRUM-3 · Unassigned');
  });
});

describe('actionSprintTag', () => {
  it('names the sprint, says Backlog for null, and shows nothing while unknown', () => {
    expect(actionSprintTag({ sprintName: 'SCRUM Sprint 2' })).toBe('SCRUM Sprint 2');
    expect(actionSprintTag({ sprintName: null })).toBe('Backlog');
    expect(actionSprintTag({})).toBeNull();
  });
});

describe('actionsLine', () => {
  it('lists the keys; the link follows', () => {
    expect(actionsLine([{ key: 'SCRUM-6' }])).toBe('1 action item created: SCRUM-6');
    expect(actionsLine([])).toBe('No action items created yet');
  });
});

describe('team words', () => {
  it('agree with the number', async () => {
    const { metricLabel } = await import('../../static/app/src/slides/text.js');
    expect(metricLabel('finished', 1)).toBe('item finished');
    expect(metricLabel('finished', 5)).toBe('items finished');
    expect(metricLabel('reviews', 1)).toBe('review');
    expect(metricLabel('bugsFixed', 0)).toBe('bugs fixed');
    expect(metricLabel('comments', 1)).toBe('comment on others’ work');
  });
  it('a team of one has no strengths to compare', async () => {
    const { teamSubtitle } = await import('../../static/app/src/slides/text.js');
    expect(teamSubtitle(1, 1)).toBe('1 person');
    expect(teamSubtitle(5, 5)).toBe('5 people · 5 different strengths');
    expect(teamSubtitle(3, 1)).toBe('3 people');
  });
});

describe('mid-sprint wording', () => {
  it('titles the scope slide by what happened to the plan', () => {
    expect(scopeTitle(10, 14)).toBe('The plan grew mid-sprint');
    expect(scopeTitle(10, 8)).toBe('The plan shrank mid-sprint');
    expect(scopeTitle(10, 10)).toBe('The plan changed mid-sprint');
  });
});

describe('delivery wording', () => {
  it('asks about one goal or several', () => {
    expect(goalQuestion(1)).toBe('Did we hit our goal?');
    expect(goalQuestion(2)).toBe('Did we hit our goals?');
  });
  it('joins the verdict and points with " · ", ending with a full stop', () => {
    expect(deliveryLine('Solid delivery', null)).toBe('Solid delivery.');
    expect(deliveryLine('Solid delivery', { finished: 41, total: 52, missingCount: 0 })).toBe('Solid delivery · 41 of 52 points finished.');
    expect(deliveryLine('Solid delivery', { finished: 41, total: 52, missingCount: 2 })).toBe('Solid delivery · 41 of 52 points finished · 2 items had no points.');
    expect(deliveryLine('A tough sprint', { finished: 1, total: 1, missingCount: 1 })).toBe('A tough sprint · 1 of 1 point finished · 1 item had no points.');
  });
});

describe('time wording', () => {
  it('reads the line under the big number by group', () => {
    expect(timeLine({ id: 'review', tiedWith: [] })).toBe('of the time, work was waiting for review');
    expect(timeLine({ id: 'waiting', tiedWith: [] })).toBe('of the time, work was waiting to start');
    expect(timeLine({ id: 'working' })).toBe('of the time went into active work');
  });
  it('says so on a tie', () => {
    expect(timeLine({ id: 'working', tiedWith: ['review'] })).toBe('of the time went into active work, and the same to waiting for review');
    expect(timeLine({ id: 'waiting', tiedWith: ['working'] })).toBe('of the time, work was waiting to start, and the same to active work');
  });
});

describe('bottleneck wording', () => {
  it('never says "in to do"', () => {
    expect(usualLine({ group: 'waiting', usualLabel: '0.5 days', where: 'before it started' })).toBe('Most items started within about 0.5 days');
    expect(usualLine({ group: 'review', usualLabel: '1 day', where: 'in review' })).toBe('Most items spent about 1 day in review');
  });
});

describe('destinations', () => {
  it('chips, tags and panel meta use an arrow', () => {
    expect(wentMeta({ kind: 'next', sprintName: 'Sprint 5' })).toBe('→ Sprint 5');
    expect(wentMeta({ kind: 'backlog' })).toBe('→ Backlog');
    expect(unfinishedPanelMeta({ points: 5, went: { kind: 'next', sprintName: 'Sprint 5' } }, 'Kofi', { reassigned: true, pointsReliable: true })).toBe('Kofi (reassigned) · 5 pts · → Sprint 5');
    expect(unfinishedPanelMeta({ points: null, went: { kind: 'backlog' } }, 'Ada')).toBe('Ada · → Backlog');
  });
  it('sentences say "the Backlog"', () => {
    expect(unfinishedSubtitle({ count: 1, toNext: 0, toBacklog: 1, points: null })).toBe('It went to the Backlog');
  });
});

describe('reassign list', () => {
  it('shows each person’s load in the next sprint', () => {
    const next = { name: 'Sprint 5' };
    expect(loadInNext(1, next)).toBe('1 item in Sprint 5');
    expect(loadInNext(3, next)).toBe('3 items in Sprint 5');
    expect(loadInNext(0, next)).toBe('nothing in Sprint 5 yet');
    expect(loadInNext(2, null)).toBeNull();
  });
});

describe('team words, renamed', () => {
  it('says "organized", and every award and number has a one-line tip', () => {
    expect(metricLabel('organizing', 1)).toBe('item organized');
    expect(metricLabel('organizing', 4)).toBe('items organized');
    expect(Object.keys(AWARD_TIPS)).toEqual(['finisher', 'unblocker', 'bugSquasher', 'organizer', 'helper']);
    expect(Object.keys(METRIC_TIPS)).toEqual(['finished', 'reviews', 'bugsFixed', 'comments', 'organizing']);
    for (const tip of [...Object.values(AWARD_TIPS), ...Object.values(METRIC_TIPS)]) {
      expect(tip).not.toMatch(/\n/);
      expect(tip.endsWith('.')).toBe(true);
    }
    expect(AWARD_TIPS.helper).toBe('Left the most comments on teammates’ items.');
  });
});

describe('quality wording', () => {
  it('tones priorities: Highest coral, High yellow, the rest grey', () => {
    expect(priorityTone('Highest')).toBe('coral');
    expect(priorityTone('High')).toBe('yellow');
    expect(priorityTone('Medium')).toBe('grey');
    expect(priorityTone(null)).toBe('grey');
  });
  it('captions the bug share, with last sprint when known', () => {
    expect(bugShareCaption(15)).toBe('of finished items · last sprint 15%');
    expect(bugShareCaption(null)).toBe('of finished items');
    expect(bugShareCaption(0)).toBe('of finished items · last sprint 0%');
  });
});

describe('summaryCopy', () => {
  const sprint = { name: 'Sprint 4', range: 'Nov 23 to Dec 6' };
  const lines = [['Win', 'A new record.'], ['Next step', 'Keep the same plan size.']];
  const dateOf = (d) => (d === '2026-12-13' ? 'Dec 13' : null);
  const names = (id) => ({ ada: 'Ada' })[id] ?? 'Someone';

  it('adds delivery, action items and the sign-off', () => {
    const text = summaryCopy({
      sprint,
      delivery: { finishedItems: 18, totalItems: 22, pct: 82 },
      lines,
      created: [{ key: 'SCRUM-31', assigneeId: 'ada', dueDate: '2026-12-13' }, { key: 'SCRUM-32', assigneeId: null, dueDate: null }],
      nameOf: names,
      dateOf,
    });
    expect(text).toBe(
      [
        'Sprint 4 (Nov 23 to Dec 6)',
        'Delivered: 18 of 22 items (82%)',
        'Win: A new record.',
        'Next step: Keep the same plan size.',
        'Action items: SCRUM-31 (Ada, due Dec 13), SCRUM-32 (Unassigned)',
        'Made with Sprint Wrapped',
      ].join('\n'),
    );
  });

  it('leaves out lines with nothing to say', () => {
    const text = summaryCopy({ sprint, delivery: null, lines, created: [], nameOf: names, dateOf });
    expect(text).toBe(['Sprint 4 (Nov 23 to Dec 6)', 'Win: A new record.', 'Next step: Keep the same plan size.', 'Made with Sprint Wrapped'].join('\n'));
  });

  it('agrees with one item', () => {
    expect(summaryCopy({ sprint, delivery: { finishedItems: 1, totalItems: 1, pct: 100 }, lines: [], created: [], nameOf: names, dateOf })).toContain('Delivered: 1 of 1 item (100%)');
  });
});
