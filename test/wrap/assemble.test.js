import { describe, it, expect } from 'vitest';
import { assembleInput, usedStatuses } from '../../src/wrap/assemble.js';
import { buildStory } from '../../src/engine/index.js';
import { mergeChangelogPages, normalizeIssues, normalizeSprint, normalizeColumns, statusMap } from '../../src/engine/normalize.js';
import sprintRaw from '../fixtures/jira/sprint.json' with { type: 'json' };
import statusesRaw from '../fixtures/jira/statuses.json' with { type: 'json' };
import boardConfig from '../fixtures/jira/boardConfig.json' with { type: 'json' };
import search from '../fixtures/jira/search.json' with { type: 'json' };
import page1 from '../fixtures/jira/changelogPage1.json' with { type: 'json' };
import page2 from '../fixtures/jira/changelogPage2.json' with { type: 'json' };

const FIELDS = { sprintFieldId: 'customfield_10020', pointsFieldIds: ['customfield_10016'] };
const allStatuses = statusMap(statusesRaw);
const { nextSprint, ...sprint } = normalizeSprint(sprintRaw, null);
const { issues, people } = normalizeIssues(search.issues, mergeChangelogPages([page1, page2]), FIELDS, sprint.completed);

describe('usedStatuses', () => {
  it('keeps only statuses the items pass through', () => {
    expect(Object.keys(usedStatuses(allStatuses, issues)).sort()).toEqual(['10000', '10001', '3']);
  });
});

describe('assembleInput', () => {
  it('builds engine input that the engine turns into a story', () => {
    const read = { boardId: 1, sprint, statuses: usedStatuses(allStatuses, issues), allStatuses, people, issues };
    const trace = {
      columns: normalizeColumns(boardConfig.columnConfig.columns, allStatuses),
      nextSprint: { id: 5, name: 'Sprint 5' },
      pastSprints: [],
      hasBugType: true,
      bugsReported: [],
    };
    const input = assembleInput(read, trace);
    expect(input.sprint.nextSprint).toEqual({ id: 5, name: 'Sprint 5' });
    expect(nextSprint).toBeNull();
    const story = buildStory(input);
    expect(story.sprint).toMatchObject({ id: 4, name: 'Sprint 4' });
    expect(story.slides.find((s) => s.id === 'delivery')).toMatchObject({ finishedItems: 1, totalItems: 2 });
    expect(story.sprint.people.map((p) => p.name).sort()).toEqual(['Ada', 'Jane', 'Tom']);
  });
});
