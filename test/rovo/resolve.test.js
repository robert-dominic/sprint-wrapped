import { describe, it, expect } from 'vitest';
import {
  projectKeyFrom, isSampleQuery, isLatestQuery, resolveSprint, pickBottleneck, pickAssignee, failureMessage,
  isProjectNotFound, missingProjectMessage, sampleResult, sampleForMissingProject, SAMPLE_ASKED, SAMPLE_NO_PROJECT, SAMPLE_NO_SPRINTS, SAMPLE_KEYS,
} from '../../src/rovo/resolve.js';

const sprints = [
  { id: 7, name: 'SCRUM Sprint 3', state: 'active', start: '2026-12-14T09:00:00Z', completed: null },
  { id: 6, name: 'SCRUM Sprint 1', state: 'closed', start: '2026-12-01T09:00:00Z', completed: '2026-12-12T17:00:00Z' },
  { id: 5, name: 'SCRUM Sprint 2', state: 'closed', start: '2026-11-17T09:00:00Z', completed: '2026-11-30T17:00:00Z' },
  { id: 2, name: 'SCRUM Sprint 1', state: 'closed', start: '2026-01-05T09:00:00Z', completed: '2026-01-05T09:30:00Z' },
];

describe('projectKeyFrom', () => {
  it('prefers the Jira context Rovo passes, then the input, upper-cased', () => {
    expect(projectKeyFrom({ projectKey: 'other', context: { jira: { projectKey: 'SCRUM' } } })).toBe('SCRUM');
    expect(projectKeyFrom({ projectKey: ' scrum ' })).toBe('SCRUM');
    expect(projectKeyFrom({})).toBeNull();
    expect(projectKeyFrom({ projectKey: 'not a key!' })).toBeNull();
  });
});

describe('resolveSprint', () => {
  it('the last sprint: the most recently completed one (not the active one)', () => {
    for (const q of [undefined, '', 'last', 'the last sprint', 'Latest']) {
      expect(resolveSprint(q, sprints)).toEqual({ kind: 'sprint', sprint: sprints[1] });
    }
    expect(isLatestQuery('previous sprint')).toBe(true);
  });

  it('falls back to the sample, saying so, when the project has no finished sprints', () => {
    expect(resolveSprint('last', [])).toEqual({ kind: 'sample', framing: SAMPLE_NO_SPRINTS });
    expect(resolveSprint(undefined, null)).toEqual({ kind: 'sample', framing: SAMPLE_NO_SPRINTS });
    expect(resolveSprint('', [sprints[0]])).toEqual({ kind: 'sample', framing: SAMPLE_NO_SPRINTS });
  });

  it('the sample, by name', () => {
    expect(resolveSprint('sample', sprints)).toEqual({ kind: 'sample', framing: SAMPLE_ASKED });
    expect(resolveSprint('The sample sprint', null)).toEqual({ kind: 'sample', framing: SAMPLE_ASKED });
    expect(isSampleQuery('Sample')).toBe(true);
  });

  it('by id, by name ignoring case, and by a unique part of the name', () => {
    expect(resolveSprint('5', sprints)).toEqual({ kind: 'sprint', sprint: sprints[2] });
    expect(resolveSprint('scrum sprint 2', sprints)).toEqual({ kind: 'sprint', sprint: sprints[2] });
    expect(resolveSprint('Sprint 2', sprints)).toEqual({ kind: 'sprint', sprint: sprints[2] });
  });

  it('two sprints with one name: the most recent, with a note', () => {
    const pick = resolveSprint('SCRUM Sprint 1', sprints);
    expect(pick.kind).toBe('sprint');
    expect(pick.sprint.id).toBe(6);
    expect(pick.note).toBe('There are 2 sprints named "SCRUM Sprint 1"; this is the most recent one (6).');
  });

  it('asks which one when a partial name matches several sprints', () => {
    expect(resolveSprint('SCRUM', sprints)).toEqual({ kind: 'error', error: '"SCRUM" matches more than one sprint: SCRUM Sprint 3, SCRUM Sprint 1, SCRUM Sprint 2, SCRUM Sprint 1. Which one?' });
  });

  it('a sprint still in progress has no story yet', () => {
    expect(resolveSprint('SCRUM Sprint 3', sprints)).toEqual({ kind: 'error', error: 'SCRUM Sprint 3 is still in progress; its story is ready once the sprint is completed.' });
  });

  it('not found: says so and lists the sprints there are', () => {
    expect(resolveSprint('Sprint 99', sprints)).toEqual({
      kind: 'error',
      error: 'There\'s no sprint called "Sprint 99". Sprints in this project: SCRUM Sprint 3, SCRUM Sprint 1, SCRUM Sprint 2, SCRUM Sprint 1.',
    });
    expect(resolveSprint('Sprint 99', null).error).toBe('There\'s no sprint called "Sprint 99". This project has no sprints; the sample sprint ("sample") is available.');
  });
});

describe('pickBottleneck', () => {
  const story = { slides: [{ id: 'bottlenecks', top: [{ key: 'A-7' }, { key: 'A-9' }], all: [{ key: 'A-7' }, { key: 'A-9' }, { key: 'A-21' }] }] };
  it('the key the user gave (any bottleneck), else the worst one shown', () => {
    expect(pickBottleneck(story, 'a-21')).toEqual({ key: 'A-21' });
    expect(pickBottleneck(story, '')).toEqual({ key: 'A-7' });
    expect(pickBottleneck(story, undefined)).toEqual({ key: 'A-7' });
    expect(pickBottleneck(story, 'A-1')).toBeNull();
    expect(pickBottleneck({ slides: [] }, undefined)).toBeNull();
  });
});

