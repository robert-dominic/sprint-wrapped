import { describe, it, expect, vi, beforeEach } from 'vitest';

// The demo site has no Scrum project with sprints: these paths must work with no Jira data.
vi.mock('../../src/jira/boards.js', () => ({ getSprintBoardForProject: vi.fn() }));
vi.mock('../../src/jira/projects.js', () => ({ listProjects: vi.fn() }));
vi.mock('../../src/actions/handlers.js', () => ({ storyWithState: vi.fn(), createActionItem: vi.fn() }));
vi.mock('../../src/jira/sprints.js', () => ({ listAllSprints: vi.fn(), nextSprintAfter: vi.fn(), getSprint: vi.fn(), pastSprints: vi.fn(), getSprintCounts: vi.fn() }));
vi.mock('../../src/storage/cache.js', () => ({ hasStory: vi.fn(), getPart: vi.fn(), getStory: vi.fn(), savePart: vi.fn(), deleteParts: vi.fn(), saveStory: vi.fn() }));

const boards = await import('../../src/jira/boards.js');
const projects = await import('../../src/jira/projects.js');
const real = await import('../../src/actions/handlers.js');
const { buildStory } = await import('../../src/engine/index.js');
const { sampleSprint } = await import('../../src/sample/sampleSprint.js');
const sprints = await import('../../src/jira/sprints.js');
const { rovoListSprints, rovoGetSprintStory, rovoCreateActionItem } = await import('../../src/rovo/handlers.js');
const { SAMPLE_ASKED, SAMPLE_NO_PROJECT, SAMPLE_NO_SPRINTS, SAMPLE_KEYS, sampleForMissingProject } = await import('../../src/rovo/resolve.js');

/** A sample answer must lead with its framing. */
const expectFramed = (answer, framing) => {
  expect(Object.keys(answer).slice(0, 3)).toEqual(['note', 'sayFirst', 'itemKeys']);
  expect(answer).toMatchObject({ note: framing.note, sayFirst: framing.sayFirst, itemKeys: SAMPLE_KEYS, sample: true });
  expect(answer.note.startsWith('SAMPLE DATA:')).toBe(true);
};

/** What jira/request.js throws when Jira answers 400 for an unknown project key. */
const noProject = (key) =>
  Object.assign(new Error('Jira request failed (400)'), { status: 400, jiraMessage: `{"errorMessages":["No project could be found with key '${key}'."],"errors":{}}` });

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});

