# 03 Wrap: design

Confirm every endpoint, field and JQL function via the Forge docs/MCP before using it. Where these notes and the docs disagree, follow the docs and record the difference in "Decisions made while building".

## A. Engine changes
- `util/size.js`: replace the single unit with `{ unit: 'items', points: { reliable: boolean, coverage, missing } }`. reliable = ≥ 80% of items at completion have points.
- delivery: `finishedItems/totalItems/pct` (by items) + `points: { finished, total, missingCount } | null` (null unless reliable).
- unfinished: `count` + `points: { total, missingCount } | null`.
- velocity, team, quality, summary: items only.
- Input change: `issue.pointsHistory: [{ at, from, to }]`. `pointsAt(issue, t)` replays it (current `points` = value now).

## B. Data (`src/jira/`)
Reads as the user, except board configuration (asApp; the board id must come from the user-read board list, as tech.md says).
- `sprints.getSprint(id)`: name, goal, startDate, completeDate, endDate, state, board id.
- `sprints.nextSprintAfter(boardId, completed)`: first sprint on the board whose start ≥ completion, or a future sprint; null if none.
- `boards.getColumns(boardId)` (asApp): board configuration → columns with status ids.
- `meta.getStatuses(projectKey)` → id → { name, category } (category key new / indeterminate / done → todo / inprogress / done).
- `meta.getFields()` → the story-points field id(s) ("Story point estimate", "Story Points") and the Sprint field id. Cache per site in KVS for a day.
- `meta.getIssueTypes(projectKey)` → hasBugType.
- `issues.searchSprintIssues(sprintId)`: JQL `sprint = {id}` on the enhanced search endpoint (`/rest/api/3/search/jql`), paginated with nextPageToken; fields: summary, issuetype, status, assignee, creator, created, priority, parent, the points field(s), the Sprint field, comment; expand changelog. If an issue's changelog is truncated, fetch `/rest/api/3/issue/{key}/changelog` pages.
- `issues.searchBugsInWindow(projectKey, start, completed)`: Bugs created in the window, with changelog (for doneAt).
- `sprints.pastSprints(boardId, beforeSprint, limit 6)`: closed, newest first. Finished count per sprint at its completion via JQL: `sprint = X AND statusCategory = Done AND statusCategoryChangedDate <= "<completeDate>"`. Confirm the field exists for JQL. If it doesn't, fall back to changelog replay. bugFixShare the same way with `issuetype = Bug`.
- Use the same completion-time count for Home's "X of Y done" (fix from spec 01).
- Concurrency limit 5 (limit.js). Log every call that fails.

## Normalise (`src/engine/normalize.js`, pure)
Raw responses → engine input:
- statusHistory, sprintHistory (Sprint field from/to ids), assigneeHistory, pointsHistory, read from changelog items by field id.
- initialStatus = the first status change's `from`, or the current status if it never changed.
- comments → { at, by }.
- people: from assignee, creator, changelog authors and comment authors. isApp when accountType is "app" (or the author is missing, as with automation).
- Fixture JSON in `test/fixtures/jira/` shaped like the documented responses; tests for each history type, truncated-changelog merge, sub-task skip, app accounts.

## Wrap flow (resolvers in `src/index.js`, logic in `src/wrap/`)
State in KVS under `wrap:{sprintId}` (normalised input in parts, so it stays under the KVS value size limit; chunk if needed):
1. `wrapStep({ sprintId, step: 'read' })`: sprint, statuses, fields, sprint issues with full changelogs → save normalised issues.
2. `step: 'trace'`: columns, next sprint, past sprints, bug type, bugs in window → save.
3. `step: 'bottlenecks'`: load the input, run the engine's context + time/bottleneck parts (or the full engine; the step names are the user's view, and the split only needs to keep each call short).
4. `step: 'highlights'`: run `buildStory`, save `story:{sprintId}` with a schema version, delete the `wrap:` parts.
- `getStory({ sprintId })` → cached story or null. `rewrap` = delete `story:` and start again.
- `getSampleStory()` → `buildStory(sampleSprint)` (not cached).
- Each step returns `{ ok, step, ms, count }`, or throws a clear error with the step name.

