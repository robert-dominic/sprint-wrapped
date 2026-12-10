import { describe, it, expect } from 'vitest';
import {
  toIso,
  mergeChangelogPages,
  normalizeStatuses,
  statusMap,
  statusesFromIssues,
  normalizeColumns,
  normalizeSprint,
  normalizeIssues,
  normalizeBugs,
  wasEverInSprint,
  categoryAt,
  countAtCompletion,
} from '../../src/engine/normalize.js';
import sprintRaw from '../fixtures/jira/sprint.json' with { type: 'json' };
import statusesRaw from '../fixtures/jira/statuses.json' with { type: 'json' };
import projectStatuses from '../fixtures/jira/projectStatuses.json' with { type: 'json' };
import boardConfig from '../fixtures/jira/boardConfig.json' with { type: 'json' };
import search from '../fixtures/jira/search.json' with { type: 'json' };
import page1 from '../fixtures/jira/changelogPage1.json' with { type: 'json' };
import page2 from '../fixtures/jira/changelogPage2.json' with { type: 'json' };
import bugs from '../fixtures/jira/bugs.json' with { type: 'json' };
import bugChangelogs from '../fixtures/jira/bugChangelogs.json' with { type: 'json' };

const FIELDS = { sprintFieldId: 'customfield_10020', pointsFieldIds: ['customfield_10016'] };
const COMPLETED = '2026-12-06T17:00:00.000Z';
const changelogs = mergeChangelogPages([page1, page2]);
const statuses = statusMap(statusesRaw);
const { issues, people } = normalizeIssues(search.issues, changelogs, FIELDS, COMPLETED);
const byKey = Object.fromEntries(issues.map((i) => [i.key, i]));

describe('toIso', () => {
  it('reads Jira offsets, epoch seconds and epoch ms', () => {
    expect(toIso('2026-11-23T19:00:00.000+1000')).toBe('2026-11-23T09:00:00.000Z');
    expect(toIso(1795420800)).toBe('2026-11-23T08:00:00.000Z');
    expect(toIso(1795420800000)).toBe('2026-11-23T08:00:00.000Z');
  });
});

describe('mergeChangelogPages', () => {
  it('merges one issue split across pages, drops duplicates and sorts oldest first', () => {
    expect(changelogs['10001'].map((h) => h.id)).toEqual(['101', '102', '103', '104', '105']);
  });
});

describe('statuses and columns', () => {
  it('maps status categories', () => {
    expect(statuses).toMatchObject({ 10000: { name: 'To Do', category: 'todo' }, 3: { category: 'inprogress' }, 10001: { category: 'done' } });
    expect(statusesFromIssues(search.issues)['10001']).toEqual({ name: 'Done', category: 'done' });
  });

  it('finds a Bug type in the project statuses', () => {
    expect(normalizeStatuses(projectStatuses).hasBugType).toBe(true);
    expect(normalizeStatuses(projectStatuses.filter((t) => t.name !== 'Bug')).hasBugType).toBe(false);
  });

  it('turns board columns into engine columns, dropping empty ones', () => {
    expect(normalizeColumns(boardConfig.columnConfig.columns, statuses)).toEqual([
      { name: 'To Do', statusIds: ['10000'], category: 'todo' },
      { name: 'In Progress', statusIds: ['3'], category: 'inprogress' },
      { name: 'In Review', statusIds: ['10002'], category: 'inprogress' },
      { name: 'Done', statusIds: ['10001'], category: 'done' },
    ]);
  });

  it('gives a mixed column the in-progress category', () => {
    expect(normalizeColumns([{ name: 'Mixed', statuses: [{ id: '10000' }, { id: '10001' }] }], statuses)[0].category).toBe('inprogress');
  });
});

describe('normalizeSprint', () => {
  it('keeps name, goal and dates', () => {
    expect(normalizeSprint(sprintRaw, { id: 5, name: 'Sprint 5' })).toEqual({
      id: 4,
      name: 'Sprint 4',
      goal: 'Ship login\nFix payments',
      start: '2026-11-23T09:00:00.000Z',
      completed: COMPLETED,
      plannedEnd: '2026-12-07T09:00:00.000Z',
      nextSprint: { id: 5, name: 'Sprint 5' },
    });
  });
});

