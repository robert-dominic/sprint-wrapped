# 05 UI: requirements

Goal: the real interface, built once, in Rodie's design, on top of the engine and actions that already work. The temporary StoryCheck screen goes away.

## Sources
- `docs/design/figma/*.png`: Rodie's 52 exported frames. Names tell the screen and state (e.g. "A1 Home list Light", "A5 Wrapping loading Light", "P1 Create action item saving", "P4 Side panel Bugs", "S01…", "S10…").
- `docs/design/ribbon-prototype.html`: her motion prototype. The ribbon engine and per-slide shapes are in its script.
- The designs are the target for layout, type, colour, spacing and states. Where a frame and the story data disagree (numbers, wording), the **data rules win**: items lead and points are only a small detail line; the Team slide shows awards, not roles; velocity is in items.

## Screens
1. **Home** and **Wrapping** follow Jira's theme (light + dark) as Rodie designed them, using Atlassian design tokens. Include the skeleton loading, empty, no-sprint-board, error and "Show older sprints" states. No big app title (Jira shows it).
2. **Story player**: Rodie's dark stage (#14101F) on a fixed 1920×1080 stage, scaled to fit the available width **and** the visible height, so the page never needs to scroll while playing and Jira's tabs stay in view. Frame: progress bar (one segment per shown slide), sprint name, Present, Close, Previous/Next, "N / total". Keyboard: ← →, Esc (closes the popup/panel first, then leaves Present).
3. **Present** enters browser fullscreen when the iframe allows it (`document.fullscreenEnabled`). If not, the button shows a short tip instead: use Jira's expand button (top right) and the browser's full screen (F11). Remember the developer's earlier finding: Jira's expand mode works well.
4. **The 10 slides**: built from the story data, in her layouts. Slides the engine skipped are not shown, and the progress bar adapts.
5. **Ribbon**: port her engine (5 strands × 60 points; eased 1.1 s morph; 60 ms stagger per strand; gentle sway; colour and width blend). Every shape is computed from the slide's real data, not her fixed sample numbers. It morphs smoothly between any two shown slides, including when slides are skipped. With prefers-reduced-motion: no morphs or sway, final shapes only.
6. **Motion details** from the prototype: content rises in 110 ms apart; the Delivery percentage counts up; Time's split waits 0.7 s after the headline; a celebration at ≥ 90% delivery (simple, bundled, never blocks clicks).

## Interactions (wired to spec 04 resolvers)
7. Delivery: Hit / Missed per goal. Clicking the selected one again clears it. Saved instantly.
8. Bottlenecks: "+ Create action item" → popup P1 (prefilled from `suggestAction`, assignee picker, optional due date, where it goes) → saving state → done. The card button becomes "✓ SCRUM-31 created". "+ N more" → side panel.
9. Unfinished: "Reassign" → popup P2 (people with their open items in the next sprint, optional note) → saving → done; the row shows the new person. "+ N more" → side panel.
10. Team: card → person card P3 (avatar, name, awards, metrics).
11. Quality: the fixed/open bar → side panel of all bugs. Zero bugs → friendly message frame.
12. Scope: "+ N more" / the cards → added or removed side panel.
13. Summary: Replay (slide 1), Copy summary (the three lines as text, "Copied" confirmation), Back to sprints, and the action items created (→ action items side panel).
14. Side panel: slides in from the right over the dimmed slide, scrolls inside itself, closes with ✕ / Esc / clicking the dim area. Six lists, as designed.
15. Errors from any action show inline in the popup with a retry; nothing is lost.

## Text fixes
16. Never write "in In Review": if a column name already starts with "In ", say "6 days in review" / "in In Progress" → "in progress" (lower-case the column name after "in"; drop a duplicated "in").

## Quality
17. Ribbon shapes are pure functions (data → points) in `ribbon/shapes.js` with unit tests: strand counts, coordinates inside the stage, no NaN, and every slide type covered, including extremes (0%, 100%, 1 person, 10 people, 1 and 10 unfinished items, 0 bugs).
18. No page-level double scroll bars anywhere.
19. Buttons are real buttons with labels, focus is visible, and popups trap focus and return it on close.

## Review round (after the first check in Jira with real data)
Real sprints are shorter, longer and emptier than the sample (e.g. "SCRUM Sprint 1": 1 person, 4 items, 0 removed, 1 bottleneck already resolved). Every slide must hold up with 0s, 1s, long names and empty lists. Rodie's frames are the reference for proportions.

Global rules (recorded in tech.md → UI rules):
- A. One type scale everywhere (Hero > Large > Medium > Small > Extra small) and one spacing scale. Shrink only where needed.
- B. Slides flow (stack); text is never pinned where it can overlap. Big titles shrink to fit 1 line, 2 at most.
- C. Popups and side panels scale with the stage and keep their proportions; never larger than the stage.
- D. Anything clickable looks clickable (link or button, hover, pointer); the rest looks plain.

