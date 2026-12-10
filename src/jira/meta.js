import { route } from '@forge/api';
import { kvs } from '@forge/kvs';
import { getJson } from './request.js';
import { normalizeStatuses, statusMap } from '../engine/normalize.js';
import { pickFields } from './fieldRules.js';

const FIELDS_KEY = 'meta:fields';
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Whether the project has a Bug issue type: GET /rest/api/3/project/{key}/statuses lists the
 * project's issue types (with their statuses).
 * @param {string} projectKey
 * @returns {Promise<boolean>}
 */
export async function getHasBugType(projectKey) {
  return normalizeStatuses(await getJson(route`/rest/api/3/project/${projectKey}/statuses`)).hasBugType;
}

/**
 * Every status of the site (id → name, category): GET /rest/api/3/status. Covers items from
 * other projects that sit in the sprint.
 */
export async function getAllStatuses() {
  return statusMap(await getJson(route`/rest/api/3/status`));
}

/**
 * The story-points field ids and the Sprint field id of this site, cached in KVS for a day.
 * @returns {Promise<{ sprintFieldId: string | null, pointsFieldIds: string[] }>}
 */
export async function getFields() {
  const cached = await kvs.get(FIELDS_KEY);
  if (cached && Date.now() - cached.at < DAY_MS) return cached.value;
  const value = pickFields(await getJson(route`/rest/api/3/field`));
  await kvs.set(FIELDS_KEY, { at: Date.now(), value });
  return value;
}
