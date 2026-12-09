import { kvs } from '@forge/kvs';

/** @param {number} sprintId */
const storyKey = (sprintId) => `story:${sprintId}`;

/**
 * Whether a wrapped story is cached for this sprint. Stories are written from a later spec.
 * @param {number} sprintId
 * @returns {Promise<boolean>}
 */
export async function hasStory(sprintId) {
  return (await kvs.get(storyKey(sprintId))) !== undefined;
}
