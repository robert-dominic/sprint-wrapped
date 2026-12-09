# 01 Home: tasks

- [x] 1. Read this spec. Confirm the agile API endpoints and scopes for boards and sprints via the Forge docs/MCP.
- [x] 2. `src/jira/boards.js` and `src/jira/sprints.js` (with pagination and the counts helper).
- [x] 3. `src/storage/cache.js` `hasStory`.
- [x] 4. Engine `formatRange` + tests (same year, different months, year change).
- [x] 5. Resolver `getSprints` in `src/index.js`; remove `ping`.
- [x] 6. `api.js` `getSprints(startAt)`.
- [x] 7. `screens/Home.jsx` with all states and badges; "Show older sprints".
- [x] 8. Wire Home into `App.jsx` with the two callbacks.
- [x] 9. Verify: `npm test`, frontend build, `forge lint`. Report in the CLAUDE.md format. Hand checks: the tab lists Sprint 0 and Sprint 1 from the Front-End Dev project with correct counts; the active sprint shows "In progress".
