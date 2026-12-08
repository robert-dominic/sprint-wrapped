# 01 Home: tasks

- [ ] 1. Read this spec. Confirm the agile API endpoints and scopes for boards and sprints via the Forge docs/MCP.
- [ ] 2. `src/jira/boards.js` and `src/jira/sprints.js` (with pagination and the counts helper).
- [ ] 3. `src/storage/cache.js` `hasStory`.
- [ ] 4. Engine `formatRange` + tests (same year, different months, year change).
- [ ] 5. Resolver `getSprints` in `src/index.js`; remove `ping`.
- [ ] 6. `api.js` `getSprints(startAt)`.
- [ ] 7. `screens/Home.jsx` with all states and badges; "Show older sprints".
- [ ] 8. Wire Home into `App.jsx` with the two callbacks.
- [ ] 9. Verify: `npm test`, frontend build, `forge lint`. Report in the CLAUDE.md format. Hand checks: the tab lists Sprint 0 and Sprint 1 from the Front-End Dev project with correct counts; the active sprint shows "In progress".
