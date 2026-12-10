import { route } from '@forge/api';
import { postJson } from './request.js';
import { mergeChangelogPages } from '../engine/normalize.js';

const IDS_PER_CALL = 1000;

/**
 * Full changelogs of many issues, filtered to a few fields, from
 * POST /rest/api/3/changelog/bulkfetch (paginated; up to 1000 issues and 10 fields per call).
 * @param {string[]} issueIds
 * @param {string[]} fieldIds at most 10
 * @returns {Promise<Object<string, any[]>>} histories by issue id, oldest first
 */
export async function fetchChangelogs(issueIds, fieldIds) {
  const pages = [];
  for (let i = 0; i < issueIds.length; i += IDS_PER_CALL) {
    const batch = issueIds.slice(i, i + IDS_PER_CALL);
    let nextPageToken;
    do {
      const page = await postJson(route`/rest/api/3/changelog/bulkfetch`, {
        issueIdsOrKeys: batch,
        fieldIds,
        maxResults: 1000,
        ...(nextPageToken ? { nextPageToken } : {}),
      });
      pages.push(page);
      nextPageToken = page.nextPageToken;
    } while (nextPageToken);
  }
  return mergeChangelogPages(pages);
}
