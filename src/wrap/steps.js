import { getSprint, nextSprintAfter, pastSprints } from '../jira/sprints.js';
import { getVisibleBoard, getColumns } from '../jira/boards.js';
import { getAllStatuses, getFields, getHasBugType } from '../jira/meta.js';
import { searchSprintIssues, searchBugsInWindow } from '../jira/issues.js';
import { normalizeSprint, normalizeIssues, normalizeColumns, normalizeBugs, statusesFromIssues } from '../engine/normalize.js';
import { createContext } from '../engine/context.js';
import { bottlenecks } from '../engine/slides/bottlenecks.js';
import { buildStory } from '../engine/index.js';
import { getPart, savePart, deleteParts, saveStory } from '../storage/cache.js';
import { assembleInput, usedStatuses } from './assemble.js';

/** Step order, as the Wrapping screen shows them. */
export const STEPS = ['read', 'trace', 'bottlenecks', 'highlights'];

/**
 * A saved part, or an error telling the user to start the wrap again.
 * @param {number} sprintId
 * @param {'read' | 'trace'} name
 */
async function needPart(sprintId, name) {
  const part = await getPart(sprintId, name);
  if (!part) throw new Error(`The "${name}" step has no saved data; start the wrap again`);
  return part;
}

/**
 * The sprint (read as the user) and its board, which must be a board of this project that the
 * viewer can see. Every step and every cached-story read checks this: the sprint id comes from the
 * frontend.
 * @param {string} projectKey
 * @param {number} sprintId
 */
export async function sprintInProject(projectKey, sprintId) {
  const raw = await getSprint(sprintId);
  const board = await getVisibleBoard(projectKey, raw.originBoardId);
  return { raw, board };
}

/**
 * Read work items: the sprint, statuses, fields and every item that was in it, with full histories.
 * @param {string} projectKey
 * @param {number} sprintId
 * @returns {Promise<number>} items read
 */
async function read(projectKey, sprintId) {
  const { raw, board } = await sprintInProject(projectKey, sprintId);
  if (raw.state !== 'closed' || !raw.completeDate || !raw.startDate) throw new Error(`Sprint ${sprintId} is not completed`);
  const [allStatuses, fields] = await Promise.all([getAllStatuses(), getFields()]);
  const { issues: rawIssues, changelogs } = await searchSprintIssues(projectKey, sprintId, raw.startDate, fields);
  const sprint = normalizeSprint(raw, null);
  const { issues, people } = normalizeIssues(rawIssues, changelogs, fields, sprint.completed);
  const statuses = { ...statusesFromIssues(rawIssues), ...allStatuses };
  const { nextSprint, ...sprintPart } = sprint;
  await savePart(sprintId, 'read', {
    boardId: board.id,
    sprint: sprintPart,
    statuses: usedStatuses(statuses, issues),
    allStatuses: statuses,
    people,
    issues,
  });
  return issues.length;
}

/**
 * Trace moves: board columns, the next sprint, past sprints and bugs in the window.
 * @param {string} projectKey
 * @param {number} sprintId
 * @returns {Promise<number>} status moves traced
 */
async function trace(projectKey, sprintId) {
  const part = await needPart(sprintId, 'read');
  const { sprint, allStatuses } = part;
  const { board } = await sprintInProject(projectKey, sprintId);
  const [rawColumns, nextSprint, past, hasBugType] = await Promise.all([
    getColumns(board),
    nextSprintAfter(board.id, sprintId, sprint.completed),
    pastSprints(board.id, sprintId, sprint.completed, allStatuses),
    getHasBugType(projectKey),
  ]);
  let bugsReported = [];
  if (hasBugType) {
    const { bugs, changelogs } = await searchBugsInWindow(projectKey, sprint.start, sprint.completed);
    bugsReported = normalizeBugs(bugs, changelogs, { ...statusesFromIssues(bugs), ...allStatuses }, sprint.start, sprint.completed);
  }
  const columns = normalizeColumns(rawColumns, allStatuses);
  for (const c of columns) for (const id of c.statusIds) if (allStatuses[id]) part.statuses[id] = allStatuses[id];
  await savePart(sprintId, 'read', part);
  await savePart(sprintId, 'trace', { columns, nextSprint, pastSprints: past, hasBugType, bugsReported });
  return part.issues.reduce((n, i) => n + i.statusHistory.length + i.sprintHistory.length, 0);
}

/**
 * Find bottlenecks: replays time in columns and checks the bottleneck rule on the saved data.
 * @param {number} sprintId
 * @returns {Promise<number>} bottlenecks found
 */
async function findBottlenecks(sprintId) {
  const input = assembleInput(await needPart(sprintId, 'read'), await needPart(sprintId, 'trace'));
  return bottlenecks(input, createContext(input))?.all.length ?? 0;
}

/**
 * Pick highlights: builds the whole story, caches it and removes the wrap's saved parts.
 * @param {number} sprintId
 * @returns {Promise<number>} slides in the story
 */
async function highlights(sprintId) {
  const input = assembleInput(await needPart(sprintId, 'read'), await needPart(sprintId, 'trace'));
  const story = buildStory(input);
  await saveStory(sprintId, story);
  await deleteParts(sprintId, ['read', 'trace']);
  return story.slides.length;
}

/**
 * Runs one wrap step and times it.
 * @param {string} projectKey from the resolver context
 * @param {number} sprintId
 * @param {string} step
 * @returns {Promise<{ ok: true, step: string, ms: number, count: number }>}
 */
export async function runStep(projectKey, sprintId, step) {
  const began = Date.now();
  let count;
  if (step === 'read') count = await read(projectKey, sprintId);
  else if (step === 'trace') count = await trace(projectKey, sprintId);
  else if (step === 'bottlenecks' || step === 'highlights') {
    await sprintInProject(projectKey, sprintId);
    count = step === 'bottlenecks' ? await findBottlenecks(sprintId) : await highlights(sprintId);
  } else throw new Error(`Unknown wrap step "${step}"`);
  const ms = Date.now() - began;
  console.log('wrapStep', { sprintId, step, ms, count });
  return { ok: true, step, ms, count };
}
