# 02 Engine: design

## Input shape (`src/engine/types.js`, JSDoc)
All times are ISO strings. Spec 03 builds this from Jira.
```
{
  sprint: { id, name, goal /* raw text or '' */, start, completed, plannedEnd, nextSprint: { id, name } | null },
  columns: [ { name, statusIds: [..], category: 'todo' | 'inprogress' | 'done' } ],   // board columns, left→right
  statuses: { [statusId]: { name, category: 'todo' | 'inprogress' | 'done' } },
  hasBugType: boolean,
  people: { [accountId]: { name, avatarUrl, isApp } },
  issues: [ {                       // every item that was in the sprint at any moment of its window
    key, summary, type, isBug, isSubtask, points /* number|null */,
    assigneeId /* at completion */, creatorId, created,
    statusHistory:   [ { at, from, to, by } ],          // status ids; full history, sorted
    sprintHistory:   [ { at, sprintIdsBefore: [..], sprintIdsAfter: [..], by } ],
    assigneeHistory: [ { at, from, to, by } ],
    comments:        [ { at, by } ],
    initialStatus                     // status id at creation
  } ],
  bugsReported: [ { key, summary, created, doneAt | null, priority, assigneeId } ],  // project Bugs created in the window
  pastSprints: [ { id, name, start, completed, finished, finishedPoints, bugFixShare | null } ]  // newest first, closed only
}
```
Ignore sub-tasks everywhere (they're in the input only so the engine can skip them in one place).

## Shared helpers (`src/engine/util/`)
- `statusAt(issue, t)`: replay statusHistory from initialStatus.
- `inSprintAt(issue, sprintId, t)`: replay sprintHistory. An issue created already inside the sprint counts from `created`.
- `timeline(issue, sprint)`: the periods the issue spent in each status, clipped to the window and to the times it was in the sprint.
- `columnOf(statusId, columns)`: which board column holds a status (fallback: status category).
- `median`, `durationMs`, `sprintTimeLabel`, `formatRange` (already exist).

## Unit of size
Use points if at least 80% of the items in the sprint at completion have points; then items without points count as 0. Otherwise count items. `unit: 'points' | 'items'`.

## Slides (each returns data or null)
1. **overview**: name, range, days (or hours/minutes label), itemCount (at completion), goals (goal text split on new lines, empty lines dropped), people involved (assignees, creators, anyone in status/sprint/assignee history, commenters, within the window), excluding isApp. Output people as `{ id, name, avatarUrl }`.
2. **delivery**: finished = Done at completion. pct = finished ÷ total (unit), whole number. finishedSize, unfinishedSize, finishedItems, totalItems, verdict: ≥90 "Outstanding delivery", ≥75 "Solid delivery", ≥50 "Mixed delivery", else "A tough sprint". `celebrate: pct >= 90`. goals as in overview (Hit/Missed answers come from storage in spec 05, not from the engine).
3. **scope**: plannedAtStart (in sprint at start), added (joined after start, before completion; list with key, summary, by, day label), removed (left before completion and not at completion; list with where it went), atEnd, netPct = round((atEnd − plannedAtStart) ÷ plannedAtStart × 100). Null if nothing was added or removed.
4. **time**: for every non-done column, total item-time spent there (all items, within the window, while in the sprint). Groups: columns in the todo category → "Waiting to start"; inprogress columns whose name matches /review|qa|test|verify|approval/i → "Waiting for review"; other inprogress columns → "Being worked on". Output the groups with pct (whole numbers adding to 100) and also the per-column breakdown. `headline`: the largest group. Null if total time is 0.
5. **bottlenecks**: for each item and each non-done column it spent time in: time there. usual(column) = median of that column's times across items; if fewer than 3 items passed through it, use the median of all non-done waits on the board. Bottleneck if time ≥ 2 × usual AND time ≥ 5% of sprint length. Rank by time − usual. Output all (sorted) with key, summary, assigneeId, column, time, usual, label (e.g. "6 days"), finished, alsoUnfinished. `top`: first 2. Null if none.
6. **team**: per person involved: finishedSize (as assignee at completion), reviews (moves out of a review-type column done by someone other than the item's assignee), bugsFixed (Bugs finished as assignee), comments, organizing (items they created, moved between sprints or reassigned for others). Each person gets their standout metric (the one where they rank highest relative to the team). Awards: Finisher (most finishedSize), Unblocker (most reviews), Bug squasher (most bugsFixed), Organizer (most organizing). An award needs a value > 0, ties go to the earlier name alphabetically, and one person can hold several. Jira has no job roles, so there's no role field: the card shows the person's award(s) instead. Update product.md, which still mentions role.
7. **unfinished**: items not Done at completion: key, summary, assigneeId, size, stoppedIn (column at completion), went ('next' with sprint name | 'backlog'), alsoBottleneck, addedMidSprint. Summary line: totalSize, toNext count, toBacklog count. `insight`: the strongest one of: "N of the M were added mid-sprint" (if ≥ half), "N never started" (if ≥ half), else null. Null if everything finished.
8. **velocity**: similar past sprints = length within ±30% of this sprint's length. Need ≥ 3, else null. Use up to the last 5. Series oldest → newest, plus this sprint (finished items or points per unit). usual = median of the past ones. `record` if this sprint is the highest. tip: "Plan about X to Y" where X = usual rounded and Y = max(usual, this sprint) rounded.
9. **quality**: null if !hasBugType. reported = bugsReported.length, fixed = those with doneAt inside the window, open = the rest, typicalFixMs = median (doneAt − created) of the fixed ones, bugFixShare = finished Bug items ÷ all finished items (unit), previousShare from pastSprints[0].bugFixShare, openList (priority order). If reported is 0: `{ zero: true }` (the UI shows a friendly message).
10. **summary**: candidate sentences with scores from all the other slides; pick the best win, the biggest problem and a next step that answers the problem.
    - Wins: delivery ≥ 75%; a velocity record; all bugs fixed; no bottlenecks.
    - Problems: the review/wait share ≥ 40%; the scope grew ≥ 20%; unfinished ≥ 25% of size; open bugs ≥ 2.
    - Next steps, one per problem: second reviewer / limit work in review; protect the sprint by parking new requests in the backlog; plan to the usual velocity; fix the open bugs first.
    - Each sentence is filled from real numbers. Fallbacks when nothing qualifies: win "The team shipped N items", problem null, next step "Keep the same plan size".

## Day labels
Everything that says "Day N" uses `sprintTimeLabel` (Day/Hour/Minute rule).

## Sample sprint (`src/sample/sampleSprint.js`)
A placeholder until Eugene's story arrives: Sprint 4, Nov 23 → Dec 6 (14 days), people Jane, Tom, Ada, Sam, Kofi, goals "Users can sign up" / "Users can pay". It must produce these numbers (the designer's prototype):
- delivery 79% (41 of 52 points, 18 of 22 items)
- scope 20 / +4 / −2 / 22 (net +10%)
- time 15% waiting to start, 30% being worked on, 55% waiting for review
- bottlenecks SCRUM-7 "Login page" 6 days in review (finished) and SCRUM-9 "Payment screen" 4 days in review (unfinished), plus 1 more
- unfinished 4 items, 11 points, 3 to Sprint 5, 1 to Backlog, 3 of the 4 added mid-sprint
- velocity past 10, 14, 12 and this sprint 18 (items), usual 12, record
- quality 7 reported, 5 fixed, typical fix 1.5 days, 28% bug-fix share, previous 15%

A test (`test/engine/sample.test.js`) runs buildStory on the sample and checks these numbers. If one can't be reached exactly, get as close as possible and list the differences in the report.

## Decisions made while building
- **Velocity unit:** the story's unit, as written above. The sample is in points, so its velocity reads 25, 33, 29 → 41 points (usual 29, record), not the prototype's 10, 14, 12 → 18 items. The items are in the sample's pastSprints and the sample test shows they'd match.
- **Sprint length:** rounded up in its unit (`lengthLabel`): Nov 23 09:00 → Dec 6 17:00 reads "14 days".
- **Durations** ("6 days", "1.5 days"): `durationLabel`, in the sprint's Day/Hour/Minute unit, at most one decimal.
- **Where unfinished work went:** sprint membership 10 minutes after completion (`CARRY_OVER_GRACE_MS`). A sprint id that appears then = carried to that sprint; otherwise backlog. A move made later doesn't count.
- **Removed items' destination:** the sprint ids right after the removal.
- **Never started:** stayed in To Do-category columns for all its time in the sprint and is in To Do at completion.
- **Reviews:** a move out of a review-type column by someone other than the item's assignee at that moment.
- **Organizing:** sprint items they created, plus sprint moves and reassignments to someone else they made inside the window.
- **Standout:** the metric where the person's value is the largest share of the team's best; ties by the order finishedSize, reviews, bugsFixed, comments, organizing.
- **People involved:** assignees and creators of sprint items (any time), plus anyone acting in status/sprint/assignee history or comments inside the window. Unknown ids show as "Unknown user"; apps are excluded.
- **Summary scores:** each candidate scores value ÷ its threshold (record: this sprint ÷ usual; all bugs fixed 1.1; no bottlenecks 1.0). Ties go to the earlier candidate in the lists above. The "review/wait share" problem uses the Waiting-for-review group.
- **Points with decimals** (e.g. 1.5) are kept, rounded to one decimal in totals.
- **Time slide** adds a `sentence`; **unfinished** adds `nextSprintName`; **story.sprint** adds `length` and `range`.