describe('pickAssignee', () => {
  const people = [{ id: 'u1', name: 'Robert Dominic' }, { id: 'u2', name: 'Ada Lovelace' }, { id: 'u3', name: 'Ada King' }];
  it('by account id, full name, first name or a unique part; nobody asked → unassigned', () => {
    expect(pickAssignee({ accountId: 'u1' }, people)).toEqual({ ok: true, accountId: 'u1' });
    expect(pickAssignee({ assigneeName: 'robert dominic' }, people)).toEqual({ ok: true, accountId: 'u1' });
    expect(pickAssignee({ assigneeName: 'Robert' }, people)).toEqual({ ok: true, accountId: 'u1' });
    expect(pickAssignee({ assigneeName: 'Lovelace' }, people)).toEqual({ ok: true, accountId: 'u2' });
    expect(pickAssignee({}, people)).toEqual({ ok: true, accountId: null });
    expect(pickAssignee({ assigneeName: 'unassigned' }, people)).toEqual({ ok: true, accountId: null });
  });
  it('says who it could be, or that the person isn\'t in the sprint', () => {
    expect(pickAssignee({ assigneeName: 'Ada' }, people)).toEqual({ ok: false, error: '“Ada” could be Ada Lovelace or Ada King. Which one?' });
    expect(pickAssignee({ assigneeName: 'Zed' }, people)).toEqual({ ok: false, error: '“Zed” isn’t one of the people in this sprint (Robert Dominic, Ada Lovelace, Ada King).' });
    expect(pickAssignee({ accountId: 'x' }, people)).toEqual({ ok: false, error: 'That person isn’t one of the people in this sprint.' });
  });
});

describe('failureMessage', () => {
  it('turns a failed Jira call into a message the agent can relay', () => {
    expect(failureMessage('Jira request failed (404)', 'ABC')).toBe("Jira couldn't find project ABC, or you don't have access to it. Check the project key.");
    expect(failureMessage('Jira request failed (401)', 'ABC')).toBe('Your Jira session has expired. Reload the page and try again.');
    expect(failureMessage('Jira request failed (429)', null)).toBe('Jira is busy. Wait a moment and try again.');
    expect(failureMessage('boom', null)).toBe("Jira didn't answer as expected, so I couldn't finish this. Try again in a moment.");
  });
});

describe('isProjectNotFound', () => {
  const failed = (status, jiraMessage) => Object.assign(new Error(`Jira request failed (${status})`), { status, jiraMessage });
  it('a 400 saying the project could not be found, or a 404', () => {
    expect(isProjectNotFound(failed(400, `{"errorMessages":["No project could be found with key 'SCRUM'."]}`))).toBe(true);
    expect(isProjectNotFound(failed(404, ''))).toBe(true);
    expect(isProjectNotFound(new Error('Jira request failed (404)'))).toBe(true);
  });
  it('not other failures', () => {
    expect(isProjectNotFound(failed(400, '{"errorMessages":["The JQL query is invalid."]}'))).toBe(false);
    expect(isProjectNotFound(failed(500, 'No project could be found'))).toBe(false);
    expect(isProjectNotFound(new TypeError('boom'))).toBe(false);
    expect(isProjectNotFound(undefined)).toBe(false);
  });
});

describe('missingProjectMessage', () => {
  it('names the missing project and lists the ones there are, if any', () => {
    expect(missingProjectMessage('SCRUM', [{ key: 'KAN', name: 'Kanban demo' }])).toBe("There's no project SCRUM on this site. Projects on this site: KAN (Kanban demo).");
    expect(missingProjectMessage('SCRUM', [])).toBe("There's no project SCRUM on this site.");
    expect(missingProjectMessage('SCRUM', null)).toBe("There's no project SCRUM on this site.");
  });
});

describe('sample framing', () => {
  const framings = [SAMPLE_ASKED, SAMPLE_NO_PROJECT, SAMPLE_NO_SPRINTS, sampleForMissingProject('ABC')];

  it('every note starts with "SAMPLE DATA:" and every sayFirst says the answer uses the sample', () => {
    for (const f of framings) {
      expect(f.note.startsWith('SAMPLE DATA: ')).toBe(true);
      expect(f.sayFirst).toMatch(/^Using the sample sprint\b.*:$/);
    }
    expect(SAMPLE_NO_SPRINTS.sayFirst).toBe('Using the sample sprint, since this project has no finished sprints:');
    expect(sampleForMissingProject('ABC').sayFirst).toBe("Using the sample sprint, since there's no project ABC on this site:");
  });

  it('a sample result leads with the note, then what to say first and how to write keys', () => {
    const result = sampleResult(SAMPLE_NO_SPRINTS, { sprint: { name: 'Sprint 4' }, sample: true });
    expect(Object.keys(result).slice(0, 3)).toEqual(['note', 'sayFirst', 'itemKeys']);
    expect(result).toMatchObject({ note: SAMPLE_NO_SPRINTS.note, sayFirst: SAMPLE_NO_SPRINTS.sayFirst, itemKeys: SAMPLE_KEYS, sample: true, sprint: { name: 'Sprint 4' } });
    expect(SAMPLE_KEYS).toMatch(/plain text, not links/);
  });
});