Fixes:
20. Loading: our skeleton shows only if Home's data takes longer than 300 ms; a fast load goes straight from Jira's loading state to the list. Jira's own loading state can't be changed. Home loads lighter: the player, ribbon and story fonts load only when a story opens.
21. Home and Wrapping take only their content's height. Only the player fills the visible area.
22. The player takes exactly the visible space below Jira's tabs, with no page scroll; any band beside the stage uses the slide background.
23. Slide 1: a long sprint name shrinks to fit (rule B).
24. Slide 3: stat cards stack label over number; zero is a dimmed "0", never "−0"; sentences drop zero parts ("1 item added."). The Added/Removed cards show "View ›" and hover when they have items; at 0 they are plain. The ribbon reads as one strand with another joining (and one leaving), clear of the arrows.
25. Person card: landscape, no inner scroll, name on one line, the 5 numbers in one row of tiles.
26. Slide 7 rows: meta on one short line ("SCRUM-3 · Robert Dominic · 5 pts"), a wider title column, a narrower track, smaller tags and button. Subtitle leads with items, points as detail ("Both went to the Backlog · 13 points").
27. Summary: Win / Problem / Next step cards filled with colour, dark text. Smaller buttons; "Wrap again" is a quiet link clear of the navigation. "1 action item created: SCRUM-6 · See list", with "See list" a visible link.
28. Side panels: titles Medium (2 lines at most), key Extra small, one meta line ("from SCRUM-3 · Robert Dominic · due Dec 11"), tag or button top right, even spacing. Added rows read "Added by Robert Dominic · minute 8 · finished".
29. Action items saved before their sprint was remembered show the sprint they are in now (read from Jira), never a guessed "Backlog".
30. Bottlenecks ribbon, coral only: a tight knot that stays tied until every card shown has an action item, then animates straight into calm strands (no loosened state; items behind "+ N more" don't count). One card spans the row.
31. Tests for the wording/zero rules, title fitting, the knot states and the ribbon staying clear of the navigation.

## Sizing round (after the Jira sizing test)
32. Project page `layout: blank`: no Jira page title above the app; Jira's project tabs stay.
33. The player fills exactly the iframe's height (`window.innerHeight`) and follows resizes; Home and Wrapping fill the area and long content scrolls inside the app, with one scroll bar.
34. Home shows a "Sprint Wrapped" heading at Jira's page heading size (24 px, semibold) above "Pick a finished sprint to see its story." (in every Home state).

## Layout round (sample sprint review)
35. Bottlenecks: "+ N more" under the second card, right-aligned; the knot stays in free space, never behind a card.
36. Unfinished: taller rows; on the right the destination chip with "Also a bottleneck" under it as one stack, Reassign centred in the row, every row aligned the same; column labels size to fit, never truncate; "+ N more" under the rows, right-aligned.
37. Velocity: the usual label never overlaps a bar or another label (gutter left of the columns, on a background); the planning tip is slide content, not in the navigation row.
38. Quality: one bar, both parts the same height on one baseline, widths by count, open bugs as one block ("2 open"); stat cards share one layout (label, value, caption) with fixed spacing.
39. Summary: card text always fits (steps down a size, then the card grows); never clipped.
40. Create action item and Reassign: a spinner in the button while data loads; the popup opens when ready.
41. Side panel: a drawer sliding in from the player's right edge, flush with it; no layout shift on open; brand scroll bar.
42. Buttons and chips centre their content; icons and text share one centre line.
43. Time: each segment label stays on one line per part ("55%", then the group name), as wide as its segment; the labels step down a size together when a name doesn't fit.
44. A popup opened from a side panel closes the panel, so the popup is in front with focus.
45. `docs/copy-catalog.md`: every text the app can show, with its template, source, variants and examples (no wording changes).
46. Wording + UI review (Dec 19), app-wide: "items" (never "work items"); "mid-sprint"; destinations "→ Sprint 5" / "→ Backlog" on chips, tags and panel meta, "Sprint 5" / "the Backlog" in sentences; the ribbon full bleed across the player with no cut ends, text on the stage; our own dropdown (avatar, name, secondary text, chevron, keyboard) and date picker (brand calendar, see 49), one field style in both popups; smaller side panel text, and the panel slides out on close.
47. Slides 1–5: Overview title max lowered (two lines never break the layout), one-day sprints show one date, goal card label larger than the goals with list markers; "Did we hit our goal?" for one goal; verdict "Solid delivery · 41 of 52 points finished." (+ " · N items had no points"); Scope cards "Added/Removed mid-sprint", title grew/shrank/changed, "+ N more" bottom right; Time line by group with ties, no bottom sentence; Bottlenecks sentence "N items took far longer than this team's usual." and To Do wording "before it started" / "Most items started within about …" (also in the action item and panel).
48. Slides 6–10: Helper award (most comments on others' items; comments count only on others' items), "Reviews", "Items organized", no award pills for one person, one-line hover tips for awards and numbers; Unfinished "Also a bottleneck" as a small tag in the meta line, wider track with centred labels, Reassign "nothing in Sprint 5 yet"; Velocity usual a whole number, tip with a full stop; Quality cards "Time to fix" / "Spent on bugs" / "Still open (N)" with one-line labels, open bug rows (dot, title, priority tag, person), no-bugs line without "One whole ribbon."; Summary scope problem without zero parts, "Nothing was finished this sprint.", "Copied" for 2 s, copied text with Delivered, Action items and "Made with Sprint Wrapped"; panels "Removed · day 3" when who is unknown.
49. Hand-check fixes: Scope's short-list cards have the number cards' inner padding and show only the rows that fit (fewer rows, larger "+ N more"), never touching the edge. The due date picker keeps its earlier look, size and placement, without the quick picks (the next sprint's end date isn't read any more); it opens on the chosen date's month or else this month, with today ringed.
50. Refresh and Back / Forward keep the user's place: the route (Home, a sprint's story and slide, the sample and slide) lives in the project page's URL via `view.createHistory`; a wrapped story reopens from storage on the same slide and is never shown as not wrapped (outside a `STORY_VERSION` bump).
51. Bottlenecks, untied: the calm strands enter from the left edge and leave past the right edge (full-bleed run-ons, no visible end), on the left in the gap between the title block and the cards.
