# 01 Home: design

## Backend
- `src/jira/boards.js`: `getScrumBoardForProject(projectKey)` → board or null.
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
- Layout (plain, using tokens; real design comes later): title "Sprint Wrapped" in --font-head, subtitle "Pick a finished sprint to see its story.", "Try a sample sprint" link at the right, then rows as cards (--card background, radius 16).
- Progress bar: done ÷ total, accent --teal.
- Badges: Wrapped (teal tint), Not wrapped yet (neutral), In progress (greyed row).
- `App.jsx` holds the current screen in state; Home receives `onOpenSprint(id)` and `onOpenSample()` callbacks (they just log for now).
