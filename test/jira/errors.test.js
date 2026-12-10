import { describe, it, expect } from 'vitest';
import { humanMessage, jiraText, ActionError } from '../../src/jira/errors.js';

describe('humanMessage', () => {
  it('explains permission, session and missing items per action', () => {
    expect(humanMessage('assign', 403, '')).toBe("You don't have permission to assign work items in this project.");
    expect(humanMessage('create', 401, '')).toBe('Your Jira session has expired. Reload the page and try again.');
    expect(humanMessage('comment', 404, '')).toBe("Jira couldn't find this work item. It may have been deleted or moved.");
  });

  it("quotes Jira's reason for a 400", () => {
    const body = JSON.stringify({ errorMessages: [], errors: { duedate: 'Field cannot be set.' } });
    expect(humanMessage('create', 400, body)).toBe("Jira didn't accept this: Field cannot be set.");
    expect(humanMessage('create', 400, '')).toBe("Jira didn't accept this. Check the fields and try again.");
  });

  it('handles rate limits and other errors', () => {
    expect(humanMessage('link', 429, '')).toBe('Jira is busy. Wait a moment and try again.');
    expect(humanMessage('sprint', 500, '')).toBe("Jira couldn't add work items to the next sprint right now (error 500). Try again.");
  });
});

describe('jiraText', () => {
  it('joins error messages, or uses plain text', () => {
    expect(jiraText(JSON.stringify({ errorMessages: ['A.'], errors: { f: 'B.' } }))).toBe('A. B.');
    expect(jiraText('Bad thing')).toBe('Bad thing');
  });
});

describe('ActionError', () => {
  it('carries the message and status', () => {
    const error = new ActionError('No.', 403);
    expect(error).toBeInstanceOf(Error);
    expect([error.message, error.status, error.name]).toEqual(['No.', 403, 'ActionError']);
  });
});
