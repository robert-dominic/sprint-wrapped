import { describe, it, expect } from 'vitest';
import { jqlDay, sprintItemsJql, sprintCountJql, removedCandidatesJql, bugsInWindowJql, keysJql, openItemsJql } from '../../src/jira/jql.js';

describe('JQL builders', () => {
  it('jqlDay gives the UTC calendar day, shifted', () => {
    expect(jqlDay('2026-11-23T09:00:00.000+10:00')).toBe('2026-11-22');
    expect(jqlDay('2026-11-23T09:00:00.000Z', -1)).toBe('2026-11-22');
    expect(jqlDay('2026-12-31T23:00:00.000Z', 2)).toBe('2027-01-02');
  });

  it('sprint queries only take numeric ids', () => {
    expect(sprintItemsJql('12')).toBe('sprint = 12 ORDER BY key');
    expect(sprintCountJql(12)).toBe('sprint = 12 AND issuetype not in subTaskIssueTypes()');
    expect(sprintCountJql('12 OR 1=1')).toBe('sprint = NaN AND issuetype not in subTaskIssueTypes()');
  });

  it('finds removed-item candidates from the day before the start', () => {
    expect(removedCandidatesJql('SCRUM', 4, '2026-11-23T09:00:00.000Z')).toBe(
      'project = "SCRUM" AND updated >= "2026-11-22" AND (sprint is EMPTY OR sprint not in (4)) ORDER BY key'
    );
  });

  it('finds bugs created around the window', () => {
    expect(bugsInWindowJql('SCRUM', '2026-11-23T09:00:00.000Z', '2026-12-06T17:00:00.000Z')).toBe(
      'project = "SCRUM" AND issuetype = Bug AND created >= "2026-11-22" AND created < "2026-12-08" ORDER BY created'
    );
  });

  it('finds unfinished items in a sprint', () => {
    expect(openItemsJql(5)).toBe('sprint = 5 AND statusCategory != Done AND issuetype not in subTaskIssueTypes()');
  });

  it('quotes keys and escapes quotes', () => {
    expect(keysJql(['A-1', 'B"2'])).toBe('key in ("A-1", "B\\"2") ORDER BY key');
  });
});
