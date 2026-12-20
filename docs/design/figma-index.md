# Figma frames: index, tokens, decisions

Rodie's exported frames in `docs/design/figma/` (52 files), read for spec 05. Slide frames are drawn at the
stage size (1920×1080). Home/Wrapping frames are drawn at 2× (a 960 px wide Jira tab), so their sizes are
halved below.

## Frames
| File | Screen | State | Theme |
|---|---|---|---|
| Frame 1 / Frame 2 / Frame 3 | Section covers ("Home and Wrap", "Slides", "Popups") | | |
| image 1 | Screenshot of Jira (For you page), context only | | Jira dark |
| A1 Home list Light / Dark | Home | List: active row ("In progress", note instead of bar), closed rows (bar, "X of Y done", badge) | Light / Dark |
| A2 Home skeleton Light / Dark | Home | Loading: grey bars in the row layout | Light / Dark |
| A3 Home empty Light / Dark | Home | No finished sprints: title, line, primary "Try a sample sprint" | Light / Dark |
| A4 Home no sprints Light / Dark | Home | No sprint board: "This project doesn't use sprints" | Light / Dark |
| A5 Wrapping loading Light / Dark | Wrapping | Steps: done (✓, past tense with count), running (filled dot, bold), waiting (hollow circle); "Back to sprints" | Light / Dark |
| A6 Wrapping error Light / Dark | Wrapping | Error: red title, hint, "Try again", "Back to sprints" | Light / Dark |
| S01 Overview | Slide 1 | Title, facts, dates, goal card, avatars, drifting strands | Story |
| S02 Delivery | Slide 2 | Big %, goals card with Hit/Missed, finished/unfinished bar | Story |
| S03 Scope | Slide 3 | 4 number cards, added/removed list cards, "+ 2 more", joining/leaving strands | Story |
| S04 Time | Slide 4 | Big % in coral, Unbounded subline, 3-part bar with labels, sentence | Story |
| S05 Bottlenecks | Slide 5 | Title, sentence, knot, 2 cards with "+ Create action item", "+ 1 more" by the Previous arrow | Story |
| S05 Bottlenecks one action | Slide 5 | One card shows "✓ SCRUM-31 created", knot half untied (not built: the knot stays tied until every card has an action item, Dec 20) | Story |
| S05 Bottlenecks all fixed | Slide 5 | Both cards created, knot untied into loose strands | Story |
| S06 Team / 2 people / 10 people | Slide 6 | Person cards fed by strands, award pills; 10 people = 2 rows of compact cards, no pills | Story |
| S07 Unfinished / 1 / 10 | Slide 7 | Rows: key, owner, points, column track, "→ Sprint 5" / "Also a bottleneck", Reassign; "+ N more" | Story |
| S08 Velocity | Slide 8 | Columns per sprint (this one yellow), usual line, planning tip by the Previous arrow | Story |
| S09 Quality | Slide 9 | Fixed bar + torn open pieces, 3 cards (fix time, bug-fix share, still open) | Story |
| S10 Summary 1 | Slide 10 | The bow alone (ribbon layer) | Story |
| S10 Summary 2 | Slide 10 | Win / Problem / Next step cards, action items line with "See list", Replay | Story |
| S1 … S9 (single digit) | Ribbon layer only for slides 1–9 | | Story |
| P1 Create action item / saving | Popup | Title, from KEY, Title / Assignee / Due date fields, Cancel / Create → "Saving…" | Story |
| P2 Reassign | Popup | "Payment screen, now with Tom", Give it to, Cancel / Reassign | Story |
| P3 Person card | Popup | Big avatar, name, award pill, 2×2 metric cards | Story |
| P4 Side panel: Action items / Added / Removed / Bottlenecks / Unfinished / Bugs | Side panel | 680 px wide, full height, title with count, rows split by lines, row actions | Story |

## Slide tokens (→ `static/app/src/styles/tokens.css`)
Colours sampled from the frames:
- Stage `--bg` #14101F · card `--card` #241C36 · ink `--ink` #FFF4E6 · soft text `--soft` #BFB4CC
- Track / tag `--line` #453A5C · unfinished bar / past column `--dim` #51456B · "usual" bar `--muted` #75678F
- Secondary button `--button` #3A3050 · input border `--field-border` #8577A0
- Accents: `--blue` #669DF1 · `--green` #4BCE97 · `--coral` #F87168 · `--yellow` #EED12B · `--purple` #C97CF4
- Done button ("✓ SCRUM-31 created") `--blue-done` #4F70B0; text on accents is `--bg`

