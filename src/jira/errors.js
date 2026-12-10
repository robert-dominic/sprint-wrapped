/** Pure: Jira failures → short, human messages per action. */

/** What each action does, for "You don't have permission to …" and "Jira couldn't … right now". */
const VERBS = {
  create: 'create work items',
  link: 'link work items',
  sprint: 'add work items to the next sprint',
  assign: 'assign work items',
  comment: 'comment on work items',
  assignees: 'see who can be assigned',
  openItems: 'see the next sprint',
  read: 'read this sprint',
};

const NOT_FOUND = {
  create: "Jira couldn't find this project or work type.",
  link: "Jira couldn't find one of the work items to link.",
  sprint: "Jira couldn't find the next sprint. It may have been deleted.",
  assign: "Jira couldn't find this work item or person. It may have been deleted or moved.",
  comment: "Jira couldn't find this work item. It may have been deleted or moved.",
  assignees: "Jira couldn't find this work item.",
  openItems: "Jira couldn't find the next sprint.",
  read: "Jira couldn't find this sprint.",
};

/** An error whose message is safe and meant for the user. */
export class ActionError extends Error {
  /** @param {string} message @param {number | null} [status] */
  constructor(message, status = null) {
    super(message);
    this.name = 'ActionError';
    this.status = status;
  }
}

/**
 * Jira's own error text from an error body ({ errorMessages: [], errors: { field: msg } }), short.
 * @param {string} body
 * @returns {string}
 */
export function jiraText(body) {
  try {
    const parsed = JSON.parse(body);
    const parts = [...(parsed.errorMessages ?? []), ...Object.values(parsed.errors ?? {})].filter(Boolean);
    if (parts.length) return parts.join(' ').slice(0, 300);
  } catch {
    // Not JSON: fall through to the raw text.
  }
  return String(body ?? '').trim().slice(0, 300);
}

/**
 * The message to show for a failed Jira call.
 * @param {keyof typeof VERBS} action
 * @param {number} status
 * @param {string} body Jira's response body
 * @returns {string}
 */
export function humanMessage(action, status, body) {
  const verb = VERBS[action] ?? 'do that';
  if (status === 401) return 'Your Jira session has expired. Reload the page and try again.';
  if (status === 403) return `You don't have permission to ${verb} in this project.`;
  if (status === 404) return NOT_FOUND[action] ?? "Jira couldn't find what this action needs.";
  if (status === 400) {
    const text = jiraText(body);
    return text ? `Jira didn't accept this: ${text}` : "Jira didn't accept this. Check the fields and try again.";
  }
  if (status === 429) return 'Jira is busy. Wait a moment and try again.';
  return `Jira couldn't ${verb} right now (error ${status}). Try again.`;
}
