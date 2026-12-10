# 03 Wrap: tasks

- [x] 1. Read this spec. Confirm endpoints, fields and JQL (search/jql, changelog, board configuration, statusCategoryChangedDate) via the Forge docs/MCP. Note any differences.
- [x] 2. Engine unit change (A): size.js, delivery, unfinished, velocity, team, quality, summary, pointsAt; update types, product.md, slide tests and sample targets.
- [x] 3. Jira readers (B): sprints, boards.getColumns (asApp), meta (statuses, fields, issue types), issues (sprint issues + full changelogs, bugs in window), pastSprints with completion-time counts.
- [x] 4. Home counts use completion-time Done (+ test for the JQL builder).
- [x] 5. normalize.js + Jira fixture JSON + tests.
- [x] 6. Wrap flow: src/wrap/, the 4 step resolvers, KVS parts (chunked), getStory, rewrap, getSampleStory, step logs with ms and count.
- [x] 7. Wrapping screen with steps, error + resume, back.
- [x] 8. StoryCheck screen (temporary) + routing in App.jsx; remove the console.log callbacks.
- [x] 9. Verify: npm test, build, forge lint. Report in the CLAUDE.md format. Hand checks: wrap Sprint 0 and Sprint 1, compare the numbers on StoryCheck with Jira (items per status, who did what), check each step's ms in `forge logs`, open a wrapped sprint again (instant), Re-wrap, Try a sample sprint.
