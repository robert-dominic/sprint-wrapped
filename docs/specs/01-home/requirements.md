# 01 Home: requirements

Goal: the tab shows the project's real sprints so a user can pick one.

1. On opening the tab, the app finds the current project's sprint board and lists its sprints: closed and active, newest first. A sprint board is any board whose sprint list Jira returns (company-managed Scrum, or team-managed with sprints). Board type isn't used: Jira answers a Kanban board's sprint list with "does not support sprints". Detection must work for team members who aren't board admins.
2. Each row shows: sprint name, date range (e.g. "Nov 23 – Dec 6"), a progress bar, "X of Y done", and a badge.
3. Badge rules:
   - active sprint → "In progress", row greyed and not clickable, text "Ready when the sprint is completed."
   - closed sprint with a cached story → "Wrapped"
   - closed sprint without a cached story → "Not wrapped yet"
4. Clicking a closed sprint emits a "open sprint" event (wired to Wrapping in a later spec). Clicking "Try a sample sprint" emits "open sample" (also wired later).
5. States: loading · error with "Try again" · no closed sprints ("No finished sprints yet" + the sample link) · no sprint board ("Sprint Wrapped works with Scrum boards that use sprints.").
   - A failed Jira call is always the error state, never "no sprint board". The backend logs the status code and Jira's message.
6. Projects with several sprint boards: the board from the page context comes first; otherwise use the first board that contains the project's sprints; note this in the code.
7. Works for 0 to 100+ sprints (paginate the Jira call; show the 20 most recent with a "Show older sprints" button).
8. No app heading on Home (Jira already shows the app name above the tab). The top row is the subtitle "Pick a finished sprint to see its story." with "Try a sample sprint" at the right.
