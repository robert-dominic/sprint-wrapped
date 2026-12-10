# 04 Actions: tasks

- [x] 1. Read this spec. Confirm the create issue, issue link, add-to-sprint, assign, comment (ADF) and assignable user search endpoints via the Forge docs/MCP.
- [x] 2. Fix nextSprintAfter (+ tests: no next sprint, active, future, the sprint itself).
- [x] 3. plural.js and every sentence updated (+ tests).
- [x] 4. Engine: suggestActionItem, payload builders, quality `all` list, full lists check (+ tests).
- [x] 5. Jira writers and users (+ error mapping).
- [x] 6. Storage for actions and goals.
- [x] 7. Resolvers: getStory (new shape), suggestAction, createActionItem, getAssignees, reassign, setGoal; sample = simulated.
- [x] 8. StoryCheck: temporary controls for the three actions.
- [x] 9. Update product.md / tech.md / structure.md where needed.
- [x] 10. Verify: npm test, build, forge lint. Report in the CLAUDE.md format. Hand checks: Sprint 1's unfinished shows no next sprint; create an action item from SCRUM-3 (check Jira: new Task, linked, label, in the backlog since there is no next sprint); reassign SCRUM-4 to yourself with a note (check the comment); set a goal to Hit, reload, still Hit; on the sample sprint, actions don't touch Jira.
