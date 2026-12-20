# Copy catalog

Every piece of text Sprint Wrapped can show. Updated Dec 19 with the wording + UI review of slides
1–10 (the earlier Dec 13 version was the "before" for that review).

**How to read it**
- `{name}` is a placeholder. **From** names the engine field (`slide.…` is the slide's data from
  `src/engine/slides/<slide>.js`; `story.sprint.…` is the story header).
- **Code** points to where the words live: `engine` = `src/engine/...`; `ui` = `static/app/src/...`.
- **Sample**: the built-in sample story (Sprint 4, 5 people, 22 items). In the sample, one action item
  (`SAMPLE-107` from SCRUM-7) has been created; the sample's simulated keys are SAMPLE-(100 + the
  bottleneck's number).
- **Small**: a small sprint shaped like SCRUM Sprint 1, built as a test fixture (not read from your
  Jira): 1 person (Robert Dominic), 30 minutes on Jan 5, 4 items with points, 1 added at minute 9,
  nothing removed, 2 finished, 2 unfinished to the Backlog, no next sprint, no bugs, no past sprints.
  Its action item `SCRUM-6` (from SCRUM-3, in SCRUM Sprint 2) mirrors yours. The Velocity slide is
  skipped for it.
- 🔎 marks wording still worth a look in the next review.

## Shared rules (apply everywhere)
- **"items"**, never "work items": slides, Home, Wrapping, popups, panels and error messages.
- **"mid-sprint"** for anything added or removed after the start.
- **Counts agree with their noun**: `plural(n, word)` → "1 item", "2 items", "1 person", "3 people"
  (engine `util/plural.js`, ui `plural.js`).
- **Meta lines** join their parts with " · " and leave out empty parts (ui `slides/text.js` `meta`).
- **Zero counts** on cards show a dimmed "0" (never "−0" or "+0"); sentences leave zero parts out.
- **Column names in sentences**: `inColumn(name)` lower-cases and adds "in": "In Review" → "in review",
  "QA" → "in QA", "In Progress" → "in progress" (engine `util/labels.js`). A To Do (waiting) column is
  never named: its time reads "before it started" (engine `slides/bottlenecks.js` `whereFor`).
- **Dates**: "Nov 23 to Dec 6"; with different years "Dec 28, 2025 to Jan 10, 2026"; a sprint that
  starts and ends on the same day shows its date once: "Dec 7" (engine `util/labels.js` `formatRange`).
- **Time within a sprint**: "Day N" if the sprint is 2 days or longer, "Hour N" if 2 hours or longer,
  otherwise "Minute N"; N counts from 1 (engine `util/time.js`). Mid-sentence it's lower-cased ("day 5").
- **Durations** use the sprint's unit, at most one decimal: "6 days", "1.5 days", "3 hours".
- **Sprint length**: days, hours or minutes by the same rule, rounded up ("14 days", "30 minutes").
- **People without a name**: an unknown account is "Someone"; no person at all is "Unassigned".
- **Destinations** read the same everywhere (ui `common.js` `wentLabel`, `text.js` `wentMeta`):
  - chips, tags and panel meta: `→ Sprint 5`, `→ Backlog` (`→ Next sprint` when the sprint isn't the
    known next one). On chips and tags the arrow is a drawn icon.
  - sentences: `Sprint 5`, `the Backlog`, `the next sprint`.
- **Skipped slides**: a slide without enough data isn't shown; the progress bar and "N / total" count
  only the slides that are shown.

---

## Frame (around every slide)
Code: ui `components/SlideFrame.jsx`, `screens/Player.jsx`.

| Text | Variants | Sample | Small |
|---|---|---|---|
| `{story.sprint.name}` (top bar) | | Sprint 4 | SCRUM Sprint 1 |
| `Present` | `Exit full screen` while in full screen | Present | Present |
| ✕ (Close), ← / → arrows | icons, labelled "Close the story", "Previous slide", "Next slide" for screen readers | | |
| `{n} / {total}` | total = slides shown | 1 / 10 | 1 / 9 |
| Tip: `Full screen isn't allowed here. Use Jira's expand button (top right), then your browser's full screen (F11).` | when Present can't go full screen; hides after 8 s | | |
| Notice: `Couldn't refresh the saved actions. They will show next time you open the story.` | when reloading saved actions fails on open | | |

---

## Slide 1: Overview
Engine `slides/overview.js` · ui `slides/S01Overview.jsx`. Never skipped.

