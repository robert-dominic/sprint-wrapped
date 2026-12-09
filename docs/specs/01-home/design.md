# 01 Home: design

## Backend
- `src/jira/boards.js`: `getSprintBoardForProject(projectKey, contextBoardId)` → board or null.
  - Lists all the project's boards (`GET /rest/agile/1.0/board?projectKeyOrId=`, no type filter).
  - Probes each board, context board (`extension.board.id`) first, with `GET /rest/agile/1.0/board/{id}/sprint?state=active,closed&maxResults=1` (`probeSprints` in `sprints.js`, as the user; needs only board view, not admin):
    - 200 → supports sprints; has sprints if any value came back. Stop at the first board with sprints.
    - 400 whose message mentions sprints (Jira: "The board does not support sprints", i.e. Kanban) → doesn't support sprints.
    - Any other failure → logged and thrown (Home shows "Try again").
  - Pick: first board with sprints, else first board that supports sprints, else null.
  - No board-type check and no `/board/{id}/features` call: the features check missed sprints on a team-managed board (type `simple`) in testing, and it needs board-admin rights.
  - Pure rules (`isNoSprintSupport`, `preferBoard`, `pickSprintBoard`) live in `src/jira/boardRules.js`, tested in `test/jira/`.
  - Logs each probe (`id:type supported hasSprints`), so `forge logs` shows why a board was or wasn't picked.
- `src/jira/request.js`: `tryGetJson` returns `{ ok, data | status, message }`; `getJson` logs `{ path, status, message }` and throws on a non-2xx answer (`jiraError` does the logging). The resolver logs and re-throws, so Home shows "Try again". A failed call never becomes `board: null`.
- Project key: `context.extension.project.key` (confirmed for `jira:projectPage`); the resolver throws if it is missing.
- `src/jira/sprints.js`: `listSprints(boardId, { startAt, maxResults })` → sprints (states closed + active), and `getSprintCounts(sprintId)` → `{ done, total }` using the Done status category.
  - Counts for many sprints can be slow. Fetch counts only for the page being shown (20) and run them in parallel with a small concurrency limit.
- `src/storage/cache.js`: `hasStory(sprintId)` → boolean (stories are written in a later spec; for now it always returns false unless a key exists).
- Resolver `getSprints({ startAt })` returns:
```
{ board: { id, name } | null,
  sprints: [ { id, name, state: 'active' | 'closed', start, end, completed, done, total, wrapped } ],
  hasMore: boolean }
```
- Engine helper (pure, tested): `formatRange(start, end)` → "Nov 23 – Dec 6" (adds the year only if the two dates are in different years).

## Frontend
- `screens/Home.jsx` with the states from requirements.
- Layout (plain; real design comes later): no heading (Jira shows the app name). One row: subtitle "Pick a finished sprint to see its story." left, "Try a sample sprint" link right. Then rows as cards (radius 16).
- Colours: Jira design tokens (`--ds-*`), not `tokens.css` colours (see the theme rule in tech.md).
- Progress bar: done ÷ total, Jira's teal accent token.
- Badges: Wrapped (teal tint), Not wrapped yet (neutral), In progress (greyed row).
- `App.jsx` holds the current screen in state; Home receives `onOpenSprint(id)` and `onOpenSample()` callbacks (they just log for now).
