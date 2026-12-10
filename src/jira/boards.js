import { route } from '@forge/api';
import { getJson, requestJson } from './request.js';
import { probeSprints } from './sprints.js';
import { preferBoard, pickSprintBoard } from './boardRules.js';

/**
 * All boards relevant to a project (their filter references the project), any type.
 * @param {string} projectKey
 * @returns {Promise<import('./boardRules.js').Board[]>}
 */
export async function listBoards(projectKey) {
  const boards = [];
  let startAt = 0;
  for (;;) {
    const page = await getJson(
      route`/rest/agile/1.0/board?projectKeyOrId=${projectKey}&startAt=${startAt}&maxResults=50`
    );
    boards.push(...page.values.map((b) => ({ id: b.id, name: b.name, type: b.type })));
    if (page.isLast || page.values.length === 0) return boards;
    startAt += page.values.length;
  }
}

/**
 * The board to read sprints from. Every project board is probed with Jira's sprint list
 * (works for any user who can see the board; no board-admin rights needed). The board from
 * the page context goes first; we use the first board with active or closed sprints, else the
 * first board that supports sprints. Jira errors are thrown, never turned into "no board".
 * @param {string} projectKey
 * @param {number | string | null} [contextBoardId] board.id from the projectPage context, if any
 * @returns {Promise<import('./boardRules.js').Board | null>} null only when no board supports sprints
 */
export async function getSprintBoardForProject(projectKey, contextBoardId) {
  const boards = preferBoard(await listBoards(projectKey), contextBoardId);
  const probes = [];
  for (const board of boards) {
    const probe = await probeSprints(board.id);
    probes.push({ board, ...probe });
    if (probe.hasSprints) break;
  }
  console.log('getSprintBoardForProject', {
    projectKey,
    contextBoardId,
    probes: probes.map((p) => `${p.board.id}:${p.board.type} supported=${p.supported} hasSprints=${p.hasSprints}`),
  });
  return pickSprintBoard(probes);
}

/**
 * A project board the viewer can see, or an error: the board list is read as the user, so a board
 * found there is one the viewer may read. Required before any asApp board metadata read.
 * @param {string} projectKey
 * @param {number | string} boardId
 * @returns {Promise<import('./boardRules.js').Board>}
 */
export async function getVisibleBoard(projectKey, boardId) {
  const board = (await listBoards(projectKey)).find((b) => String(b.id) === String(boardId));
  if (!board) throw new Error(`Board ${boardId} is not a board of ${projectKey} that you can see`);
  return board;
}

/**
 * A board's columns (left → right) with their status ids, read as the app: board configuration
 * needs board-admin rights as a user. Only pass a board from getVisibleBoard.
 * @param {import('./boardRules.js').Board} board
 * @returns {Promise<Array<{ name: string, statuses: Array<{ id: string }> }>>}
 */
export async function getColumns(board) {
  const config = await requestJson(route`/rest/agile/1.0/board/${board.id}/configuration`, { asApp: true });
  return config.columnConfig?.columns ?? [];
}
