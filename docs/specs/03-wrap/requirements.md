# 03 Wrap: requirements

Goal: a real sprint from Jira runs through the engine, gets cached, and its story data can be checked by hand. Plus the unit change agreed with the team.

## A. Unit change (engine)
1. **Items lead everywhere.** Every headline count is items.
2. **Points are a secondary detail** on Delivery and Unfinished only, and only when ≥ 80% of the sprint's items (at completion) have points. Then show "41 of 52 points" (Delivery) / "11 points" (Unfinished), plus "N items had no points" when N > 0.
3. Points are taken **as they were at the sprint's completion** (from the story-points field history), not today's value.
4. Velocity: items only. Team (Finisher, standout numbers): items. Quality bug-fix share: items. Summary sentences: items.
5. product.md, types.js, the sample test targets and all slide tests are updated to match. The sample velocity target becomes past 10, 14, 12 → this sprint 18 items, usual 12, record.

## B. Real data
6. For a closed sprint, the backend builds the engine input (02 design.md shape) from Jira: sprint details, board columns, statuses, every item that was in the sprint with its full history (status, sprint membership, assignee, story points), comment authors and times, people (with app/bot accounts flagged), Bugs reported in the window, the project's issue types, the next sprint, and the past closed sprints' finished counts.
7. Past sprints' and Home's "finished" counts use **status at that sprint's completion**, not today's status.
8. Long histories are fetched completely (paginate changelogs that come back truncated).
9. Wrapping runs as **several resolver calls in sequence**, one per real step, so each stays well inside the 25 s limit and the Wrapping screen shows real progress:
   1. Read work items
   2. Trace moves
   3. Find bottlenecks
   4. Pick highlights
10. The finished story is cached in Forge storage by sprint id. Opening a wrapped sprint loads it instantly. A "Re-wrap" action rebuilds it.

## C. Screens
11. Home: clicking a closed sprint opens Wrapping (or the story directly if cached). The badge shows "Wrapped" after a wrap. Remove the console.log callbacks.
12. **Wrapping screen**: the 4 steps, each waiting / in progress / done, the sprint name, "Back to sprints", and an error state with "Try again" that resumes from the failed step.
13. **Story check view** (temporary, replaced by the player in spec 04): shows each slide's data as plain, readable sections, so the developer can compare it with Jira by hand. It has a Re-wrap button and a Back button.
14. "Try a sample sprint" runs the sample through the same engine and opens the same story check view.

## D. Quality
15. Normalisation (raw Jira JSON → engine input) is pure and tested with fixture JSON shaped like real Jira responses.
16. Every Jira failure reaches an error state; nothing fails silently.
17. Log each step's duration and item count, to watch the 25 s limit.
