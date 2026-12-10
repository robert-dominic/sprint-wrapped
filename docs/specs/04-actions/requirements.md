# 04 Actions: requirements

Goal: all the backend logic behind the buttons, so spec 05 only has to build the UI. Plus two fixes from the first real wrap.

## Fixes
1. **Next sprint:** the "next sprint" must never be the wrapped sprint itself, or any earlier sprint. If the board has an active sprint (other than this one) it's next; otherwise the first future sprint; otherwise none (null). Re-check how "went: next vs backlog" uses it.
2. **Plurals:** "1 person", "1 item", "1 day". Add a tiny pluralize helper and use it in every engine sentence and on the check screen.

## Create action item (Bottlenecks slide)
3. The engine suggests a prefilled title and description for each bottleneck (pure), e.g. title "Unblock reviews: SCRUM-7 waited 6 days in review"; the description names the item, the column, its time vs the usual, and the sprint.
4. Creating one, as the user:
   - creates a Task in the project (or the project's default standard type if Task doesn't exist), with title, description, assignee and an optional due date
   - links it to the stuck item ("relates to")
   - adds it to the next sprint if there is one, otherwise leaves it in the backlog
   - adds the label `sprint-wrapped-action`
   - returns its key and link
5. The created action items are remembered per wrapped sprint, so reopening the story shows "✓ SCRUM-31 created" on that bottleneck, and the Summary/side panel can list them.

## Reassign (Unfinished slide)
6. Lists the people who can be assigned in the project. For each, it shows how many unfinished items they already have in the next sprint (items, the story's unit), so nobody gets overloaded.
7. Reassigning, as the user, changes the item's assignee. An optional note is added as a Jira comment.
8. Reassignments are remembered per wrapped sprint, so reopening the story shows the new person.

## Sprint goals (Delivery slide)
9. Hit / Missed answers per goal are saved per sprint (and can be cleared). They are returned with the story.

## Side panel data
10. The story contains the complete lists behind every "+ more": added after start, removed after start, all bottlenecks, all unfinished, every bug reported (fixed or open), and the action items (live, from storage).

## Story payload
11. `getStory` returns `{ story, goals, actions: { created: [...], reassigned: [...] } }`.

## Errors
12. Every failure gives a clear, human message (e.g. "You don't have permission to assign work items in this project."), and the backend logs the status and Jira's message.

## Temporary testing
13. The StoryCheck screen gets simple controls to try each action by hand: Create action item on each bottleneck (minimal form), Reassign on each unfinished item (minimal form), Hit/Missed per goal. Plain styling; spec 05 replaces it.
