/**
 * Raw Jira responses → engine input (pure). Shapes follow the documented responses of
 * GET /rest/agile/1.0/sprint/{id}, GET /rest/api/3/project/{key}/statuses,
 * GET /rest/agile/1.0/board/{id}/configuration, POST /rest/api/3/search/jql and
 * POST /rest/api/3/changelog/bulkfetch.
 */
import { assigneeAt } from './util/history.js';

/** Jira status category keys → engine categories. */
const CATEGORY = { new: 'todo', indeterminate: 'inprogress', done: 'done' };

/**
 * A Jira time (ISO string with an offset like +0000, or epoch seconds/ms) → ISO string (UTC).
 * @param {string | number} value
 * @returns {string}
 */
export function toIso(value) {
  if (typeof value === 'number') return new Date(value < 1e12 ? value * 1000 : value).toISOString();
  return new Date(value).toISOString();
}

/**
 * Bulk changelog pages → histories per issue id, oldest first, without duplicates (the first copy
 * of a history id wins).
 * One issue's histories can be split across pages; they are merged here.
 * @param {Array<{ issueChangeLogs?: Array<{ issueId: string, changeHistories?: any[] }> }>} pages
 * @returns {Object<string, any[]>}
 */
export function mergeChangelogPages(pages) {
  /** @type {Object<string, Map<string, any>>} */
  const byIssue = {};
  for (const page of pages) {
    for (const log of page.issueChangeLogs ?? []) {
      const histories = (byIssue[String(log.issueId)] ??= new Map());
      for (const h of log.changeHistories ?? []) if (!histories.has(String(h.id))) histories.set(String(h.id), h);
    }
  }
  const result = {};
  for (const [issueId, histories] of Object.entries(byIssue)) {
    result[issueId] = [...histories.values()].sort((a, b) => Date.parse(toIso(a.created)) - Date.parse(toIso(b.created)));
  }
  return result;
}

/**
 * Project statuses (per issue type) → status map and whether the project has a Bug type.
 * @param {Array<{ name: string, subtask?: boolean, statuses: Array<{ id: string, name: string, statusCategory: { key: string } }> }>} raw
 * @returns {{ statuses: Object<string, { name: string, category: import('./types.js').Category }>, hasBugType: boolean }}
 */
export function normalizeStatuses(raw) {
  const statuses = {};
  for (const type of raw) {
    for (const s of type.statuses) {
      statuses[String(s.id)] = { name: s.name, category: CATEGORY[s.statusCategory?.key] ?? 'todo' };
    }
  }
  return { statuses, hasBugType: raw.some((t) => isBugType(t.name)) };
}

/** @param {string | undefined} name */
const isBugType = (name) => String(name ?? '').toLowerCase() === 'bug';

/**
 * All statuses of the site (GET /rest/api/3/status) → id → { name, category }.
 * @param {Array<{ id: string, name: string, statusCategory?: { key: string } }>} raw
 * @returns {Object<string, { name: string, category: import('./types.js').Category }>}
 */
export function statusMap(raw) {
  const statuses = {};
  for (const s of raw) statuses[String(s.id)] = { name: s.name, category: CATEGORY[s.statusCategory?.key] ?? 'todo' };
  return statuses;
}

/**
 * Statuses seen on searched issues (their current status with its category), for items from
 * other projects that the project's status list doesn't name.
 * @param {Array<{ fields: any }>} rawIssues
 * @returns {Object<string, { name: string, category: import('./types.js').Category }>}
 */
export function statusesFromIssues(rawIssues) {
  const statuses = {};
  for (const { fields } of rawIssues) {
    const s = fields.status;
    if (s?.id) statuses[String(s.id)] = { name: s.name, category: CATEGORY[s.statusCategory?.key] ?? 'todo' };
  }
  return statuses;
}

/**
 * Board configuration columns → engine columns. A column's category is done when all its
 * statuses are Done, todo when all are To Do, else inprogress. Columns without statuses are dropped.
 * @param {Array<{ name: string, statuses?: Array<{ id: string }> }>} rawColumns columnConfig.columns
 * @param {Object<string, { category: import('./types.js').Category }>} statuses
 * @returns {import('./types.js').Column[]}
 */
export function normalizeColumns(rawColumns, statuses) {
  return rawColumns
    .filter((c) => (c.statuses ?? []).length > 0)
    .map((c) => {
      const statusIds = c.statuses.map((s) => String(s.id));
      const categories = statusIds.map((id) => statuses[id]?.category ?? 'todo');
      const all = (cat) => categories.every((x) => x === cat);
      return { name: c.name, statusIds, category: all('done') ? 'done' : all('todo') ? 'todo' : 'inprogress' };
    });
}

