import { getSprintBoardForProject } from '../jira/boards.js';
import { listProjects } from '../jira/projects.js';
import { listAllSprints } from '../jira/sprints.js';
import { mapWithLimit } from '../jira/limit.js';
import { ActionError } from '../jira/errors.js';
import { hasStory, getPart } from '../storage/cache.js';
import { STEPS, runStep } from '../wrap/steps.js';
import { formatRange } from '../engine/util/labels.js';
import { agentSummary } from '../engine/agentSummary.js';
import { suggestActionItem } from '../engine/actions/suggest.js';
import { storyWithState, createActionItem } from '../actions/handlers.js';
import { sampleStoryWithState, sampleCreate } from '../actions/sample.js';
import {
  projectKeyFrom, isSampleQuery, isLatestQuery, resolveSprint, pickBottleneck, pickAssignee, failureMessage,
  isProjectNotFound, missingProjectMessage, sampleForMissingProject, sampleResult, SAMPLE_ASKED, SAMPLE_NO_PROJECT,
} from './resolve.js';

/**
 * The Rovo agent's actions (spec 06). Thin, like the resolvers: work out the project and the
 * sprint, then reuse the wrap steps, the cached story and the spec 04 action item logic. Every
 * Jira call is made as the user (board metadata as the app, as everywhere). Each returns a plain
 * object, never a thrown error (Rovo shows a thrown error as "trouble connecting"): anything the
 * user should hear is `{ ok: false, message }`, a normal result the agent relays.
 */

/** Stop starting new wrap steps after this long, so an action stays well inside its time limit. */
const WRAP_BUDGET_MS = 20000;
const LIST_LIMIT = 30;
const COUNT_CONCURRENCY = 5;

/** A result the agent relays to the user: nothing to show, and why. */
const tell = (message, extra = {}) => ({ ok: false, message, ...extra });

/**
 * Runs an action. Whatever happens it answers a plain object: an ActionError, a failed Jira call
 * or any other error becomes `tell(message)`, logged.
 */
async function run(name, payload, fn) {
  let projectKey = null;
  try {
    projectKey = projectKeyFrom(payload ?? {});
    return await fn(projectKey);
  } catch (error) {
    if (error instanceof ActionError) {
      console.warn(`${name} refused`, { message: error.message, status: error.status });
      return tell(error.message);
    }
    console.error(`${name} failed`, { projectKey, message: error?.message, status: error?.status });
    return tell(failureMessage(error?.message, projectKey));
  }
}

/** The projects the user can see here, or null when they can't be listed (never fails). */
async function projectsHere() {
  try {
    return await listProjects();
  } catch (error) {
    console.warn('rovo projects not listed', { message: error?.message });
    return null;
  }
}

/**
 * The project's sprints, newest first: `sprints` null when it has no board with sprints;
 * `missing` when the project doesn't exist on this site (or the user can't see it).
 */
async function sprintsOf(projectKey) {
  try {
    const board = await getSprintBoardForProject(projectKey);
    return board ? { board, sprints: await listAllSprints(board.id) } : { board: null, sprints: null };
  } catch (error) {
    if (!isProjectNotFound(error)) throw error;
    console.warn('rovo project not found', { projectKey, status: error.status });
    return { board: null, sprints: null, missing: true };
  }
}

/**
 * Which story the user means: the sample, or a real sprint of the project. "The last sprint" with
 * no project, or a project that isn't on this site, is the sample (with a note to relay).
 * @returns {Promise<{ sample: true, framing: { note: string, sayFirst: string } } | { sample: false, sprint: object, note?: string } | { message: string }>}
 */
async function whichStory(projectKey, query) {
  if (isSampleQuery(query)) return { sample: true, framing: SAMPLE_ASKED };
  if (!projectKey) {
    return isLatestQuery(query)
      ? { sample: true, framing: SAMPLE_NO_PROJECT }
      : { message: 'Which Jira project is this sprint in? Tell me its key.' };
  }
  const { sprints, missing } = await sprintsOf(projectKey);
  if (missing) {
    return isLatestQuery(query) ? { sample: true, framing: sampleForMissingProject(projectKey) } : { message: missingProjectMessage(projectKey, await projectsHere()) };
  }
  const pick = resolveSprint(query, sprints);
  if (pick.kind === 'error') return { message: pick.error };
  if (pick.kind === 'sample') return { sample: true, framing: pick.framing };
  return { sample: false, sprint: pick.sprint, ...(pick.note && { note: pick.note }) };
}

/**
 * The sprint's story with its goals and action items: from storage when it's wrapped, else wrapped
 * now with the same steps as the app (parts already saved by an unfinished wrap are reused, so a
 * sprint too big for one go finishes on the next ask).
 */
async function storyOf(projectKey, sprintId) {
  const cached = await storyWithState(projectKey, sprintId);
  if (cached) return cached;
  const began = Date.now();
  for (const step of STEPS) {
    if ((step === 'read' || step === 'trace') && (await getPart(sprintId, step))) continue;
    if (Date.now() - began > WRAP_BUDGET_MS) {
      throw new ActionError('This sprint is big, so it is still being wrapped. Ask again in a moment and I’ll continue where I left off.');
    }
    await runStep(projectKey, sprintId, step);
  }
  const data = await storyWithState(projectKey, sprintId);
  if (!data) throw new Error('The wrapped story was not saved');
  return data;
}