## Frontend
- `screens/Wrapping.jsx`: calls the 4 steps in order, updates each row, shows the error with "Try again" (resumes at the failed step), and "Back to sprints".
- `screens/StoryCheck.jsx` (temporary): header with sprint name, range and unit note; one section per slide, listing its fields in plain language (lists as short tables); Re-wrap and Back buttons. Uses Jira design tokens, like Home.
- `App.jsx` routes: Home → (cached ? StoryCheck : Wrapping → StoryCheck). Sample → StoryCheck.
- Home shows "Wrapped" from `getSprints` (the cache check already exists).

## Decisions made while building
- **Changelogs:** `POST /rest/api/3/changelog/bulkfetch` instead of search `expand=changelog` plus per-issue `/issue/{key}/changelog` paging. It returns complete histories for up to 1000 issues per call, filtered to the fields we need (status, assignee, Sprint, points), paginated with nextPageToken. Pages can split one issue's histories; `mergeChangelogPages` merges them (the "truncated changelog" case).
- **Search:** `POST /rest/api/3/search/jql` (same endpoint, body instead of query string) so long field lists and JQL fit.
- **Removed items:** `sprint = {id}` only matches items still in the sprint. Items removed mid-sprint are found among project items updated since the day before the start and not in the sprint now, by their Sprint field history. Only their ids are fetched first; the full fields only for the ones that really were in the sprint.
- **Completion-time counts:** `statusCategoryChangedDate` isn't in the JQL docs, and `statusCategory = Done AND statusCategoryChangedDate <= completion` would miss reopened items and items Done before they were reopened. Counts replay status changelogs (bulkfetch, `status` only) to the completion time instead (`countAtCompletion`). Home's "X of Y done" uses the same for closed sprints; active sprints use the current status.
- **Statuses:** categories from `GET /rest/api/3/status` (whole site, so items from other projects in the sprint resolve). `meta.getIssueTypes` became `getHasBugType`, using `GET /rest/api/3/project/{key}/statuses` (it lists the project's issue types).
- **Fields:** the points fields are number fields named "Story point estimate" or "Story Points" (the first with a value wins); the Sprint field is the one with schema `com.pyxis.greenhopper.jira:gh-sprint`. Changelog points use `fromString`/`toString`.
- **Changelog times** may be ISO strings with an offset or epoch numbers (the bulkfetch example shows a number); `toIso` reads both.
- **Assignee** on an engine item is the assignee at completion (replayed), as types.js says.
- **People:** an author missing from a change or comment (automation) becomes `by: null`, which the engine treats as no person; it isn't added to people. App accounts (`accountType: "app"`) are kept with `isApp: true` and excluded by the engine.
- **Bugs reported:** searched with a day of margin on each side of the window (JQL dates are days), then filtered to the exact window. `doneAt` = the first move into a Done-category status, or creation if created straight into Done.
- **Board columns** are read as the app, but only for a board found in the project's board list read as the user. Every step and `getStory`/`rewrap` checks that the sprint's board is a board of this project, because the sprint id comes from the frontend. A column's category: done when all its statuses are Done, todo when all are To Do, else inprogress; columns without statuses are dropped.
- **Saved parts:** `wrap:{id}:read` (sprint, statuses used, all statuses, people, issues) and `wrap:{id}:trace` (columns, next sprint, past sprints, Bug type, bugs). The `bottlenecks` step checks the bottleneck rule on the saved data and saves nothing; `highlights` builds and saves the story and deletes the parts.
- **Story cache** has a `version` (`STORY_VERSION`); a story of another version counts as not wrapped.
- **Wrapping screen** also opens a cached story (getStory first when Home says "Wrapped"), and does the Re-wrap delete, so all loading errors use its one error state. "Try again" resumes at the failed step, or repeats the cache check / rebuild if that failed.
- **StoryCheck** renders every slide field generically (camelCase keys as words, lists of objects as tables, account ids as names). The sample has no Re-wrap.
