/**
 * Pure rules for the Rovo agent's actions (spec 06): which project and which sprint the user
 * means, from the action's context and the model's inputs. Tested in test/rovo/.
 */

/** What the user may say for "the last sprint" (or nothing at all). */
const LATEST_WORDS = new Set(['', 'last', 'latest', 'last sprint', 'latest sprint', 'the last sprint', 'the latest sprint', 'previous', 'previous sprint', 'most recent', 'recent']);
const SAMPLE_WORDS = new Set(['sample', 'the sample', 'sample sprint', 'the sample sprint', 'demo', 'demo sprint']);

/**
 * Why an answer uses the sample sprint, and how it must be framed: `note` (starts with "SAMPLE
 * DATA:", the first field of the result) and `sayFirst` (the sentence the agent opens with).
 */
export const SAMPLE_ASKED = Object.freeze({
  note: 'SAMPLE DATA: you asked for the sample, so this is Sprint Wrapped’s built-in sample sprint (made-up data), not a real project’s work.',
  sayFirst: 'Using the sample sprint (made-up data):',
});
export const SAMPLE_NO_PROJECT = Object.freeze({
  note: 'SAMPLE DATA: no Jira project was named, so this is Sprint Wrapped’s built-in sample sprint (made-up data). Name a project by its key to see its real sprints.',
  sayFirst: 'Using the sample sprint, since no project was named:',
});
export const SAMPLE_NO_SPRINTS = Object.freeze({
  note: 'SAMPLE DATA: this project has no finished sprints, so this is Sprint Wrapped’s built-in sample sprint (made-up data).',
  sayFirst: 'Using the sample sprint, since this project has no finished sprints:',
});

/**
 * The framing for "the last sprint" in a project that isn't on this site.
 * @param {string} projectKey
 */
export const sampleForMissingProject = (projectKey) => ({
  note: `SAMPLE DATA: there's no project ${projectKey} on this site, so this is Sprint Wrapped’s built-in sample sprint (made-up data).`,
  sayFirst: `Using the sample sprint, since there's no project ${projectKey} on this site:`,
});

/** How item keys must be written in a sample answer. */
export const SAMPLE_KEYS = 'Write item keys as plain text, not links: these sample items don’t exist on this site.';

/**
 * A sample-based action result, framed so the model can't miss it: `note` first, then `sayFirst`
 * and how to write item keys, then `sample: true` and the result itself.
 * @param {{ note: string, sayFirst: string }} framing
 * @param {object} body
 */
export function sampleResult(framing, body) {
  return { note: framing.note, sayFirst: framing.sayFirst, itemKeys: SAMPLE_KEYS, ...body, sample: true };
}

const clean = (value) => String(value ?? '').trim().replace(/\s+/g, ' ');
const finishedAt = (s) => Date.parse(s.completed ?? s.end ?? s.start ?? '') || 0;

/**
 * The project key: the Jira context Rovo passes (deterministic) first, else the model's input.
 * Upper-cased; null when neither looks like a project key.
 * @param {{ projectKey?: unknown, context?: { jira?: { projectKey?: unknown } } }} payload
 * @returns {string | null}
 */
export function projectKeyFrom(payload) {
  for (const value of [payload?.context?.jira?.projectKey, payload?.projectKey]) {
    const key = clean(value).toUpperCase();
    if (/^[A-Z][A-Z0-9_]{0,254}$/.test(key)) return key;
  }
  return null;
}

/**
 * The message for a named sprint in a project that doesn't exist here, with the projects there are.
 * @param {string} projectKey
 * @param {Array<{ key: string, name: string }> | null} projects null when they couldn't be listed
 */
export function missingProjectMessage(projectKey, projects) {
  const there = projects?.length ? ` Projects on this site: ${projects.map((p) => `${p.key} (${p.name})`).join(', ')}.` : '';
  return `There's no project ${projectKey} on this site.${there}`;
}

/**
 * Whether a failed Jira call means the project doesn't exist (or the user can't see it): 404, or
 * a 400 whose message says so ("No project could be found with key 'X'").
 * @param {{ status?: number, jiraMessage?: string, message?: string } | null | undefined} error
 */
export function isProjectNotFound(error) {
  const status = Number(error?.status ?? /\((\d{3})\)/.exec(String(error?.message ?? ''))?.[1]);
  if (status === 404) return true;
  return status === 400 && /no project could be found|project .*(not found|does not exist)|projectKeyOrId/i.test(String(error?.jiraMessage ?? ''));
}

/**
 * Whether the user means the most recent finished sprint (or named none).
 * @param {unknown} query
 */
export const isLatestQuery = (query) => LATEST_WORDS.has(clean(query).toLowerCase());

/**
 * Whether the user asked for the sample sprint.
 * @param {unknown} query
 */
export const isSampleQuery = (query) => SAMPLE_WORDS.has(clean(query).toLowerCase());

