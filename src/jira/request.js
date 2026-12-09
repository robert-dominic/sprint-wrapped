import api from '@forge/api';

/**
 * GET a Jira REST route as the current user, without throwing on an error status.
 * @param {import('@forge/api').Route} path built with the `route` template tag
 * @returns {Promise<{ ok: true, data: any } | { ok: false, status: number, message: string }>}
 */
export async function tryGetJson(path) {
  const res = await api.asUser().requestJira(path, { headers: { Accept: 'application/json' } });
  if (res.ok) return { ok: true, data: await res.json() };
  return { ok: false, status: res.status, message: await res.text() };
}

/**
 * Logs a failed Jira call (path, status, Jira's message) and returns the error to throw.
 * @param {import('@forge/api').Route} path
 * @param {{ status: number, message: string }} failure
 * @returns {Error}
 */
export function jiraError(path, { status, message }) {
  console.error('Jira GET failed', { path: path.value, status, message });
  return new Error(`Jira request failed (${status})`);
}

/**
 * GET a Jira REST route as the current user and return the parsed JSON.
 * On an error status it logs and throws, so callers (and the frontend) see a failure
 * instead of empty data.
 * @param {import('@forge/api').Route} path
 * @returns {Promise<any>}
 */
export async function getJson(path) {
  const result = await tryGetJson(path);
  if (!result.ok) throw jiraError(path, result);
  return result.data;
}
