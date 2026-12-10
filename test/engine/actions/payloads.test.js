import { describe, it, expect } from 'vitest';
import {
  textToAdf,
  checkTitle,
  checkDueDate,
  checkNote,
  createIssueBody,
  issueLinkBody,
  commentBody,
  moveToSprintBody,
  ACTION_LABEL,
} from '../../../src/engine/actions/payloads.js';

describe('textToAdf', () => {
  it('splits paragraphs on blank lines and lines with hard breaks', () => {
    expect(textToAdf('One\ntwo\n\nThree')).toEqual({
      type: 'doc',
      version: 1,
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'One' }, { type: 'hardBreak' }, { type: 'text', text: 'two' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Three' }] },
      ],
    });
  });

  it('gives an empty document for empty text', () => {
    expect(textToAdf('  ')).toEqual({ type: 'doc', version: 1, content: [] });
  });
});

describe('checks', () => {
  it('requires a title of at most 255 characters', () => {
    expect(checkTitle('  Fix reviews ')).toEqual({ ok: true, value: 'Fix reviews' });
    expect(checkTitle('').ok).toBe(false);
    expect(checkTitle('x'.repeat(255)).ok).toBe(true);
    expect(checkTitle('x'.repeat(256)).ok).toBe(false);
  });

  it('accepts an empty or real due date only', () => {
    expect(checkDueDate('')).toEqual({ ok: true, value: null });
    expect(checkDueDate('2026-12-20')).toEqual({ ok: true, value: '2026-12-20' });
    expect(checkDueDate('2026-02-30').ok).toBe(false);
    expect(checkDueDate('20/12/2026').ok).toBe(false);
  });

  it('trims notes and turns empty into null', () => {
    expect(checkNote('  ')).toEqual({ ok: true, value: null });
    expect(checkNote(' Over to you ')).toEqual({ ok: true, value: 'Over to you' });
    expect(checkNote('x'.repeat(2001)).ok).toBe(false);
  });
});

describe('Jira bodies', () => {
  it('creates a labelled work item with an ADF description', () => {
    const body = createIssueBody({ projectKey: 'SCRUM', issueTypeId: 10001, title: 'T', description: 'D', assigneeId: 'u1', dueDate: '2026-12-20' });
    expect(body).toEqual({
      fields: {
        project: { key: 'SCRUM' },
        issuetype: { id: '10001' },
        summary: 'T',
        description: textToAdf('D'),
        labels: [ACTION_LABEL],
        assignee: { id: 'u1' },
        duedate: '2026-12-20',
      },
    });
  });

  it('leaves out an empty assignee and due date', () => {
    const { fields } = createIssueBody({ projectKey: 'SCRUM', issueTypeId: '1', title: 'T', description: '', assigneeId: null, dueDate: null });
    expect(fields).not.toHaveProperty('assignee');
    expect(fields).not.toHaveProperty('duedate');
  });

  it('links, comments and moves to a sprint', () => {
    expect(issueLinkBody('Relates', 'SCRUM-31', 'SCRUM-7')).toEqual({
      type: { name: 'Relates' },
      inwardIssue: { key: 'SCRUM-31' },
      outwardIssue: { key: 'SCRUM-7' },
    });
    expect(commentBody('Hi')).toEqual({ body: textToAdf('Hi') });
    expect(moveToSprintBody(['SCRUM-31'])).toEqual({ issues: ['SCRUM-31'] });
  });
});
