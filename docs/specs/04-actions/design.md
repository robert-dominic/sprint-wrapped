# 04 Actions: design

Confirm endpoints and payloads via the Forge docs/MCP. Record any change under "Decisions made while building".

## Engine (pure, tested)
- `util/plural.js`: `plural(n, 'item')` → "1 item" / "2 items"; irregulars (person/people). Replace hard-coded strings.
- `actions/suggest.js`: `suggestActionItem(bottleneck, story)` → `{ title, description }`, with plain text and real numbers.
- `actions/payloads.js`: builders for the Jira payloads: create issue (with ADF description), issue link, comment body (ADF), add-to-sprint body. Tested.
- Quality slide: add `all` (every reported bug with key, summary, priority, assigneeId, status 'fixed' | 'open', doneAt).
- Check that scope, bottlenecks and unfinished already carry their full lists. Add whatever is missing.

## Jira (`src/jira/actions.js`, `src/jira/users.js`), all as the user
- `getIssueTypes` (exists) → pick Task, else the default standard type.
- `createIssue(fields)` → key.
- `linkIssues(newKey, fromKey)`: link type "Relates" (find it by name from the link types list; fall back to the first type).
- `addToSprint(sprintId, [key])` (agile).
- `assign(key, accountId)`.
- `addComment(key, adfBody)`.
- `assignableUsers(projectKey, issueKey)`: the assignable user search, exclude apps; up to 50.
- `openItemsInSprint(sprintId)`: one JQL query (`sprint = X AND statusCategory != Done`) with assignee only; count per person in code.
- Fix `sprints.nextSprintAfter`: exclude the current id and closed sprints; active first, then future by board order.

## Storage (`src/storage/`)
- `actions:{sprintId}` → `{ created: [{ fromKey, key, title, assigneeId, at }], reassigned: [{ key, from, to, at }] }`.
- `goals:{sprintId}` → `{ [goalIndex]: 'hit' | 'missed' }`.

## Resolvers
- `getStory({ sprintId })` → `{ story, goals, actions }`.
- `suggestAction({ sprintId, fromKey })` → `{ title, description, nextSprint }`.
- `createActionItem({ sprintId, fromKey, title, description, assigneeId, dueDate })` → `{ key, url, sprint | null }`. Validate the title (required, ≤ 255) and that fromKey is one of the story's bottlenecks.
- `getAssignees({ sprintId, issueKey })` → `[{ accountId, name, avatarUrl, openInNext }]`.
- `reassign({ sprintId, issueKey, accountId, note })` → `{ key, assigneeId }`. Validate that issueKey is one of the story's unfinished items.
- `setGoal({ sprintId, index, value: 'hit' | 'missed' | null })`.
- Every resolver checks that the sprint belongs to this project's board (as spec 03 does). The sample story's actions are simulated (no Jira writes) and return fake keys clearly marked `sample: true`.

## Errors (`src/jira/errors.js`)
Map 401/403/404/400 to human messages per action. Never swallow an error.

## StoryCheck (temporary)
Minimal forms that call the resolvers and show the results; after an action, refresh `getStory`.

## Decisions made while building
- **Endpoints confirmed** (Forge MCP), all on scopes already in the manifest:
  - `POST /rest/api/3/issue`, `POST /rest/api/3/issueLink`, `PUT /rest/api/3/issue/{key}/assignee` and `POST /rest/api/3/issue/{key}/comment` use `write:jira-work`.
  - `GET /rest/api/3/issueLinkType` uses `read:jira-work`.
  - `POST /rest/agile/1.0/sprint/{id}/issue` uses `write:sprint:jira-software`.
  - `GET /rest/api/3/user/assignable/search` uses `read:jira-user`.
  - No manifest change.
- **Empty success bodies:** assign and move-to-sprint answer 204 and link answers 201 with no body. `tryRequest` now reads the text and returns `data: null` when it is empty. It also allows PUT.
- **Assignable users:** the docs call `query` required, but Jira answers `issueKey` alone with everyone assignable. We send it without `query`, and on a 400 retry once with an empty `query`. Only active `atlassian` accounts are kept, up to 50.
- **Work type:** read from `GET /rest/api/3/project/{key}/statuses` (it lists the project's issue types). We use Task, else the first standard type that isn't a sub-task or an Epic; that list doesn't mark a default type.
- **Create body:** the assignee is sent as `{ id: accountId }` (v3), the due date as `duedate: YYYY-MM-DD`, and the description as ADF (blank line = paragraph, newline = hard break).
- **Link:** the "Relates" type by name, else the first type. The new item is the inward issue and the stuck item the outward one (Relates reads the same both ways).
- **Errors:** an `ActionError` gives the resolver answer `{ ok: false, message }` instead of a thrown error, so the frontend reliably gets the human message. It is logged as `<resolver> refused` with the status; the Jira call itself is logged by `jiraError` with the path, status and Jira's message. Validation failures (title, due date, note, unknown item) use the same shape.
- **Partial success:** once the work item is created, a failed link or sprint move doesn't undo it. The item is remembered, and the answer lists `warnings`. The same applies to the comment after a reassign.
- **Next sprint:** read live when the action runs (a sprint may have started since the wrap), in Jira's board order. The cached story's `nextSprint` only names where unfinished work went. `went` comes from each item's Sprint history, not from `nextSprint`, so it was already right; only its sprint name depends on it.
- **Bottleneck `group`** (waiting / working / review) was added to each bottleneck, so the suggestion can word the title ("Unblock reviews: …", "Start work sooner: …", "Unstick work: …").
- **getAssignees** answers `{ ok, nextSprint, people: [{ accountId, name, avatarUrl, openInNext }] }`, with the sprint, so the UI can say "2 items in Sprint 5". Counts come from one JQL search (`sprint = next AND statusCategory != Done`, sub-tasks left out).
- **Reassign `from`:** the previous reassignment's `to`, else the assignee at completion from the story. Storage keeps one entry per item with the first `from`.
- **Sample:** resolvers take `{ sample: true }` instead of a sprint id. They run the same checks, call no Jira API and save nothing. Created keys are `SAMPLE-<100 + n>`. The load per person comes from the sample's carried-over items. `getSampleStory` now answers in the `getStory` shape (`{ story, goals, actions, sample: true }`).
- **StoryCheck:** after an action, the change shows at once; for a real sprint the saved state is then reloaded with `getStory`. If that reload fails, the screen says so instead of hiding it.
- **Plurals:** engine sentences use `util/plural.js`. The frontend has its own tiny `plural.js`, because it can't import from `src/`. The only singular case that can't happen (open bugs is at least 2 before that sentence is used) was left as it was.
- **Story version** raised to 2, because the story shape changed (bottleneck `group`, quality `all`, plural wording). Stories wrapped by spec 03 count as not wrapped and are wrapped again when opened.
