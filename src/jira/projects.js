import { route } from '@forge/api';
import { getJson } from './request.js';

/**
 * Up to `limit` projects the user can see on this site (key and name), by key.
 * @param {number} [limit]
 * @returns {Promise<Array<{ key: string, name: string }>>}
 */
export async function listProjects(limit = 20) {
  const page = await getJson(route`/rest/api/3/project/search?maxResults=${limit}&orderBy=key`);
  return (page.values ?? []).map((p) => ({ key: p.key, name: p.name }));
}