describe('Rovo actions on the sample sprint', () => {
  it('get-sprint-story "sample" gives the sample story and says it is sample data', async () => {
    const answer = await rovoGetSprintStory({ sprint: 'sample' });
    expectFramed(answer, SAMPLE_ASKED);
    expect(answer).toMatchObject({ sprint: { name: 'Sprint 4' }, delivery: { finishedPct: 82 }, velocity: { thisSprint: 18, usual: 12, differenceFromUsual: 6 } });
    expect(answer.bottlenecks.items.shown[0].timesTheUsual).toBe(3.6);
    expect(boards.getSprintBoardForProject).not.toHaveBeenCalled();
  });

  it('"the last sprint" with no project falls back to the sample, saying so', async () => {
    expectFramed(await rovoGetSprintStory({}), SAMPLE_NO_PROJECT);
  });

  it('"the last sprint" in a project with no sprint board falls back to the sample, saying so', async () => {
    boards.getSprintBoardForProject.mockResolvedValue(null);
    expectFramed(await rovoGetSprintStory({ context: { jira: { projectKey: 'KAN' } } }), SAMPLE_NO_SPRINTS);
  });

  it('"the last sprint" in a project whose board has no finished sprint falls back to the sample', async () => {
    boards.getSprintBoardForProject.mockResolvedValue({ id: 1, name: 'Board' });
    sprints.listAllSprints.mockResolvedValue([{ id: 3, name: 'S1', state: 'active', start: '2026-12-14T09:00:00Z' }]);
    expectFramed(await rovoGetSprintStory({ projectKey: 'SCRUM' }), SAMPLE_NO_SPRINTS);
  });

  it('a named sprint without a project asks for the project', async () => {
    expect(await rovoGetSprintStory({ sprint: 'Sprint 9' })).toEqual({ ok: false, message: 'Which Jira project is this sprint in? Tell me its key.' });
  });

  it('create-action-item on the sample is simulated, for the worst bottleneck by default', async () => {
    const answer = await rovoCreateActionItem({ sprint: 'sample' });
    expectFramed(answer, SAMPLE_ASKED);
    expect(answer).toMatchObject({
      created: { key: 'SAMPLE-107', fromBottleneck: 'SCRUM-7', title: 'Unblock reviews: SCRUM-7 waited 6 days in review', sprint: 'Sprint 5', assignee: 'unassigned' },
    });
    expect(answer.simulated).toMatch(/^Simulated/);
  });

  it('create-action-item on the sample with a named bottleneck, person and due date', async () => {
    const answer = await rovoCreateActionItem({ sprint: 'sample', fromKey: 'scrum-9', assigneeName: 'Ada', dueDate: '2026-12-31', title: 'Pair on reviews' });
    expect(answer.created).toMatchObject({ key: 'SAMPLE-109', fromBottleneck: 'SCRUM-9', assignee: 'Ada', due: '2026-12-31', title: 'Pair on reviews' });
  });

  it('create-action-item explains a bad bottleneck, person or date', async () => {
    expect(await rovoCreateActionItem({ sprint: 'sample', fromKey: 'SCRUM-1' })).toEqual({ ok: false, message: "SCRUM-1 isn't a bottleneck of Sprint 4." });
    expect(await rovoCreateActionItem({ sprint: 'sample', assigneeName: 'Zed' })).toMatchObject({ ok: false, message: expect.stringMatching(/isn’t one of the people/) });
    expect(await rovoCreateActionItem({ sprint: 'sample', dueDate: 'next Friday' })).toMatchObject({ ok: false, message: expect.any(String) });
  });

  it('list-sprints offers the sample when the project has no sprint board', async () => {
    boards.getSprintBoardForProject.mockResolvedValue(null);
    expect(await rovoListSprints({ projectKey: 'KAN' })).toMatchObject({ project: 'KAN', sprints: [], sampleSprint: 'sample' });
    expect(await rovoListSprints({})).toMatchObject({ project: null, sampleSprint: 'sample', note: expect.stringMatching(/^No Jira project was named/) });
  });

  it('a failed Jira call becomes a message, never a thrown error', async () => {
    boards.getSprintBoardForProject.mockRejectedValue(new Error('Jira request failed (404)'));
    expect(await rovoGetSprintStory({ projectKey: 'NOPE', sprint: 'Sprint 2' })).toMatchObject({ ok: false, message: expect.stringMatching(/^There's no project NOPE on this site\./) });
  });

  it('any other failure is a plain message too, never a thrown error', async () => {
    boards.getSprintBoardForProject.mockResolvedValue({ id: 1, name: 'Board' });
    sprints.listAllSprints.mockRejectedValue(new TypeError('boom'));
    expect(await rovoGetSprintStory({ projectKey: 'ABC' })).toEqual({ ok: false, message: "Jira didn't answer as expected, so I couldn't finish this. Try again in a moment." });
    expect(await rovoListSprints(undefined)).toMatchObject({ project: null, sampleSprint: 'sample' });
    for (const answer of [await rovoCreateActionItem({ projectKey: 'ABC' }), await rovoListSprints({ projectKey: 'ABC' })]) {
      expect(answer).toMatchObject({ ok: false, message: expect.any(String) });
    }
  });
});

describe('Rovo actions when the project key is not on this site', () => {
  beforeEach(() => {
    boards.getSprintBoardForProject.mockRejectedValue(noProject('SCRUM'));
    projects.listProjects.mockResolvedValue([{ key: 'KAN', name: 'Kanban demo' }, { key: 'OPS', name: 'Operations' }]);
  });

  it('"the last sprint" (or no sprint) falls back to the sample, saying there is no such project', async () => {
    for (const sprint of [undefined, '', 'last sprint']) {
      const answer = await rovoGetSprintStory({ projectKey: 'SCRUM', sprint });
      expectFramed(answer, sampleForMissingProject('SCRUM'));
      expect(answer.sprint.name).toBe('Sprint 4');
    }
    expect(sampleForMissingProject('SCRUM').note).toBe("SAMPLE DATA: there's no project SCRUM on this site, so this is Sprint Wrapped’s built-in sample sprint (made-up data).");
  });

  it('create-action-item for the last sprint falls back to the simulated sample too', async () => {
    const answer = await rovoCreateActionItem({ projectKey: 'SCRUM' });
    expectFramed(answer, sampleForMissingProject('SCRUM'));
    expect(answer.created.key).toBe('SAMPLE-107');
  });

  it('a named sprint gets a clear message with the projects that exist', async () => {
    expect(await rovoGetSprintStory({ projectKey: 'SCRUM', sprint: 'SCRUM Sprint 1' })).toEqual({
      ok: false,
      message: "There's no project SCRUM on this site. Projects on this site: KAN (Kanban demo), OPS (Operations).",
    });
  });

  it('list-sprints says so and lists the projects there are, offering the sample', async () => {
    expect(await rovoListSprints({ projectKey: 'SCRUM' })).toEqual({
      ok: false,
      message: "There's no project SCRUM on this site. Projects on this site: KAN (Kanban demo), OPS (Operations).",
      project: null,
      sprints: [],
      projectsOnThisSite: [{ key: 'KAN', name: 'Kanban demo' }, { key: 'OPS', name: 'Operations' }],
      sampleSprint: 'sample',
    });
  });

  it('when the projects cannot be listed, the message still says the project is missing', async () => {
    projects.listProjects.mockRejectedValue(new Error('Jira request failed (500)'));
    expect(await rovoGetSprintStory({ projectKey: 'SCRUM', sprint: 'Sprint 3' })).toEqual({ ok: false, message: "There's no project SCRUM on this site." });
  });

  it('a 404 for the project counts as not found too', async () => {
    boards.getSprintBoardForProject.mockRejectedValue(Object.assign(new Error('Jira request failed (404)'), { status: 404, jiraMessage: '' }));
    expectFramed(await rovoGetSprintStory({ projectKey: 'SCRUM' }), sampleForMissingProject('SCRUM'));
  });
});

describe('Rovo actions on a real sprint', () => {
  it('carry no sample framing: no SAMPLE DATA note, no sayFirst, not marked sample', async () => {
    boards.getSprintBoardForProject.mockResolvedValue({ id: 1, name: 'Board' });
    sprints.listAllSprints.mockResolvedValue([{ id: 6, name: 'Team Sprint 1', state: 'closed', start: '2026-12-01T09:00:00Z', completed: '2026-12-12T17:00:00Z' }]);
    real.storyWithState.mockResolvedValue({ story: buildStory(sampleSprint), goals: {}, actions: { created: [], reassigned: [] } });
    const answer = await rovoGetSprintStory({ projectKey: 'ABC' });
    expect(answer.sample).toBe(false);
    expect(answer).not.toHaveProperty('sayFirst');
    expect(answer).not.toHaveProperty('note');
    expect(answer).not.toHaveProperty('itemKeys');
    expect(answer.project).toBe('ABC');
  });
});
