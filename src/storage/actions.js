import { kvs } from '@forge/kvs';
import { recordCreated, recordReassigned, applyGoal, EMPTY_ACTIONS } from './records.js';

/** @param {number | string} sprintId */
const actionsKey = (sprintId) => `actions:${sprintId}`;
/** @param {number | string} sprintId */
const goalsKey = (sprintId) => `goals:${sprintId}`;

/**
 * Action items created and reassignments made from this sprint's story.
 * @param {number | string} sprintId
 * @returns {Promise<import('./records.js').Actions>}
 */
export async function getActions(sprintId) {
  return (await kvs.get(actionsKey(sprintId))) ?? EMPTY_ACTIONS;
}

/**
 * @param {number | string} sprintId
 * @param {import('./records.js').Created} entry
 */
export async function saveCreated(sprintId, entry) {
  await kvs.set(actionsKey(sprintId), recordCreated(await getActions(sprintId), entry));
}

/**
 * @param {number | string} sprintId
 * @param {import('./records.js').Reassigned} entry
 */
export async function saveReassigned(sprintId, entry) {
  await kvs.set(actionsKey(sprintId), recordReassigned(await getActions(sprintId), entry));
}

/**
 * Hit / Missed answers by goal index.
 * @param {number | string} sprintId
 * @returns {Promise<Object<string, 'hit' | 'missed'>>}
 */
export async function getGoals(sprintId) {
  return (await kvs.get(goalsKey(sprintId))) ?? {};
}

/**
 * Sets or clears (null) one goal's answer; returns all answers.
 * @param {number | string} sprintId
 * @param {number} index
 * @param {'hit' | 'missed' | null} value
 */
export async function saveGoal(sprintId, index, value) {
  const goals = applyGoal(await getGoals(sprintId), index, value);
  await kvs.set(goalsKey(sprintId), goals);
  return goals;
}

/**
 * Replaces the remembered actions (used to fill in details read later from Jira).
 * @param {number | string} sprintId
 * @param {import('./records.js').Actions} actions
 */
export async function saveActions(sprintId, actions) {
  await kvs.set(actionsKey(sprintId), actions);
}