**1.1 Title**
- Template: `{name}`
- From: `overview.name` (Jira sprint name). One line at up to 120 px, shrinking to 88; a longer name
  takes two lines at 88 and pushes the rest of the column down.
- Sample: "Sprint 4" · Small: "SCRUM Sprint 1"

**1.2 Facts line**
- Template: `{length.value} {day|hour|minute(s)} · {people count} {person|people} · {itemCount} {item(s)}`
- From: `overview.length` (start → actual completion), `overview.people.length` (everyone in the
  sprint's history except bots), `overview.itemCount` (items in the sprint at completion, no sub-tasks).
- Sample: "14 days · 5 people · 22 items" · Small: "30 minutes · 1 person · 4 items"

**1.3 Dates**
- Template: `{range}` (see Dates above).
- Sample: "Nov 23 to Dec 6" · Small: "Jan 5" (same day)

**1.4 People line** (next to the avatars; avatars show initials)
- Template: `{names} worked on this sprint`; names joined "Jane", "Jane and Tom",
  "Ada, Jane, Kofi, Sam and Tom"; above 5 names "Ada, Jane, Kofi and 7 others".
- Hidden when nobody was involved. At most 8 avatars.
- Sample: "Ada, Jane, Kofi, Sam and Tom worked on this sprint" · Small: "Robert Dominic worked on this sprint"

**1.5 Goal card** (only when the sprint has a goal)
- Label (Medium, larger than the goals): `Sprint goal` (1 goal) / `Sprint goals` (2 or more)
- Goals as a list (a small blue marker before each, even spacing), from `overview.goals` (the Jira
  sprint goal split on new lines). At most 4, each at most 3 lines.
- More: `and {n} more` when there are more than 4.
- No goal: no card; the left column takes the full width.
- Sample: "Sprint goals" / • Users can sign up / • Users can pay · Small: no card

---

## Slide 2: Delivery
Engine `slides/delivery.js` · ui `slides/S02Delivery.jsx`, `text.js` `deliveryLine`, `goalQuestion`.
Skipped when the sprint had no items at completion.

**2.1 Hero number**: `{pct}%` (counts up), items Done at completion ÷ items at completion.
Sample "82%" · Small "50%"

**2.2 Items line**: `{finishedItems} of {totalItems} {item(s)} finished`.
Sample "18 of 22 items finished" · Small "2 of 4 items finished"

**2.3 Verdict line**
- Without reliable points: `{verdict}.`
- With reliable points: `{verdict} · {finished} of {total} {point(s)} finished.`
- Some items had no points: `{verdict} · {finished} of {total} {point(s)} finished · {n} {item(s)} had no points.`
- Verdict by `pct`: 90+ `Outstanding delivery` · 75–89 `Solid delivery` · 50–74 `Mixed delivery` ·
  under 50 `A tough sprint`.
- Points are as they were at completion, used only when at least 80% of the items had points.
- Sample: "Solid delivery · 41 of 52 points finished." · Small: "Mixed delivery · 8 of 21 points finished."

**2.4 Bar labels**: `{finishedItems} finished` (left) · `{unfinishedItems} unfinished` (right).
Sample "18 finished" · "4 unfinished"

**2.5 Goal card** (only with a goal)
- Label: `Did we hit our goal?` (1 goal) / `Did we hit our goals?` (2 or more)
- Each goal (at most 4, 2 lines each) with `Hit` · `Missed`; clicking the chosen answer again clears it.
- Save errors: `That sprint goal no longer exists.` · `Choose Hit or Missed.` · `Something went wrong. Try again.`
- Sample: "Did we hit our goals?" · Small: no card

**2.6 Confetti** (no text): once per visit when `pct` is 90 or more.

---

## Slide 3: Scope changes
Engine `slides/scope.js` · ui `slides/S03Scope.jsx`, `text.js` `scopeTitle`, `scopeSentence`. Skipped
when nothing was added or removed mid-sprint.

**3.1 Title** (from the size at the start vs at the end)
- grew: `The plan grew mid-sprint` · shrank: `The plan shrank mid-sprint` · same size: `The plan changed mid-sprint`
- Sample: "The plan grew mid-sprint" · Small: "The plan grew mid-sprint"

**3.2 Sentence** (`netPct` = (at end − planned at start) ÷ planned at start, rounded)
- grew: `The plan grew by {netPct}% mid-sprint: {changes}.`
- shrank: `The plan shrank by {−netPct}% mid-sprint: {changes}.`
- same size: `The plan ended the same size it started: {changes}.`
- nothing planned at the start: `Nothing was planned at the start: {changes}.`
- `{changes}` drops zero parts: `{n} {item(s)} added` · `{n} {item(s)} removed` · `{n} {item(s)} added and {m} removed`
- Sample: "The plan grew by 10% mid-sprint: 4 items added and 2 removed."
- Small: "The plan grew by 33% mid-sprint: 1 item added."
- 🔎 Title and sentence both say "grew … mid-sprint".

**3.3 Four stat cards**
| Label | Number | Variants | Sample | Small |
|---|---|---|---|---|
| `Planned at the start` | `{plannedAtStart}` | 0 dimmed | 20 | 3 |
| `Added mid-sprint` | `+{added}` | 0: dimmed "0", not clickable; else `View ›` (opens the panel) | +4 · View › | +1 · View › |
| `Removed mid-sprint` | `−{removed}` | same | −2 · View › | 0 (dimmed) |
| `In the sprint at the end` | `{atEnd}` | 0 dimmed | 22 | 4 |

**3.4 Added / Removed lists** (up to 2 rows: only the rows that fit inside the card's padding together
with "+ N more", so with more than 2 items usually 1 row and a larger "+ N more")
- Headings: `Added mid-sprint` · `Removed mid-sprint` (dimmed when empty)
- `+ {n − shown} more` at the bottom right of the card (like `View ›`), when not every item is shown
- Empty: `Nothing was added.` · `Nothing was removed.`
- Row: `{summary}` then `{person} · {day}` (who moved it in or out; for an item created inside the
  sprint, its creator). When Jira didn't record who removed it: just `{day}`.
- Sample: "Copy tweak on paywall · Jane · day 5" + "+ 3 more" (if 1 row fits); removed "Dark mode toggle · Kofi · day 1" + "Social login · Kofi · day 1" (2 items, no link)
- Small: "Sign-up copy · Robert Dominic · minute 9"; removed "Nothing was removed."

---

## Slide 4: Where the time went
Engine `slides/time.js` · ui `slides/S04Time.jsx`, `text.js` `timeLine`. Skipped when no item spent
time in a non-Done column.

**4.1 Hero number**: `{headline.pct}%`, coloured by group (waiting blue, working green, review coral).
The headline is the group with the most item-time (on equal time, the first in board order).

**4.2 Line under it** (no bottom sentence any more)
- waiting: `of the time, work was waiting to start`
- working: `of the time went into active work`
- review: `of the time, work was waiting for review`
- Tie (another group shows the same %, `headline.tiedWith`): + `, and the same to {waiting to start | active work | waiting for review}`
- Sample: "55%" / "of the time, work was waiting for review"
- Small: "43%" / "of the time went into active work, and the same to waiting for review"
- 🔎 Your example for the tie ended with a full stop; the line has none, like the untied one. Say if
  both should end with "."

**4.3 Segment labels** (under each part of the bar; one line each, sized to fit)
- `{pct}%` then `{label}`, for each group above 0%: `Waiting to start` · `Being worked on` · `Waiting for review`
- Sample: "15% Waiting to start", "30% Being worked on", "55% Waiting for review"
- Small: "14% Waiting to start", "43% Being worked on", "43% Waiting for review"
- 🔎 The labels say "Being worked on" while 4.2 says "active work".

---

## Slide 5: Bottlenecks
Engine `slides/bottlenecks.js` · ui `slides/S05Bottlenecks.jsx`, `text.js` `usualLine`. Skipped when
there are none (time in a column at least 2× its usual and at least 5% of the sprint).

**5.1 Title** (from the worst bottleneck)
- waiting column: `Work waited too long to start` · otherwise: `Work got stuck {where}`
- Sample: "Work got stuck in review" · Small: "Work got stuck in review"

**5.2 Sentence**
- `{n} {item(s)} took far longer than this team's usual.` + ` The worst 2:` with 3 or more
- Sample: "3 items took far longer than this team's usual. The worst 2:"
- Small: "2 items took far longer than this team's usual." · One: "1 item took far longer than this team's usual."

**5.3 Card** (the top 2; one card spans the row when there is only 1)
- Head: `{key}` (small, dimmed) `{summary}`, plus the assignee's initials
- Time (coral): `{label} {where}`; for a To Do column `{label} before it started`
- Usual: `Most items spent about {usualLabel} {where}`; for a To Do column `Most items started within about {usualLabel}`
- Button `+ Create action item`; once created a chip `✓ {key} created`
- Sample: "SCRUM-7 Login page" / "6 days in review" / "Most items spent about 1.7 days in review" /
  "✓ SAMPLE-107 created"
- Sample (in the panel, To Do): "SCRUM-21 Refund flow · 1.7 days before it started · usually 0.4 days"
- Small: "SCRUM-3 Profile page" / "26 minutes in review" / "Most items spent about 3 minutes in review" /
  "✓ SCRUM-6 created"

**5.4 More link**: `+ {more} more` under the second card, on the right. Sample "+ 1 more" · Small none

---

## Slide 6: Team highlights
Engine `slides/team.js` · ui `slides/S06Team.jsx`, `text.js` `metricLabel`, `teamSubtitle`,
`AWARD_TIPS`, `METRIC_TIPS`. Skipped when nobody was involved.

**6.1 Title**: `Who moved {story.sprint.name} forward`

**6.2 Subtitle**: `{people} people · {strengths} different strengths` with more than 1 person and more
than 1 different standout; otherwise `{n} {person|people}`. Sample "5 people · 5 different strengths" · Small "1 person"

**6.3 Person card** (one per person)
- `{name}`, then the standout `{value}` and its words:

  | Metric | 1 | many | Counts |
  |---|---|---|---|
  | finished | `item finished` | `items finished` | items Done at completion, as assignee |
  | reviews | `review` | `reviews` | moves out of a review column on someone else's item |
  | bugsFixed | `bug fixed` | `bugs fixed` | Bug items Done at completion, as assignee |
  | comments | `comment on others’ work` | `comments on others’ work` | comments on someone else's item only (assigned to someone else then; when unassigned, created by someone else) |
  | organizing | `item organized` | `items organized` | items created, sprint moves, reassignments to others |

- No standout: `Worked on this sprint`
- Hover tip on the number's words (one line each):
  - finished: `Items assigned to them that were done when the sprint ended.`
  - reviews: `Times they moved a teammate’s item on from review.`
  - bugsFixed: `Bugs assigned to them that were done when the sprint ended.`
  - comments: `Comments they left on teammates’ items.`
  - organizing: `Items they created, moved between sprints or assigned to someone else.`
- Sample: "Jane 5 items finished", "Ada 4 bugs fixed", "Sam 7 comments on others’ work",
  "Kofi 27 items organized", "Tom 17 reviews" · Small: "Robert Dominic 2 items finished"

**6.4 Awards** (pills under the cards, 2 to 5 people)
- `{label} · {name}`. Labels: `Finisher` (most finished) · `Unblocker` (most reviews) ·
  `Bug squasher` (most bugs fixed) · `Organizer` (most organizing) · `Helper` (most comments on others'
  items). Needs a value above 0; ties go to the name first in the alphabet; one person can hold several.
- Hover tips: Finisher `Finished the most items.` · Unblocker `Did the most reviews, so teammates’ work
  could move forward.` · Bug squasher `Fixed the most bugs.` · Organizer `Created, planned and assigned
  the most items.` · Helper `Left the most comments on teammates’ items.`
- 1 person: no pills (the person card still lists the awards).
- More than 5 people: compact cards show `{label}, {label}` instead of pills; more than 10: `and {n} more`.
- Sample: "Finisher · Jane", "Unblocker · Tom", "Bug squasher · Ada", "Organizer · Kofi", "Helper · Sam"
- Small: no pills
- 🔎 The comments words say "others’ work"; the Helper tip says "teammates’ items".

---

## Slide 7: Unfinished work
Engine `slides/unfinished.js` · ui `slides/S07Unfinished.jsx`, `text.js`. Skipped when everything finished.

**7.1 Title**: `{count} {item(s)} didn't cross the line`

**7.2 Subtitle**, then the insight
- 1 item: `It went to {place}` · 2: `Both went to {place}` · 3+: `All {count} went to {place}` ·
  mixed: `{toNext} went to {next}, {toBacklog} to the Backlog`
- Points (reliable, above 0): ` · {total} {point(s)}`
- Insight (yellow) ` · {text}` when it covers at least half: `It was added mid-sprint` /
  `{n} of the {total} was|were added mid-sprint` · `It never started` / `{n} never started`
- Sample: "3 went to Sprint 5, 1 to the Backlog · 11 points · 3 of the 4 were added mid-sprint"
- Small: "Both went to the Backlog · 13 points · 1 of the 2 was added mid-sprint"

**7.3 Rows** (the first 2; every row's right side is the same)
- Meta: `{key} · {owner} · {points} pts`, then a small coral tag `Also a bottleneck` at its end when
  the item is also on slide 5; owner `{name} (reassigned)` after a reassign
- Title: `{summary}`
- Track: the board's column names, each centred under its own bar, filled up to where it stopped
- Chip: `→ {Sprint 5 | Backlog | Next sprint}`, then `Reassign`
- Sample: "SCRUM-9 · Tom · 5 pts [Also a bottleneck]" / "Payment screen" / "→ Sprint 5"
- Small: "SCRUM-3 · Robert Dominic · 5 pts [Also a bottleneck]" / "Profile page" / "→ Backlog"

**7.4 More link**: `+ {count − 2} more` under the rows, on the right. Sample "+ 2 more"

---

## Slide 8: Velocity
Engine `slides/velocity.js` · ui `slides/S08Velocity.jsx`. Skipped with fewer than 3 past closed
sprints of similar length (±30%). **Small: skipped.**

**8.1 Title**: record `Your fastest sprint yet` · above usual `Faster than usual` · below
`A slower sprint than usual` · equal `Right on your usual pace`

**8.2 Sentence**: `{current} {item(s)} finished. This team usually finishes about {usual}.`
`usual` = the median of up to 5 past sprints, rounded to a whole number.
Sample: "18 items finished. This team usually finishes about 12."

**8.3 Planning tip**: `Planning tip: ` + `tip.text` with a lower-case first letter;
`tip.text` = `Plan about {from} to {to} items.` or, when equal, `Plan about {n} {item(s)}.`
Sample: "Planning tip: plan about 12 to 18 items."

**8.4 Column labels**: `{value}` on each column, `{sprint name}` under it; `Usual · {usual}`.
Sample: "10 Sprint 1", "14 Sprint 2", "12 Sprint 3", "18 Sprint 4", "Usual · 12"

---

## Slide 9: Quality
Engine `slides/quality.js` · ui `slides/S09Quality.jsx`, `text.js` `bugShareCaption`, `priorityTone`.
Skipped when the project has no Bug type.

**9.1 No bugs reported**: title `No bugs reported`, line `Nobody reported a bug during this sprint.`
(Small shows this.)

**9.2 Title**: `{reported} {bug(s)} found, {fixed} fixed`; none fixed: `{reported} {bug(s)} found`.
Sample "7 bugs found, 5 fixed"

**9.3 Subtitle**: `All of them are fixed.` · `One is still open.` · `{open} are still open.`

**9.4 Bar labels**: `{fixed} fixed` · `{open} open` (each above 0) and `View all ›` (opens the panel)

**9.5 Stat cards** (label on one line, values aligned across cards, caption under)
| Label | Value | Caption | Variants | Sample |
|---|---|---|---|---|
| `Time to fix` | `{typicalFixLabel}` (median reported → Done) | `from reported to fixed, usually` | none fixed: dimmed `—`, caption `No bug was fixed yet` | 1.5 days |
| `Spent on bugs` | `{bugFixPct}%` (finished Bugs ÷ finished items) | `of finished items · last sprint {previousPct}%` | no previous sprint: `of finished items`; nothing finished: dimmed `—`; 0%: dimmed | 28% · "of finished items · last sprint 15%" |
| `Still open ({open})` | up to 2 rows | | none: `Nothing left open.` | see below |

- Open bug row: a coral dot, `{summary}` on one line (… if long), then a priority tag
  (`Highest` coral, `High` yellow, others grey) and `{assignee}` or `Unassigned`; thin dividers between rows.
- Sample: "Refund total off by a cent / [High] Ada", "Receipt shows old address / [Medium] Jane"
- 🔎 The title says "found" while the panel and cards say "reported".

---

## Slide 10: Summary
Engine `slides/summary.js` · ui `slides/S10Summary.jsx`, `text.js` `actionsLine`, `summaryCopy`. Never skipped.

**10.1 Title**: `{story.sprint.name} in three lines`; `… in two lines` without a Problem card

**10.2 Win card** (highest score)
- delivery (75%+): `The team finished {pct}% of the plan: {finished} of {total} {item(s)}.`
- record: `A new record: {current} {item(s)} finished, against a usual {usual}.`
- all bugs fixed: `The one bug reported this sprint was fixed.` / `All {reported} bugs reported this sprint were fixed.`
- no bottlenecks: `Nothing got stuck: no bottlenecks this sprint.`
- none of these: `The team shipped {finished} {item(s)}.`; nothing finished: `Nothing was finished this sprint.`
- Sample: "A new record: 18 items finished, against a usual 12." · Small: "The team shipped 2 items."

**10.3 Problem** and **10.4 Next step**
| Problem (when) | Problem text | Next step |
|---|---|---|
| review time 40%+ | `Work spent {pct}% of its time waiting for review.` | `Add a second reviewer, or limit how much work can wait in review at once.` |
| plan grew 20%+ | `The plan grew by {netPct}% mid-sprint: {changes}.` (zero parts dropped: `1 item added`, `2 items removed`, `3 items added and 1 removed`) | `Protect the sprint: park new requests in the Backlog until the next planning.` |
| unfinished 25%+ | `{n} {item(s)} ({pct}%) didn't get finished.` | with Velocity `Plan to the usual pace: about {usual} {item(s)} next sprint.` · without `Plan less next sprint: about {finished} {item(s)}, what the team finished this time.` |
| 2+ open bugs | `{open} bugs reported this sprint are still open.` | `Fix the {open} open bugs first next sprint.` |
| none | no Problem card | `Keep the same plan size.` |

- Sample: "Work spent 55% of its time waiting for review." / "Add a second reviewer, …"
- Small: "2 items (50%) didn't get finished." / "Plan less next sprint: about 2 items, what the team finished this time."

**10.5 Card labels**: `Win` · `Problem` · `Next step`

**10.6 Action items line**: none `No action items created yet`; some
`{n} {action item(s)} created: {key}, {key}` + ` · See list`.
Sample "1 action item created: SAMPLE-107 · See list"

**10.7 Buttons and link**: `Copy summary` · `Back to sprints` · `Replay`; for a real sprint
`Wrap again with the latest Jira data`.
- After Copy the button reads `✓ Copied` for about 2 seconds, then `Copy summary` again. If copying
  fails: `Couldn’t copy. Select the text instead.` beside the buttons.
- Copied text:
  ```
  {sprint name} ({range})
  Delivered: {finished} of {total} {item(s)} ({pct}%)     (when the Delivery slide exists)
  Win: {win}
  Problem: {problem}                                       (when there is one)
  Next step: {next step}
  Action items: {key} ({assignee or Unassigned}, due {date}), …   (when any exist; "due" only with a date)
  Made with Sprint Wrapped
  ```
- Sample: "Sprint 4 (Nov 23 to Dec 6) / Delivered: 18 of 22 items (82%) / Win: A new record: … /
  Problem: … / Next step: … / Action items: SAMPLE-107 (Ada, due Dec 13) / Made with Sprint Wrapped"

---

## Home
ui `screens/Home.jsx`, `components/SprintRow.jsx`, `Badge.jsx`, `App.jsx`. Jira's font and theme.

| Text | When |
|---|---|
| `Sprint Wrapped` (heading) | every Home state, and the loading skeleton |
| `Pick a finished sprint to see its story.` | the list |
| `Try a sample sprint` | link next to the subtitle; button in the empty states |
| Row: `{name}` · `{range}` · `{done} of {total} done` · badge | closed sprints ("Sprint 4 · Nov 23 to Dec 6 · 18 of 22 done · Not wrapped yet") |
| Active row: `{name}` · `{range}` · `Ready when the sprint is completed.` · `In progress` | the active sprint |
| Badges: `Wrapped` · `Not wrapped yet` · `In progress` | |
| `Show older sprints` / `Loading…`; `Couldn't load older sprints. Try again.` | more than 20 sprints |
| `No finished sprints yet` + `Complete your first sprint and its story will show up here.` + `Try a sample sprint` | no closed sprint |
| `This project doesn't use sprints` + `Sprint Wrapped works with sprints. Open it in a project that has them.` + `Try a sample sprint` | no board with sprints |
| `Couldn't load this project's sprints.` + `Check your connection, then try again.` + `Try again` | loading failed |
| `Opening the story…` | the player's code, the sample, or (after a refresh) a sprint's saved story is loading |
| `Couldn't open this sprint's story.` + `Check your connection, then try again.` + `Try again` + `Back to sprints` | reopening a story from the URL failed |
| `Couldn't open the sample sprint.` + `Check your connection, then try again.` + `Try again` + `Back to sprints` | the sample failed |
| (screen readers) `Loading sprints` | skeleton |

Stories wrapped before Dec 19 count as `Not wrapped yet` once (the story format changed), so they
re-wrap with the new wording.

## Wrapping
ui `screens/Wrapping.jsx`.

| Text | When | Example |
|---|---|---|
| `Wrapping up {sprint name}…` | while wrapping; `Wrapping up this sprint…` when reopened from the URL before it was wrapped (the name isn't known yet) | "Wrapping up SCRUM Sprint 1…" |
| Step 1: `Reading items` → `Read {n} {item(s)}` | waiting/running → done | "Read 4 items" |
| Step 2: `Tracing moves` → `Traced {n} {move(s)}` | | "Traced 11 moves" |
| Step 3: `Finding bottlenecks` → `Found {n} {bottleneck(s)}` | | "Found 2 bottlenecks" |
| Step 4: `Picking highlights` → `Picked highlights` | | |
| `Back to sprints` | always | |
| `Couldn't read this sprint.` + `Check your connection, then try again.` + `Try again` + `Back to sprints` | a step failed | |

---

## Popups
Every field in both popups has the same style (text field, note, dropdown and date field).

### Create action item
ui `components/ActionItemPopup.jsx`, `Select.jsx`, `DatePicker.jsx`; prefill engine `actions/suggest.js`.

| Text | Variants | Sample |
|---|---|---|
| Title `Create action item` | | |
| Subtitle `From {key}, {summary}` | | "From SCRUM-9, Payment screen" |
| Field `Title`, prefilled (below) | | |
| Field `Assignee`: our dropdown, `Unassigned` then the sprint's people (initials + name) | | |
| Field `Due date (optional)`: shows `No due date` or the date ("Dec 13"); a ✕ clears it ("Clear the due date") | | |
| Calendar (no quick picks): the month (`December 2026`; opens on the chosen date's month, else this month), today ringed (screen readers: "Today, Saturday, December 19, 2026"), weekdays `Mo Tu We Th Fr Sa Su`; days before today can't be picked. Screen readers: `Choose a due date`, `Previous month`, `Next month`, each day as "Sunday, December 13, 2026" | | |
| `Goes into {next sprint name}.` | no next sprint: `Goes into the Backlog (there is no next sprint).` | "Goes into Sprint 5." |
| Buttons `Cancel` · `Create` | `Saving…`; after an error `Try again` | |
| Done title `✓ {new key} created` | | "✓ SAMPLE-109 created" |
| Done line `Linked to {key} and added to {sprint}.` | no next sprint `…and left in the Backlog (there is no next sprint).`; sample adds ` (Sample: not in Jira.)` | |
| Warnings, then `Done` | linking or moving to the sprint failed | |

**Prefilled title**: review `Unblock reviews: {key} waited {label} in review` · waiting
`Start work sooner: {key} waited {label} before it started` · working `Unstick work: {key} spent {label} {where}`.
Sample (SCRUM-9): "Unblock reviews: SCRUM-9 waited 4 days in review"

**Description written into Jira**
```
{key} "{summary}" spent {label} {where} during {sprint name} ({range}). The usual time there was {usualLabel}, so it took {times}× as long.
(To Do:) {key} "{summary}" waited {label} before it started during {sprint name} ({range}). Most items started within about {usualLabel}, so it took {times}× as long.

{next step for the group}

Created from Sprint Wrapped.
```
- Next steps: review `Find out why the review took so long (no reviewer free, too big to review, unclear
  what to check) and change how reviews are picked up.` · waiting `Find out why it waited to start
  (blocked, unclear, too many items started at once) and fix that before the next sprint.` · working
  `Find out what slowed the work down (blockers, unclear scope, too big for one item) and fix the cause.`
- When the usual time is 0, the comparison ends after the usual time.
- The new item also gets the label `sprint-wrapped-action` and a "relates to" link.

### Reassign
ui `components/ReassignPopup.jsx`, `Select.jsx`, `text.js` `loadInNext`.

| Text | Variants | Sample |
|---|---|---|
| Title `Reassign` | | |
| Subtitle `{summary}, now with {owner}` | | "Payment screen, now with Tom" |
| Field `Give it to`: our dropdown, each person with initials, name and small secondary text `{n} {item(s)} in {next sprint}` | 0: `nothing in {next sprint} yet`; no next sprint: name only | "Tom · 1 item in Sprint 5", "Ada · nothing in Sprint 5 yet" |
| `Nobody can be assigned this item.` | Jira lists nobody | |
| Field `Note (optional, added as a comment)` | | |
| Buttons `Cancel` · `Reassign` | `Saving…`; after an error `Try again` | |
| Done `✓ Reassigned` / `{summary} now belongs to {name}.` | sample adds ` (Sample: not in Jira.)` | |
| Warnings, then `Done` | the comment failed | |

Dropdown keys: ↑ ↓ open and move, Home / End, Enter or Space picks, Esc closes (the popup stays open).

### Person card
ui `components/PersonCard.jsx`.
- `{name}`; award tags or `No award this sprint`; each tag has its hover tip (6.4)
- Five tiles: `Items finished` · `Reviews` · `Bugs fixed` · `Comments on others’ work` · `Items organized`,
  each with its number (0 dimmed) and hover tip (6.3)
- Sample (Ada): "Bug squasher" / 4 · 0 · 4 · 0 · 0 · Small: "Finisher", "Organizer" / 2 · 0 · 0 · 0 · 5

### Loading and errors in both action popups
- While the data loads, the button that opened the popup shows a spinner.
- If loading fails, the popup opens with the error and `Cancel` · `Try again`.
- Generic: `Something went wrong. Try again.`
- Input checks: `Give the action item a title.` · `Keep the title under 256 characters.` ·
  `Use a valid due date.` · `Keep the note under 2001 characters.` · `Choose who should take it.`
- Story checks: `Wrap this sprint first.` · `That item isn't a bottleneck of this sprint.` ·
  `That item isn't unfinished work of this sprint.`
- Jira setup: `This project has no work type that action items can use.` · `This Jira site has no link
  types, so the item was not linked.` (warning)
- Jira failures (`src/jira/errors.js`), {verb}: create items · link items · add items to the next
  sprint · assign items · comment on items · see who can be assigned · see the next sprint · read this sprint
  - 401 `Your Jira session has expired. Reload the page and try again.`
  - 403 `You don't have permission to {verb} in this project.`
  - 404: `Jira couldn't find this project or work type.` · `Jira couldn't find one of the items to link.` ·
    `Jira couldn't find the next sprint. It may have been deleted.` · `Jira couldn't find this item or
    person. It may have been deleted or moved.` · `Jira couldn't find this item. It may have been deleted
    or moved.` · `Jira couldn't find this item.` · `Jira couldn't find the next sprint.` · `Jira couldn't
    find this sprint.` · fallback `Jira couldn't find what this action needs.`
  - 400 `Jira didn't accept this: {Jira's message}` or `Jira didn't accept this. Check the fields and try again.`
  - 429 `Jira is busy. Wait a moment and try again.`
  - other `Jira couldn't {verb} right now (error {status}). Try again.`
- 🔎 "work type" stays in two messages: it's Jira's own term for issue types, not "work items".

---

## Side panels
ui `components/PanelLists.jsx`. Title `{title} ({count})` (Medium); each row: key (Extra small), title
(Small, bold, 2 lines at most), one meta line (Extra small), and a tag or button on the right. The
panel slides in from the right and slides back out when it closes. Empty: `Nothing here yet.`

| Panel | Row meta | Right side | Sample | Small |
|---|---|---|---|---|
| `Added mid-sprint` | `Added by {person} · {day} · finished|unfinished` | | "SCRUM-19 Copy tweak on paywall · Added by Jane · day 5 · finished" | "SCRUM-4 Sign-up copy · Added by Robert Dominic · minute 9 · unfinished" |
| `Removed mid-sprint` | `Removed by {person} · {day} · → {Backlog | Sprint 5 | Next sprint}`; who unknown: `Removed · {day} · → …` | | "SCRUM-23 Dark mode toggle · Removed by Kofi · day 1 · → Backlog" | (0) |
| `All bottlenecks` | `{label} {where} · usually {usualLabel}` (To Do: `{label} before it started`) | `+ Action`, or tag `✓ {key}` | "SCRUM-21 Refund flow · 1.7 days before it started · usually 0.4 days" | "SCRUM-3 Profile page · 26 minutes in review · usually 3 minutes · ✓ SCRUM-6" |
| `All unfinished work` | `{owner} · {points} · → {Sprint 5 | Backlog}` | `Reassign` | "SCRUM-9 Payment screen · Tom · 5 pts · → Sprint 5" | "SCRUM-3 Profile page · Robert Dominic · 5 pts · → Backlog" |
| `Bugs this sprint` | `{priority} · {assignee or Unassigned}` | tag `Fixed` / `Open` | "SCRUM-31 Refund total off by a cent · High · Ada · Open" | (no bugs) |
| `Action items` | `from {key} · {assignee or Unassigned} · due {date}` | tag `→ {sprint}` / `→ Backlog`; none while unknown | "SAMPLE-107 … · from SCRUM-7 · Ada · due Dec 13 · → Sprint 5" | "SCRUM-6 … · from SCRUM-3 · Robert Dominic · due Dec 11 · → SCRUM Sprint 2" |
