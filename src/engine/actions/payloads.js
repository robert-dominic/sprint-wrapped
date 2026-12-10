/** Pure builders and checks for the Jira writes behind the story's actions. */

import { MAX_TITLE } from './suggest.js';

/** Label added to every action item. */
export const ACTION_LABEL = 'sprint-wrapped-action';

/** Longest note accepted on a reassign (Jira comments allow far more; this keeps notes short). */
export const MAX_NOTE = 2000;

/**
 * Plain text → Atlassian Document Format: blank lines split paragraphs, single newlines become
 * hard breaks.
 * @param {string} text
 * @returns {{ type: 'doc', version: 1, content: any[] }}
 */
export function textToAdf(text) {
  const paragraphs = String(text ?? '')
    .replace(/\r\n/g, '\n')
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => ({
      type: 'paragraph',
      content: p.split('\n').flatMap((line, i) => [...(i ? [{ type: 'hardBreak' }] : []), ...(line ? [{ type: 'text', text: line }] : [])]),
    }));
  return { type: 'doc', version: 1, content: paragraphs };
}

/**
 * A trimmed title, or an error message.
 * @param {unknown} title
 * @returns {{ ok: true, value: string } | { ok: false, message: string }}
 */
export function checkTitle(title) {
  const value = String(title ?? '').trim();
  if (!value) return { ok: false, message: 'Give the action item a title.' };
  if (value.length > MAX_TITLE) return { ok: false, message: `Keep the title under ${MAX_TITLE + 1} characters.` };
  return { ok: true, value };
}

/**
 * A due date as YYYY-MM-DD (a real calendar date), null when empty, or an error message.
 * @param {unknown} date
 * @returns {{ ok: true, value: string | null } | { ok: false, message: string }}
 */
export function checkDueDate(date) {
  if (date == null || date === '') return { ok: true, value: null };
  const value = String(date);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const d = match && new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (!d || d.toISOString().slice(0, 10) !== value) return { ok: false, message: 'Use a valid due date.' };
  return { ok: true, value };
}

/**
 * A trimmed note (empty → null), or an error message.
 * @param {unknown} note
 * @returns {{ ok: true, value: string | null } | { ok: false, message: string }}
 */
export function checkNote(note) {
  const value = String(note ?? '').trim();
  if (value.length > MAX_NOTE) return { ok: false, message: `Keep the note under ${MAX_NOTE + 1} characters.` };
  return { ok: true, value: value || null };
}

/**
 * Body for POST /rest/api/3/issue.
 * @param {{ projectKey: string, issueTypeId: string, title: string, description: string,
 *   assigneeId: string | null, dueDate: string | null }} item
 */
export function createIssueBody({ projectKey, issueTypeId, title, description, assigneeId, dueDate }) {
  return {
    fields: {
      project: { key: projectKey },
      issuetype: { id: String(issueTypeId) },
      summary: title,
      description: textToAdf(description),
      labels: [ACTION_LABEL],
      ...(assigneeId ? { assignee: { id: assigneeId } } : {}),
      ...(dueDate ? { duedate: dueDate } : {}),
    },
  };
}

/**
 * Body for POST /rest/api/3/issueLink: the new item relates to the stuck one.
 * @param {string} typeName link type name, e.g. "Relates"
 * @param {string} newKey
 * @param {string} fromKey
 */
export function issueLinkBody(typeName, newKey, fromKey) {
  return { type: { name: typeName }, inwardIssue: { key: newKey }, outwardIssue: { key: fromKey } };
}

/**
 * Body for POST /rest/api/3/issue/{key}/comment.
 * @param {string} text
 */
export function commentBody(text) {
  return { body: textToAdf(text) };
}

/**
 * Body for POST /rest/agile/1.0/sprint/{id}/issue.
 * @param {string[]} keys
 */
export function moveToSprintBody(keys) {
  return { issues: keys };
}