/**
 * Agile sprint → engine sprint.
 * @param {{ id: number, name: string, goal?: string, startDate?: string, endDate?: string, completeDate?: string }} raw
 * @param {{ id: number, name: string } | null} nextSprint
 * @returns {import('./types.js').SprintInput}
 */
export function normalizeSprint(raw, nextSprint) {
  return {
    id: raw.id,
    name: raw.name,
    goal: raw.goal ?? '',
    start: toIso(raw.startDate),
    completed: toIso(raw.completeDate),
    plannedEnd: raw.endDate ? toIso(raw.endDate) : null,
    nextSprint,
  };
}

/** @param {string | null | undefined} value "1, 2" → ['1', '2'] */
const idList = (value) =>
  String(value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

/** An own property (a changelog item's `toString` key would otherwise find Object.prototype.toString). */
const own = (obj, key) => (Object.hasOwn(obj, key) ? obj[key] : undefined);

/** @param {string | null | undefined} value "5" → 5, "" → null */
const pointsValue = (value) => {
  if (value == null || value === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

/**
 * Collects people (account id → Person) from Jira user objects; the first record of a person wins,
 * so issue fields (which carry avatars) are added before changelog authors.
 * @param {Object<string, import('./types.js').Person>} people
 * @param {any} user
 */
function addPerson(people, user) {
  if (!user?.accountId || people[user.accountId]) return;
  people[user.accountId] = {
    name: user.displayName ?? 'Unknown',
    avatarUrl: user.avatarUrls?.['48x48'] ?? null,
    isApp: user.accountType === 'app',
  };
}

/**
 * Changelog histories → the engine's sorted history lists.
 * @param {any[]} histories
 * @param {{ sprintFieldId: string | null, pointsFieldIds: string[] }} fields
 */
function readHistories(histories, fields) {
  const statusHistory = [];
  const sprintHistory = [];
  const assigneeHistory = [];
  const pointsHistory = [];
  for (const h of histories) {
    const at = toIso(h.created);
    const by = h.author?.accountId ?? null;
    for (const item of h.items ?? []) {
      const id = item.fieldId ?? item.field;
      if (id === 'status') statusHistory.push({ at, from: String(item.from), to: String(item.to), by });
      else if (id === 'assignee') assigneeHistory.push({ at, from: item.from ?? null, to: item.to ?? null, by });
      else if (fields.sprintFieldId && id === fields.sprintFieldId) {
        sprintHistory.push({ at, sprintIdsBefore: idList(item.from), sprintIdsAfter: idList(item.to), by });
      } else if (fields.pointsFieldIds.includes(id)) {
        pointsHistory.push({ at, from: pointsValue(own(item, 'fromString') ?? item.from), to: pointsValue(own(item, 'toString') ?? item.to) });
      }
    }
  }
  return { statusHistory, sprintHistory, assigneeHistory, pointsHistory };
}

/**
 * Searched issues + their changelogs → engine issues and the people seen in them.
 * Authors missing from a change or comment (automation) are kept as `by: null`, which the
 * engine treats as no person.
 * @param {Array<{ id: string, key: string, fields: any }>} rawIssues
 * @param {Object<string, any[]>} changelogs histories by issue id (mergeChangelogPages)
 * @param {{ sprintFieldId: string | null, pointsFieldIds: string[] }} fields
 * @param {string} completedIso sprint completion, for the assignee at completion
 * @returns {{ issues: import('./types.js').IssueInput[], people: Object<string, import('./types.js').Person> }}
 */
export function normalizeIssues(rawIssues, changelogs, fields, completedIso) {
  const people = {};
  const issues = rawIssues.map((raw) => {
    const f = raw.fields;
    const histories = changelogs[String(raw.id)] ?? [];
    addPerson(people, f.assignee);
    addPerson(people, f.creator);
    for (const h of histories) addPerson(people, h.author);
    const comments = (f.comment?.comments ?? []).map((c) => {
      addPerson(people, c.author);
      return { at: toIso(c.created), by: c.author?.accountId ?? null };
    });
    const history = readHistories(histories, fields);
    const points = fields.pointsFieldIds.map((id) => pointsValue(f[id])).find((p) => p != null) ?? null;
    const issue = {
      key: raw.key,
      summary: f.summary ?? '',
      type: f.issuetype?.name ?? '',
      isBug: isBugType(f.issuetype?.name),
      isSubtask: Boolean(f.issuetype?.subtask),
      points,
      pointsHistory: history.pointsHistory,
      assigneeId: f.assignee?.accountId ?? null,
      creatorId: f.creator?.accountId ?? null,
      created: toIso(f.created),
      initialStatus: history.statusHistory.length ? history.statusHistory[0].from : String(f.status?.id),
      statusHistory: history.statusHistory,
      sprintHistory: history.sprintHistory,
      assigneeHistory: history.assigneeHistory,
      comments,
    };
    return { ...issue, assigneeId: assigneeAt(issue, completedIso) };
  });
  return { issues, people };
}

/**
 * Searched Bugs + status changelogs → bugs created inside the sprint window, with when they
 * first reached a Done-category status (created straight into Done counts as done at creation).
 * @param {Array<{ id: string, key: string, fields: any }>} rawBugs
 * @param {Object<string, any[]>} changelogs
 * @param {Object<string, { category: import('./types.js').Category }>} statuses
 * @param {string} startIso
 * @param {string} completedIso
 * @returns {import('./types.js').BugReported[]}
 */
export function normalizeBugs(rawBugs, changelogs, statuses, startIso, completedIso) {
  const start = Date.parse(startIso);
  const end = Date.parse(completedIso);
  const isDone = (id) => statuses[String(id)]?.category === 'done';
  return rawBugs
    .filter((raw) => {
      const created = Date.parse(toIso(raw.fields.created));
      return created >= start && created <= end;
    })
    .map((raw) => {
      const f = raw.fields;
      const changes = (changelogs[String(raw.id)] ?? []).flatMap((h) =>
        (h.items ?? []).filter((i) => (i.fieldId ?? i.field) === 'status').map((i) => ({ at: toIso(h.created), from: i.from, to: i.to }))
      );
      const initial = changes.length ? changes[0].from : f.status?.id;
      const doneAt = isDone(initial) ? toIso(f.created) : (changes.find((c) => isDone(c.to))?.at ?? null);
      return {
        key: raw.key,
        summary: f.summary ?? '',
        created: toIso(f.created),
        doneAt,
        priority: f.priority?.name ?? null,
        assigneeId: f.assignee?.accountId ?? null,
      };
    });
}

/**
 * Whether an issue was in a sprint at any moment, by its Sprint field history and current value.
 * Used to find items removed from the sprint (they no longer match `sprint = id`).
 * @param {any[]} histories
 * @param {string | null} sprintFieldId
 * @param {number | string} sprintId
 * @returns {boolean}
 */
export function wasEverInSprint(histories, sprintFieldId, sprintId) {
  const id = String(sprintId);
  return histories.some((h) =>
    (h.items ?? []).some(
      (i) => (i.fieldId ?? i.field) === sprintFieldId && (idList(i.from).includes(id) || idList(i.to).includes(id))
    )
  );
}

/**
 * Status category of an item at time t, replayed from its status changes.
 * @param {string} currentStatusId
 * @param {any[]} histories
 * @param {string} tIso
 * @param {Object<string, { category: import('./types.js').Category }>} statuses
 * @returns {import('./types.js').Category | null} null when the status is unknown
 */
export function categoryAt(currentStatusId, histories, tIso, statuses) {
  const t = Date.parse(tIso);
  const changes = histories.flatMap((h) =>
    (h.items ?? []).filter((i) => (i.fieldId ?? i.field) === 'status').map((i) => ({ at: Date.parse(toIso(h.created)), from: i.from, to: i.to }))
  );
  let status = changes.length ? changes[0].from : currentStatusId;
  for (const c of changes) {
    if (c.at > t) break;
    status = c.to;
  }
  return statuses[String(status)]?.category ?? null;
}

/**
 * Finished items at a sprint's completion and the share that were Bugs.
 * @param {Array<{ id: string, fields: any }>} rawIssues items in the sprint (sub-tasks already excluded)
 * @param {Object<string, any[]>} changelogs status histories by issue id
 * @param {string} completedIso
 * @param {Object<string, { category: import('./types.js').Category }>} statuses
 * @returns {{ done: number, total: number, bugFixShare: number | null }}
 */
export function countAtCompletion(rawIssues, changelogs, completedIso, statuses) {
  statuses = { ...statusesFromIssues(rawIssues), ...statuses };
  const done = rawIssues.filter(
    (raw) => categoryAt(String(raw.fields.status?.id), changelogs[String(raw.id)] ?? [], completedIso, statuses) === 'done'
  );
  const bugs = done.filter((raw) => isBugType(raw.fields.issuetype?.name)).length;
  return { done: done.length, total: rawIssues.length, bugFixShare: done.length ? bugs / done.length : null };
}