/**
 * Which sprint the user means, from the project's sprints (newest first, as listAllSprints gives
 * them): "sample"; nothing or "last" → the most recently completed sprint (the sample when there
 * is none); an id; a name (exact, ignoring case, then a unique partial match). Two sprints with the
 * same name → the most recent, with a note saying so.
 * @param {unknown} query
 * @param {Array<{ id: number, name: string, state: string, start?: string | null, end?: string | null, completed?: string | null }> | null} sprints
 *   null when the project has no board with sprints
 * @returns {{ kind: 'sample', framing: { note: string, sayFirst: string } } | { kind: 'sprint', sprint: object, note?: string } | { kind: 'error', error: string }}
 */
export function resolveSprint(query, sprints) {
  const q = clean(query);
  const lower = q.toLowerCase();
  if (isSampleQuery(q)) return { kind: 'sample', framing: SAMPLE_ASKED };

  const list = sprints ?? [];
  const closed = list.filter((s) => s.state === 'closed').sort((a, b) => finishedAt(b) - finishedAt(a));
  if (isLatestQuery(q)) {
    return closed.length ? { kind: 'sprint', sprint: closed[0] } : { kind: 'sample', framing: SAMPLE_NO_SPRINTS };
  }

  const known = list.length ? ` Sprints in this project: ${list.slice(0, 10).map((s) => s.name).join(', ')}.` : ' This project has no sprints; the sample sprint ("sample") is available.';
  const asId = /^\d+$/.test(q) ? list.find((s) => String(s.id) === q) : null;
  const exact = list.filter((s) => clean(s.name).toLowerCase() === lower);
  const partial = exact.length ? [] : list.filter((s) => clean(s.name).toLowerCase().includes(lower));
  const matches = asId ? [asId] : exact.length ? exact : partial;

  if (matches.length === 0) return { kind: 'error', error: `There's no sprint called "${q}".${known}` };
  if (!asId && !exact.length && matches.length > 1) {
    return { kind: 'error', error: `"${q}" matches more than one sprint: ${matches.slice(0, 10).map((s) => s.name).join(', ')}. Which one?` };
  }
  const pick = [...matches].sort((a, b) => finishedAt(b) - finishedAt(a))[0];
  if (pick.state !== 'closed') {
    return { kind: 'error', error: `${pick.name} is still in progress; its story is ready once the sprint is completed.` };
  }
  const note = matches.length > 1 ? `There are ${matches.length} sprints named "${pick.name}"; this is the most recent one (${pick.id}).` : undefined;
  return note ? { kind: 'sprint', sprint: pick, note } : { kind: 'sprint', sprint: pick };
}

/**
 * Which bottleneck an action item is for: the key the user gave, else the worst one shown on the
 * slide. Null when the story has no bottlenecks or the key isn't one.
 * @param {{ slides: Array<{ id: string, all?: Array<{ key: string }>, top?: Array<{ key: string }> }> }} story
 * @param {unknown} fromKey
 */
export function pickBottleneck(story, fromKey) {
  const slide = story.slides.find((s) => s.id === 'bottlenecks');
  if (!slide) return null;
  const key = clean(fromKey).toUpperCase();
  if (!key) return slide.top[0] ?? null;
  return slide.all.find((b) => b.key === key) ?? null;
}

/**
 * Who should take the action item: an account id the model passed, else a person of the sprint
 * by name (exact, ignoring case, then a unique first-name or partial match). Nobody asked → null.
 * @param {{ accountId?: unknown, assigneeName?: unknown }} input
 * @param {Array<{ id: string, name: string }>} people
 * @returns {{ ok: true, accountId: string | null } | { ok: false, error: string }}
 */
export function pickAssignee(input, people) {
  const id = clean(input.accountId);
  if (id) {
    return people.some((p) => p.id === id) ? { ok: true, accountId: id } : { ok: false, error: 'That person isn’t one of the people in this sprint.' };
  }
  const name = clean(input.assigneeName).toLowerCase();
  if (!name || name === 'unassigned' || name === 'nobody') return { ok: true, accountId: null };
  const exact = people.filter((p) => p.name.toLowerCase() === name);
  const loose = exact.length ? exact : people.filter((p) => p.name.toLowerCase().split(' ')[0] === name || p.name.toLowerCase().includes(name));
  if (loose.length === 1) return { ok: true, accountId: loose[0].id };
  const everyone = people.map((p) => p.name).join(', ') || 'nobody';
  return loose.length === 0
    ? { ok: false, error: `“${clean(input.assigneeName)}” isn’t one of the people in this sprint (${everyone}).` }
    : { ok: false, error: `“${clean(input.assigneeName)}” could be ${loose.map((p) => p.name).join(' or ')}. Which one?` };
}

/**
 * A failure the agent can relay, from an unexpected error (a Jira call that failed, as thrown by
 * jira/request.js: "Jira request failed (404)").
 * @param {unknown} message
 * @param {string | null} projectKey
 */
export function failureMessage(message, projectKey) {
  const status = Number(/\((\d{3})\)/.exec(String(message ?? ''))?.[1]);
  const project = projectKey ? `project ${projectKey}` : 'this project';
  if (status === 401) return 'Your Jira session has expired. Reload the page and try again.';
  if (status === 403 || status === 404) return `Jira couldn't find ${project}, or you don't have access to it. Check the project key.`;
  if (status === 429) return 'Jira is busy. Wait a moment and try again.';
  return "Jira didn't answer as expected, so I couldn't finish this. Try again in a moment.";
}
