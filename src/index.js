import Resolver from '@forge/resolver';
import { getSprintBoardForProject } from './jira/boards.js';
import { listAllSprints, getSprintCounts } from './jira/sprints.js';
import { getAllStatuses } from './jira/meta.js';
import { mapWithLimit } from './jira/limit.js';
import { hasStory, getStory, deleteStory, deleteParts } from './storage/cache.js';
import { formatRange } from './engine/util/labels.js';
import { buildStory } from './engine/index.js';
import { sampleSprint } from './sample/sampleSprint.js';
import { runStep, sprintInProject } from './wrap/steps.js';

const resolver = new Resolver();

const PAGE_SIZE = 20;
const COUNT_CONCURRENCY = 5;

/**
 * Defines a resolver that logs and re-throws failures, so the UI shows its error state.
 * @param {string} name
 * @param {(context: any, payload: any) => Promise<any>} fn
 */
function define(name, fn) {
  resolver.define(name, async ({ payload, context }) => {
    try {
      return await fn(context, payload);
    } catch (error) {
      console.error(`${name} failed`, error);
      throw error;
    }
  });
}

/** The project key from the resolver context, never from the payload. */
function projectKeyOf(context) {
  const key = context.extension?.project?.key;
  if (!key) throw new Error('No project in the resolver context');
  return key;
}

/** A positive integer sprint id from the payload. */
function sprintIdOf(payload) {
  const id = Number(payload?.sprintId);
  if (!Number.isInteger(id) || id <= 0) throw new Error('Missing or invalid sprintId');
  return id;
}

define('getSprints', async (context, payload) => {
  const projectKey = projectKeyOf(context);
  const startAt = Math.max(0, Math.floor(Number(payload?.startAt) || 0));
  const board = await getSprintBoardForProject(projectKey, context.extension.board?.id);
  if (!board) return { board: null, sprints: [], hasMore: false };
  const [all, statuses] = await Promise.all([listAllSprints(board.id), getAllStatuses()]);
  const page = all.slice(startAt, startAt + PAGE_SIZE);
  const sprints = await mapWithLimit(page, COUNT_CONCURRENCY, async (sprint) => {
    const [{ done, total }, wrapped] = await Promise.all([
      getSprintCounts(sprint, statuses),
      sprint.state === 'closed' ? hasStory(sprint.id) : false,
    ]);
    return {
      ...sprint,
      range: sprint.start ? formatRange(sprint.start, sprint.completed ?? sprint.end) : '',
      done,
      total,
      wrapped,
    };
  });
  return { board: { id: board.id, name: board.name }, sprints, hasMore: startAt + PAGE_SIZE < all.length };
});

define('wrapStep', async (context, payload) => runStep(projectKeyOf(context), sprintIdOf(payload), String(payload?.step)));

define('getStory', async (context, payload) => {
  const sprintId = sprintIdOf(payload);
  await sprintInProject(projectKeyOf(context), sprintId);
  return getStory(sprintId);
});

define('rewrap', async (context, payload) => {
  const sprintId = sprintIdOf(payload);
  await sprintInProject(projectKeyOf(context), sprintId);
  await deleteStory(sprintId);
  await deleteParts(sprintId, ['read', 'trace']);
  return { ok: true };
});

define('getSampleStory', async () => buildStory(sampleSprint));

export const handler = resolver.getDefinitions();
