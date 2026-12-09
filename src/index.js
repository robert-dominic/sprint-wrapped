import Resolver from '@forge/resolver';
import { getSprintBoardForProject } from './jira/boards.js';
import { listAllSprints, getSprintCounts } from './jira/sprints.js';
import { mapWithLimit } from './jira/limit.js';
import { hasStory } from './storage/cache.js';
import { formatRange } from './engine/util/labels.js';

const PAGE_SIZE = 20;
const COUNT_CONCURRENCY = 5;

const resolver = new Resolver();

// Home: the project's sprints, newest first, PAGE_SIZE at a time, with counts and cache state.
// Errors are logged and re-thrown so Home shows its "Try again" state.
resolver.define('getSprints', async ({ payload, context }) => {
  try {
    return await getSprints(context, payload);
  } catch (error) {
    console.error('getSprints failed', error);
    throw error;
  }
});

async function getSprints(context, payload) {
  // jira:projectPage context: extension.project.key always; extension.board only in Jira Software.
  const projectKey = context.extension?.project?.key;
  if (!projectKey) throw new Error('No project in the resolver context');
  const startAt = Math.max(0, Math.floor(Number(payload?.startAt) || 0));

  const board = await getSprintBoardForProject(projectKey, context.extension.board?.id);
  if (!board) return { board: null, sprints: [], hasMore: false };

  const all = await listAllSprints(board.id);
  const page = all.slice(startAt, startAt + PAGE_SIZE);
  const sprints = await mapWithLimit(page, COUNT_CONCURRENCY, async (sprint) => {
    const [counts, wrapped] = await Promise.all([
      getSprintCounts(sprint.id),
      sprint.state === 'closed' ? hasStory(sprint.id) : false,
    ]);
    return {
      ...sprint,
      range: sprint.start ? formatRange(sprint.start, sprint.completed ?? sprint.end) : '',
      ...counts,
      wrapped,
    };
  });

  return { board: { id: board.id, name: board.name }, sprints, hasMore: startAt + PAGE_SIZE < all.length };
}

export const handler = resolver.getDefinitions();
