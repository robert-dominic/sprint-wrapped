# 06 Rovo agent: design

Confirm module fields, action input/output shapes, the context an action receives (project key / site), time limits and how Rovo is enabled for testing via the Forge docs/MCP before coding. Record differences under "Decisions made while building".

## Manifest
- `rovo:agent`, key `sprint-wrapped-agent`: name "Sprint Wrapped", a description, `prompt` (instructions, below), `conversationStarters` (requirement 6), `actions`: [list-sprints, get-sprint-story, create-action-item].
- `action` modules:
  - `list-sprints`: verb GET; input projectKey (optional, if the context doesn't give it).
  - `get-sprint-story`: verb GET; inputs sprint (name, id or "sample", optional), projectKey (optional).
  - `create-action-item`: verb CREATE; inputs sprint, fromKey (bottleneck item key), title (optional), assigneeName or accountId (optional), dueDate (optional).
- Each action → a `function` handler in `src/rovo/`.

## Handlers (`src/rovo/`)
- Thin, like resolvers: resolve the project (context or input) and the sprint (exact name match, then id, then "latest closed"; ambiguous names like two "SCRUM Sprint 1" → pick the most recent and say so in the result), then reuse `src/wrap` (cache first, else build) and `src/jira/actions`.
- `src/engine/agentSummary.js` (pure, tested): story → compact JSON for the agent: sprint facts; each slide's key numbers and lists (top items only, with keys and names); the summary's win/problem/next step; action items created. Keep it small (well under a few KB) so the model reads it reliably.
- Return plain objects with clear field names; on failure `{ error: "<human message>" }`.

## Agent prompt (instructions)
You are Sprint Wrapped, a sprint review assistant inside Jira. You help a Scrum team understand their last sprint and decide what to change.
- Always call get-sprint-story (or list-sprints first if the user names a sprint you need to find) before answering about a sprint. Use only numbers from action results; never guess. If something isn't in the data, say so.
- Be brief: 2–5 short sentences or a short list. Use item keys (SCRUM-7) and people's names. End with one concrete next step when it helps.
- Explain causes using the data: where time went, bottlenecks vs. the team's usual, scope added mid-sprint, unfinished work, velocity vs. usual, bugs.
- To create an action item, call create-action-item for the bottleneck the user means (default: the worst one). Confirm what was created (key, sprint or backlog).
- Counts are in items; mention points only if the result includes them.
- If the user asks about the sample sprint, use sprint "sample" and say it's sample data.

## Testing
- Unit tests: agentSummary (sample story + edge fixtures), sprint resolution (name, id, latest, ambiguous, sample, not found).
- Rovo must be enabled on the site to try the agent. If devrobertcodes.atlassian.net doesn't have Rovo, install the development app on a Forge demo site that does (see the docs for `forge install --demo-site` / site provisioning) and note the steps in tech.md.

## Decisions made while building
- Module fields as designed. Action descriptions are shortened to fit the manifest's 255-character limit; the agent's instructions are in `prompt` inline.
- `create-action-item` takes `assigneeName` only (no `accountId` input): the model can't know account ids; names are matched against the sprint's people (`pickAssignee`), and the handler still accepts an `accountId` if one is passed. `fromKey` is optional: empty means the worst bottleneck shown on the slide.
- Project: `payload.context.jira.projectKey` first (deterministic), then the `projectKey` input; every action has that optional input, because chat outside a project gives no context.
- Sprint resolution adds a unique partial name match ("Sprint 2" → "SCRUM Sprint 2") and asks "Which one?" when a partial name matches several; a sprint in progress answers "not ready yet".
- "The last sprint" falls back to the sample, with a `note` to relay, when there's no project, no sprint board or no finished sprint (the demo site has no Scrum project). A named sprint that doesn't exist is an error that lists the project's sprints.
- Wrapping inside an action: no new step after 20 s (actions may run 55 s); saved `read`/`trace` parts are reused, so asking again finishes a big sprint.
- No duplicate action items: a bottleneck that already has one answers `alreadyExists`.
- Failures are returned as `{ error }`; Jira statuses become messages (`failureMessage`).
- Testing site: the Forge demo site one-atlas-u1q6x.atlassian.net (Rovo included); steps in tech.md.
- Fix after the demo-site logs (Dec 20): the model passed projectKey "SCRUM" (copied from an example), which doesn't exist there; Jira's 400 failed the action. Now an unknown project counts as no project (sample for "the last sprint", a clear message with the site's projects for a named sprint), the prompt forbids guessing keys and has no example keys, and failures are `{ ok: false, message }` results, never thrown.
- Fix (Dec 20): the agent presented the sample as a real sprint and computed its own ratio. Sample results now lead with `note` ("SAMPLE DATA: …"), `sayFirst` and `itemKeys`; the prompt requires the first sentence to be `sayFirst`, keys as plain text, and no numbers that aren't in the result.
