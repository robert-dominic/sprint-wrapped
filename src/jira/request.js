import api from '@forge/api';

/**
 * Calls a Jira REST route without throwing on an error status.
 * Reads and writes run as the current user. `asApp` is only for read-only board metadata
 * (board configuration), whose board id must come from a board list read as the user.
 * @param {import('@forge/api').Route} path built with the `route` template tag
 * Success bodies may be empty (201/204 on writes): data is then null.
 * @param {{ method?: 'GET' | 'POST' | 'PUT', body?: unknown, asApp?: boolean }} [options]
 * @returns {Promise<{ ok: true, data: any } | { ok: false, status: number, message: string }>}
 */
export async function tryRequest(path, { method = 'GET', body, asApp = false } = {}) {
  const client = asApp ? api.asApp() : api.asUser();
  const res = await client.requestJira(path, {
    method,
    headers: body === undefined ? { Accept: 'application/json' } : { Accept: 'application/json', 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (res.ok) {
    const text = await res.text();
    return { ok: true, data: text ? JSON.parse(text) : null };
  }
  return { ok: false, status: res.status, message: await res.text() };
}

/** GET as the user, without throwing. */
export const tryGetJson = (path) => tryRequest(path);

/**
 * Logs a failed Jira call (path, status, Jira's message) and returns the error to throw. The
 * error carries `status` and Jira's own text (`jiraMessage`, short), so a caller can tell what
 * failed (the Rovo actions tell "no such project" apart from other failures).
 * @param {import('@forge/api').Route} path
 * @param {{ status: number, message: string }} failure
 * @returns {Error & { status: number, jiraMessage: string }}
 */
export function jiraError(path, { status, message }) {
  console.error('Jira request failed', { path: path.value, status, message });
  return Object.assign(new Error(`Jira request failed (${status})`), { status, jiraMessage: String(message ?? '').slice(0, 500) });
}

/**
 * Calls a Jira route and returns the parsed JSON; logs and throws on an error status,
 * so callers (and the frontend) see a failure instead of empty data.
 * @param {import('@forge/api').Route} path
 * @param {{ method?: 'GET' | 'POST' | 'PUT', body?: unknown, asApp?: boolean }} [options]
 * @returns {Promise<any>}
 */
export async function requestJson(path, options) {
  const result = await tryRequest(path, options);
  if (!result.ok) throw jiraError(path, result);
  return result.data;
}

/** GET as the user; throws on failure. */
export const getJson = (path) => requestJson(path);

/** POST a JSON body as the user (used for searches and bulk reads); throws on failure. */
export const postJson = (path, body) => requestJson(path, { method: 'POST', body });
