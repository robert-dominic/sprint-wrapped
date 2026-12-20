# 06 Rovo agent: requirements

Goal: a Rovo agent ("Sprint Wrapped") that answers questions about a team's sprints from the same engine output the slides use, and can create an action item on request. Target: the Codegeist "Best Agents" bonus.

1. The agent is part of this same Forge app (manifest modules `rovo:agent` + `action`). No new app.
2. It answers questions such as:
   - "Why was our last sprint slow?"
   - "What should we change next sprint?"
   - "Who unblocked the team in Sprint 4?"
   - "How did Sprint 4 compare with the sprints before?"
   - "Which items were added mid-sprint?"
3. Every number it states comes from an action result (the story data). It never invents numbers; if data is missing it says so.
4. Actions (read):
   - **List sprints** for the current project: name, dates, state, wrapped or not.
   - **Get sprint story** for one sprint (by name or id; default: the most recently closed sprint): a compact summary of all slides (delivery, scope, time, bottlenecks, team, unfinished, velocity, quality, summary) plus the action items already created. Uses the cached story when there is one; otherwise wraps the sprint (same engine), within the action time limit.
   - The **sample sprint** is available too ("sample"), so the agent can be demoed with no sprint history.
5. Action (write): **Create action item** from a bottleneck, using the spec 04 logic (prefilled title and description, link, next sprint or backlog, label). Rovo asks the user to confirm before it runs. On the sample sprint it is simulated, as in the app.
6. Conversation starters shown in the Rovo chat:
   - "Why was the last sprint slow?"
   - "What should we change next sprint?"
   - "Show this team's sprint highlights"
   - "Create an action item for the worst bottleneck"
7. Answers are short, plain and specific (numbers, item keys, names), ending with one suggested next step where it helps.
8. Works for any team member (reads as the user; board metadata as the app, as tech.md says).
9. Errors return a clear message the agent can relay (e.g. "This project has no Scrum board with sprints.").
