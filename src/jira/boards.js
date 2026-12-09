import { route } from '@forge/api';
import { getJson } from './request.js';
import { probeSprints } from './sprints.js';
import { preferBoard, pickSprintBoard } from './boardRules.js';

/**
 * All boards relevant to a project (their filter references the project), any type.
 * @param {string} projectKey
 * @returns {Promise<import('./boardRules.js').Board[]>}
 */
async function listBoards(projectKey) {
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
