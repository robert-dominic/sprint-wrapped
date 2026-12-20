import { kvs } from '@forge/kvs';
import { splitText } from '../wrap/chunks.js';

/** Bump when the story shape changes, so older cached stories are wrapped again. */
export const STORY_VERSION = 4;

/** @param {number | string} sprintId */
const storyKey = (sprintId) => `story:${sprintId}`;
/** @param {number | string} sprintId @param {string} name */
const partKey = (sprintId, name) => `wrap:${sprintId}:${name}`;

/**
 * Whether a wrapped story of the current version is cached for this sprint.
 * @param {number | string} sprintId
 * @returns {Promise<boolean>}
 */
export async function hasStory(sprintId) {
  const head = await kvs.get(storyKey(sprintId));
  return Boolean(head) && head.version === STORY_VERSION;
}

/**
 * The cached story, or null when there is none or it has an older version.
 * @param {number | string} sprintId
 */
export async function getStory(sprintId) {
  const saved = await kvs.get(storyKey(sprintId));
  if (!saved || saved.version !== STORY_VERSION) return null;
  return readText(storyKey(sprintId), saved).then(JSON.parse);
}

/** @param {number | string} sprintId @param {object} story */
export async function saveStory(sprintId, story) {
  await writeText(storyKey(sprintId), JSON.stringify(story), { version: STORY_VERSION });
}

/** @param {number | string} sprintId */
export async function deleteStory(sprintId) {
  await deleteText(storyKey(sprintId));
}

/**
 * Saves one part of a wrap in progress (the normalised data of a step).
 * @param {number | string} sprintId
 * @param {string} name
 * @param {unknown} value
 */
export async function savePart(sprintId, name, value) {
  await writeText(partKey(sprintId, name), JSON.stringify(value));
}

/**
 * A saved part, or null when it is missing (the step must run again).
 * @param {number | string} sprintId
 * @param {string} name
 */
export async function getPart(sprintId, name) {
  const head = await kvs.get(partKey(sprintId, name));
  if (!head) return null;
  return JSON.parse(await readText(partKey(sprintId, name), head));
}

/** @param {number | string} sprintId @param {string[]} names */
export async function deleteParts(sprintId, names) {
  for (const name of names) await deleteText(partKey(sprintId, name));
}

/**
 * Text is stored as a head `{ parts, ...extra }` under `key` and its pieces under `key:0..n`,
 * so each value stays under the KVS size limit.
 */
async function writeText(key, text, extra = {}) {
  const old = await kvs.get(key);
  const pieces = splitText(text);
  for (let i = 0; i < pieces.length; i++) await kvs.set(`${key}:${i}`, pieces[i]);
  for (let i = pieces.length; i < (old?.parts ?? 0); i++) await kvs.delete(`${key}:${i}`);
  await kvs.set(key, { ...extra, parts: pieces.length });
}

async function readText(key, head) {
  const pieces = [];
  for (let i = 0; i < head.parts; i++) {
    const piece = await kvs.get(`${key}:${i}`);
    if (piece === undefined) throw new Error(`Cached data ${key} is incomplete`);
    pieces.push(piece);
  }
  return pieces.join('');
}

async function deleteText(key) {
  const head = await kvs.get(key);
  if (!head) return;
  await kvs.delete(key);
  for (let i = 0; i < head.parts; i++) await kvs.delete(`${key}:${i}`);
}
