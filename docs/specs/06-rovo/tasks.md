# 06 Rovo agent: tasks

- [x] 1. Read this spec. Confirm rovo:agent and action module fields, the action context, input types, time limits and how to get Rovo on a test site, via the Forge docs/MCP.
- [x] 2. agentSummary.js (pure) + tests.
- [x] 3. Sprint resolution helper (name / id / latest / sample / ambiguous) + tests.
- [x] 4. Handlers: list-sprints, get-sprint-story (cache first, else wrap), create-action-item (reuses spec 04; sample = simulated).
- [x] 5. Manifest: rovo:agent with prompt and conversation starters, three action modules, functions. Check whether any new scope is needed.
- [x] 6. Update product.md / tech.md / structure.md (agent, testing site steps).
- [x] 7. Verify: npm test, build, forge lint. Report in the CLAUDE.md format, including whether forge install --upgrade is needed and exact steps to open the agent in Jira's Rovo chat. Hand checks: ask each conversation starter on SCRUM Sprint 1 and on the sample; ask about a sprint by name; create an action item from chat (confirm prompt appears, item lands in Jira); ask about a sprint that doesn't exist.
- [x] 8. Fix: unknown project key → sample fallback (last sprint) or a clear message with the site's projects (named sprint); no guessed keys in the prompt; no action ever throws. Tests in `test/rovo/`.
- [x] 9. Fix: sample answers framed (note "SAMPLE DATA: …" first, `sayFirst`, keys as plain text); no arithmetic beyond the result's own numbers (`differenceFromUsual` added). Tests in `test/rovo/`, `test/engine/agentSummary.test.js`.