describe('normalizeIssues', () => {
  it('reads status history and the first status from it', () => {
    const issue = byKey['SCRUM-1'];
    expect(issue.initialStatus).toBe('10000');
    expect(issue.statusHistory).toEqual([
      { at: '2026-11-24T09:00:00.000Z', from: '10000', to: '3', by: 'u1' },
      { at: '2026-11-25T09:00:00.000Z', from: '3', to: '10001', by: 'u2' },
    ]);
  });

  it('uses the current status when it never changed', () => {
    expect(byKey['SCRUM-3'].initialStatus).toBe('10000');
    expect(byKey['SCRUM-3'].statusHistory).toEqual([]);
  });

  it('reads sprint history as id lists', () => {
    expect(byKey['SCRUM-1'].sprintHistory).toEqual([
      { at: '2026-11-23T08:00:00.000Z', sprintIdsBefore: [], sprintIdsAfter: ['4'], by: 'u1' },
    ]);
  });

  it('reads assignee history and takes the assignee at completion', () => {
    const issue = byKey['SCRUM-1'];
    expect(issue.assigneeHistory).toEqual([
      { at: '2026-11-24T09:00:00.000Z', from: null, to: 'u1', by: 'u1' },
      { at: '2026-11-26T09:00:00.000Z', from: 'u1', to: 'u2', by: 'u2' },
      { at: '2026-12-08T09:00:00.000Z', from: 'u2', to: null, by: null },
    ]);
    expect(issue.assigneeId).toBe('u2');
  });

  it('reads points now and their history from the display strings', () => {
    expect(byKey['SCRUM-1'].points).toBe(5);
    expect(byKey['SCRUM-1'].pointsHistory).toEqual([{ at: '2026-11-24T09:00:00.000Z', from: 3, to: 5 }]);
    expect(byKey['SCRUM-3'].points).toBeNull();
  });

  it('marks sub-tasks and bugs', () => {
    expect(byKey['SCRUM-2'].isSubtask).toBe(true);
    expect(byKey['SCRUM-3']).toMatchObject({ isBug: true, isSubtask: false, type: 'Bug' });
  });

  it('keeps comments, with no person for an author-less (automation) comment', () => {
    expect(byKey['SCRUM-1'].comments).toEqual([
      { at: '2026-11-24T12:00:00.000Z', by: 'u3' },
      { at: '2026-11-25T12:00:00.000Z', by: null },
    ]);
  });

  it('collects people, marking app accounts', () => {
    expect(Object.keys(people).sort()).toEqual(['bot1', 'u1', 'u2', 'u3']);
    expect(people.u2).toEqual({ name: 'Tom', avatarUrl: 'https://avatar/u2', isApp: false });
    expect(people.bot1.isApp).toBe(true);
  });
});

describe('normalizeBugs', () => {
  it('keeps bugs created in the window, with when they reached Done', () => {
    const result = normalizeBugs(bugs.issues, mergeChangelogPages([bugChangelogs]), statuses, sprintRaw.startDate, COMPLETED);
    expect(result).toEqual([
      { key: 'SCRUM-3', summary: 'Crash on save', created: '2026-11-24T08:00:00.000Z', doneAt: '2026-11-26T08:00:00.000Z', priority: 'High', assigneeId: 'u3' },
      { key: 'SCRUM-8', summary: 'Typo', created: '2026-11-30T08:00:00.000Z', doneAt: '2026-11-30T08:00:00.000Z', priority: null, assigneeId: null },
    ]);
  });
});

describe('completion-time helpers', () => {
  it('wasEverInSprint reads the Sprint field history', () => {
    expect(wasEverInSprint(changelogs['10001'], 'customfield_10020', 4)).toBe(true);
    expect(wasEverInSprint(changelogs['10001'], 'customfield_10020', 5)).toBe(false);
    expect(wasEverInSprint([{ items: [{ fieldId: 'customfield_10020', from: '3, 4', to: '3' }] }], 'customfield_10020', 4)).toBe(true);
  });

  it('categoryAt replays status changes to a moment', () => {
    expect(categoryAt('10001', changelogs['10001'], '2026-11-24T10:00:00.000Z', statuses)).toBe('inprogress');
    expect(categoryAt('10001', changelogs['10001'], COMPLETED, statuses)).toBe('done');
    expect(categoryAt('10000', [], COMPLETED, statuses)).toBe('todo');
  });

  it('countAtCompletion counts Done at completion and the bug share', () => {
    const reopened = {
      id: '9', fields: { status: { id: '3', statusCategory: { key: 'indeterminate' } }, issuetype: { name: 'Bug' } },
    };
    const logs = { ...changelogs, 9: [{ id: 'x', created: '2026-12-10T09:00:00.000+0000', items: [{ fieldId: 'status', from: '10001', to: '3' }] }] };
    const result = countAtCompletion([search.issues[0], search.issues[2], reopened], logs, COMPLETED, statuses);
    expect(result).toEqual({ done: 2, total: 3, bugFixShare: 0.5 });
  });
});
