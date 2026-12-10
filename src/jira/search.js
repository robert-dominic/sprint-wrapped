import { route } from '@forge/api';
import { postJson } from './request.js';

/**
 * Every issue matching a JQL query, as the user, from the enhanced search endpoint
 * (POST /rest/api/3/search/jql, paginated with nextPageToken).
 * @param {string} jql
 * @param {string[]} fields
 * @returns {Promise<Array<{ id: string, key: string, fields: any }>>}
 */
export async function searchAll(jql, fields) {
  const issues = [];
  let nextPageToken;
  do {
    const page = await postJson(route`/rest/api/3/search/jql`, {
      jql,
      fields,
      maxResults: 100,
      ...(nextPageToken ? { nextPageToken } : {}),
    });
    issues.push(...(page.issues ?? []));
    nextPageToken = page.nextPageToken;
  } while (nextPageToken);
  return issues;
}