/** list-sprints: the project's sprints (name, dates, state, wrapped or not). */
export function rovoListSprints(payload) {
  return run('rovo list-sprints', payload, async (projectKey) => {
    if (!projectKey) return { project: null, sprints: [], sampleSprint: 'sample', note: 'No Jira project was named. Name a project by its key to list its sprints; the built-in sample sprint ("sample") is available.' };
    const { board, sprints, missing } = await sprintsOf(projectKey);
    if (missing) {
      const projects = await projectsHere();
      return tell(missingProjectMessage(projectKey, projects), { project: null, sprints: [], ...(projects && { projectsOnThisSite: projects }), sampleSprint: 'sample' });
    }
    if (!board) {
      return { project: projectKey, sprints: [], sampleSprint: 'sample', note: 'This project has no Scrum board with sprints. The built-in sample sprint ("sample") is available to try.' };
    }
    const shown = sprints.slice(0, LIST_LIMIT);
    const wrapped = await mapWithLimit(shown, COUNT_CONCURRENCY, (s) => (s.state === 'closed' ? hasStory(s.id) : false));
    return {
      project: projectKey,
      board: board.name,
      sprints: shown.map((s, i) => ({
        id: s.id,
        name: s.name,
        state: s.state === 'active' ? 'in progress' : 'finished',
        dates: s.start ? formatRange(s.start, s.completed ?? s.end) : null,
        storyReady: wrapped[i],
      })),
      ...(sprints.length > LIST_LIMIT && { notShown: sprints.length - LIST_LIMIT }),
      sampleSprint: 'sample',
      ...(!sprints.some((s) => s.state === 'closed') && { note: 'No sprint has finished yet, so there is no story to tell. The built-in sample sprint ("sample") is available.' }),
    };
  });
}

/** get-sprint-story: the compact summary of one sprint's story (the last finished one by default). */
export function rovoGetSprintStory(payload) {
  return run('rovo get-sprint-story', payload, async (projectKey) => {
    const which = await whichStory(projectKey, payload.sprint);
    if (which.message) return tell(which.message);
    if (which.sample) {
      const data = sampleStoryWithState();
      return sampleResult(which.framing, agentSummary(data.story, { sample: true }));
    }
    const data = await storyOf(projectKey, which.sprint.id);
    return { ...(which.note && { note: which.note }), project: projectKey, ...agentSummary(data.story, { actions: data.actions, goals: data.goals }) };
  });
}

/**
 * create-action-item: an action item for a bottleneck (the worst one shown by default), prefilled
 * like the app's popup, linked to the stuck item, into the next sprint (else the backlog). On the
 * sample sprint it is simulated. An item that already has one isn't given a second.
 */
export function rovoCreateActionItem(payload) {
  return run('rovo create-action-item', payload, async (projectKey) => {
    const which = await whichStory(projectKey, payload.sprint);
    if (which.message) return tell(which.message);
    const data = which.sample ? sampleStoryWithState() : await storyOf(projectKey, which.sprint.id);
    const { story } = data;
    const bottleneck = pickBottleneck(story, payload.fromKey);
    if (!bottleneck) {
      return tell(payload.fromKey ? `${String(payload.fromKey).trim()} isn't a bottleneck of ${story.sprint.name}.` : `${story.sprint.name} has no bottlenecks to create an action item for.`);
    }
    const existing = data.actions.created.find((c) => c.fromKey === bottleneck.key);
    if (existing) return { alreadyExists: { key: existing.key, fromBottleneck: bottleneck.key }, note: `${bottleneck.key} already has an action item (${existing.key}); no second one was created.` };

    const who = pickAssignee(payload, story.sprint.people);
    if (!who.ok) return tell(who.error);
    const suggestion = suggestActionItem(bottleneck, story);
    const title = String(payload.title ?? '').trim() || suggestion.title;
    const item = { fromKey: bottleneck.key, title, description: suggestion.description, assigneeId: who.accountId, dueDate: payload.dueDate || null };
    const answer = which.sample ? sampleCreate(item) : await createActionItem(projectKey, which.sprint.id, item);
    const assignee = story.sprint.people.find((p) => p.id === who.accountId)?.name ?? 'unassigned';
    const result = {
      created: {
        key: answer.key,
        title,
        fromBottleneck: bottleneck.key,
        linkedAs: `relates to ${bottleneck.key}`,
        assignee,
        due: item.dueDate,
        sprint: answer.sprint ? answer.sprint.name : 'Backlog (there is no next sprint)',
        label: 'sprint-wrapped-action',
      },
      ...(answer.warnings.length > 0 && { warnings: answer.warnings }),
    };
    return which.sample ? sampleResult(which.framing, { simulated: 'Simulated: the sample sprint’s action items are not created in Jira.', ...result }) : result;
  });
}