Type (stage px): Unbounded 700 for headlines (big numbers 250–270, titles 76–100, card numbers 60–72, side
panel title 40), Figtree for body (facts 46, sublines 36–40, body 32, labels 26–28, small 24); Figtree 700
for names and buttons. Spacing: 120 px side margins, 60 px for the frame bar and arrows. Radii: cards 28,
buttons 16–18, pills 30, popups 20, fields 10. No shadows; depth comes from the card colour.

## Home / Wrapping (ADS tokens, light value as fallback)
- Page `--ds-surface`, text `--ds-text` (#292A2E), subtle `--ds-text-subtle` (#505258), row border `--ds-border` (#DDDEDD),
  radius 8, row height ~55 px, 16 px gaps, 60 px side padding (at 1×)
- Progress track `--ds-background-neutral` (#F0F1F2), fill `--ds-background-brand-bold` (#1868DB), 6 px high
- Badges: Wrapped `--ds-background-accent-lime-subtler` (#B3DF72) / `--ds-text-accent-lime-bolder` (#37471F);
  Not wrapped `--ds-background-neutral` / `--ds-text`; In progress `--ds-background-neutral` / `--ds-text-subtle`
- Links `--ds-link` (#1868DB), primary button `--ds-background-brand-bold` + `--ds-text-inverse`,
  error title `--ds-text-danger`, skeleton bars `--ds-skeleton`
- Font: Jira's own (`--ds-font-family-body` when the theme provides it), not Figtree, as in her frames

## Unclear or conflicting, and what I decided
1. **Two palettes.** The finished slide frames (S01…S10, P*) use blue/green/coral/yellow/purple
   (#669DF1 #4BCE97 #F87168 #EED12B #C97CF4); the ribbon-only layers (S1…S9, S10 Summary 1) and the brief use
   violet/teal/coral/yellow/pink. The finished frames win (they're the later, complete ones); the ribbon uses
   the same colours so strands match the cards. product.md's colour list is updated.
2. **Points vs items.** S02 headlines "41 of 52 story points"; S07 says "11 points unfinished". Data rules win:
   items lead ("18 of 22 items finished"), points are a small detail line only when reliable. The Delivery bar
   is split by items.
3. **Team roles.** S06/P3 show "Developer" / "Product manager". Jira has no roles: cards show the standout
   number and awards instead; P3 shows the four metrics we have (finished items, reviews, bugs fixed, comments)
   plus "organizing" when it's their standout. The 10-person frame drops the award pills; we do the same
   above 5 people and show each person's award on their card instead.
4. **Velocity in items**, as the data says; the frame's numbers (10/14/12/18 items) already agree.
5. **Empty icon squares.** The close buttons (top bar, side panel, person card) are blank squares; S10 Summary 2
   shows ✕, so every close is ✕. Side panel titles overlap the close button in Added/Removed; titles wrap
   instead.
6. **Summary buttons.** The frame has Replay and "See list"; the spec also needs Copy summary and Back to
   sprints, so they sit next to Replay in the same style.
7. **Unfinished sublines.** The 1-item and 10-item frames use "It still needs a home." / "Every one of them
   still needs a home." instead of the counts. The counts line (items, points when reliable, where they went)
   plus the engine's insight is used for every size, so the numbers are always shown.
8. **Date ranges** read "Nov 23 to Dec 6" in every frame, so the engine's range label now uses " to ".
9. **Unfinished column track** needs the board's columns, which the story didn't carry: the engine adds
   them to the Unfinished slide (story version bumped).
10. **"Added by Sam on day 6, done"** (side panel) needs each added item's end state: the engine adds
    `finished` to added items.
11. **Popups/side panel colours** follow the story palette even when Jira is light (spec theme rule).
12. **Avatars** are initials on a colour circle, as drawn; Jira avatar images would load from outside the app.
13. **"Show older sprints"** has no frame: it's a secondary button under the list, centred.
14. **Wrapping step labels** follow A5: done steps read "Read 22 work items" / "Traced 140 moves" /
    "Found 3 bottlenecks" / "Picked highlights" with the counts from each step; the others read
    "Reading work items", "Tracing moves", "Finding bottlenecks", "Picking highlights".
