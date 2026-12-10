# Product: Sprint Wrapped

## One line
Learn from your last sprint, so the next one ships with confidence.

## The problem
At the end of a sprint, teams review what happened. Jira records everything (every status change, who made it and when), but shows it as separate technical reports. Teams review from memory, miss the real causes, and repeat the same mistakes.

## The product
A tab inside a Jira project (next to Summary, Backlog, Board). The team picks a finished sprint, and the app turns its history into a short story of 10 slides, like Spotify Wrapped for a team's work. They watch it together in the sprint review and act on it in place:
- **Create action item** on a bottleneck: a new work item (Task, labelled `sprint-wrapped-action`) to fix the cause, prefilled from the bottleneck, assigned to someone, optionally with a due date, linked to the stuck item ("relates to"), added to the next sprint (the active sprint, else the first future one; otherwise it stays in the backlog).
- **Reassign** unfinished work to another person, seeing how many unfinished items each person already has in the next sprint; an optional note becomes a Jira comment.
- Both are remembered per wrapped sprint, so reopening the story shows them ("✓ SCRUM-31 created", the new assignee). The sample story's actions are simulated and never touch Jira.
Both write straight into Jira.

Hackathon theme fit: it uses the team's own Jira history (organizational context) to help them ship the next sprint with confidence.

## Users
A Scrum team (developers, designer, product manager, team lead) in their sprint review, usually on a video call with one person sharing their screen.

## Screens
1. **Home**: list of the project's sprints, newest first. Each row: name, dates, progress bar, "X of Y done", badge.
   - Badges/states: `Wrapped` (story cached, opens instantly) · `Not wrapped yet` (closed, never opened; opening goes to Wrapping) · `In progress` (active sprint, greyed, not clickable, "Ready when the sprint is completed").
   - Empty states: no finished sprints yet (message + "Try a sample sprint") · project without a Scrum board ("Sprint Wrapped works with Scrum boards that use sprints").
   - "Try a sample sprint" opens the built-in sample story.
2. **Wrapping**: loading screen with real steps (read work items · trace moves · find bottlenecks · pick highlights), each done / in progress / waiting. Error state with Try again.
3. **Story player**: the slides, inside a shared frame. Top: progress bar (one segment per slide), sprint name, Present, Close. Bottom: Previous, "N / total", Next. Keyboard arrows work.
4. **Popups and panels**: Create action item · Reassign · Person card · Side panel (full lists behind every "+ more").

## The 10 slides
| # | Slide | Shows | Action |
|---|---|---|---|
| 1 | Overview | Sprint name, days, people involved, work item count, dates, sprint goal(s), avatars | |
| 2 | Delivery | % of items finished, verdict, items finished / unfinished (plus "41 of 52 points" when points are reliable), goals | Hit / Missed toggle per goal (Jira doesn't record it; saved by the app) |
| 3 | Scope changes | Planned at start, added after start, removed after start, in sprint at end; "The plan grew by N% after the sprint started: X items added, Y removed"; short added/removed lists | "+ more" → side panel |
| 4 | Where the time went | % of item-time per board column group: waiting to start / being worked on / waiting in review; one explaining sentence | |
| 5 | Bottlenecks | Worst 2 items: time stuck vs. the usual time for that column | Create action item (every card); "+ more" → side panel |
| 6 | Team highlights | One card per person: their award(s) and standout number (Jira has no job roles, so there is no role); awards (Finisher, Unblocker, Bug squasher, Organizer) | Card → person card popup |
| 7 | Unfinished work | Items not done: where they stopped, where they went (next sprint / backlog), "Also a bottleneck" tag; "N items unfinished (· P points when reliable) · X to next sprint · Y to Backlog" | Reassign (every row); "+ more" → side panel |
| 8 | Velocity | Finished per sprint for recent sprints, the usual line, planning tip | |
| 9 | Quality | Bugs reported / fixed / open, typical fix time, % of finished work that was bug fixes vs. last sprint, open bugs list | Bar → side panel |
| 10 | Summary | Win, Problem, Next step; action items created this session | Replay · Copy summary · Back to sprints |

Side panel lists: added after start · removed after start · all bottlenecks · all unfinished work · bugs this sprint · action items.

## Calculation rules
- **Words**: counts always agree with their noun: "1 item", "1 person", "1 day" (`util/plural.js`).
- **Finished** = the item is in a status whose category is Done when the sprint completed (replayed from its status history; the same rule for past sprints and Home's "X of Y done").
- **Size**: items lead everywhere: every headline count, velocity, team numbers, bug-fix share and summary sentences are in items. Story points are a secondary detail on Delivery and Unfinished only, shown when at least 80% of the items in the sprint at completion had points ("41 of 52 points", "11 points", plus "N items had no points" when N > 0). Points are taken as they were at the sprint's completion (from the field's history), not today's value.
- **Sprint length** = sprint start to actual completion.
- **People involved** = everyone in the sprint's history: assignees, creators, people who changed status or assignee, commenters. Exclude app/bot accounts.
- **Scope**: planned at start = in the sprint at its start time. Added/removed = joined/left the sprint after the start. Net % change = (end − start) / start.
- **Time in column** = sum of the periods an item spent in each status during the sprint window, grouped by the board's columns.
- **Bottleneck** = time in a column ≥ 2× that column's median across the sprint's items AND ≥ 5% of sprint length. If fewer than 3 items passed through a column, compare with the board-wide median of all non-Done waiting times. Rank by excess over the usual; show the top 2 and put the rest behind "+ more".
- **Unfinished** = not Done at completion. Where it went = next sprint or backlog (from the sprint completion).
- **Velocity**: needs 3+ past closed sprints of similar length (within ±30% of this sprint's length); otherwise the slide is skipped. Uses up to the last 5, counted in items. Usual = median of those sprints.
- **Quality**: skipped if the project has no Bug issue type. Reported = Bugs created within the sprint window. Fixed = those reaching Done in the window. Typical fix time = median created→Done. Bug-fix share = finished Bug items ÷ all finished items.
- **Summary**: pick the strongest win, the biggest problem and a next step from scored candidate sentences across all slides.
- **Skipping**: any slide without enough data returns null and is removed. The progress bar shows only the remaining slides.
- **Time labels**: "Day N" if the sprint is ≥ 2 days long; hours if ≥ 2 hours; otherwise minutes.
- The engine takes "work items + a time window", so other periods (season, epic, release) can be wrapped later.

## Sample sprint
"Try a sample sprint" plays a built-in, made-up sprint written by Eugene (the team's writer). It runs through exactly the same engine as real data. It's used for the demo video and lets judges try the app with no sprint history. Until Eugene's version arrives, use the placeholder: Sprint 4, Nov 23–Dec 6, 14 days, team Jane, Tom, Ada, Sam, Kofi, 22 items.

## Design
Designer: Rodie. Direction: one coloured ribbon (5 SVG strands) runs through the whole story and morphs into a new shape on each slide (strands → bar → split → knot → per-person strands → loose ends → columns → whole/torn → bow). Fixed 1920×1080 stage scaled to fit the tab. Fonts: Unbounded (headings), Figtree (body). Colours: background #14101F, card #241C36, ink #FFF4E6, soft #BFB4CC, violet #8E7CFF, teal #3DD6C6, coral #FF6B4A, yellow #FFC94D, pink #FF9BC8. Respect prefers-reduced-motion. Reference: `docs/design/`.

## Later (not before the core works)
A Rovo agent the team can ask about a sprint ("Why was Sprint 4 slow?"), answering from the same engine output.

## Out of scope
Kanban boards, editing sprints, cross-project reports, exporting.
