# 05 UI: design

## Step zero: read the design
Open every PNG in `docs/design/figma/` (you can view images) and the prototype. Write `docs/design/figma-index.md`:
- one line per frame: file → screen, state, theme
- the design tokens you can read: colours, font sizes and weights, spacing, radii, shadows. Put the slide ones into `styles/tokens.css` and the Home/Wrapping ones as ADS token choices
- anything unclear or conflicting with the data rules, and the decision you took
Report this list at the end.

## Structure (static/app/src)
- `screens/Home.jsx`, `screens/Wrapping.jsx` (restyled), `screens/Player.jsx` (new); StoryCheck.jsx deleted.
- `components/Stage.jsx`: 1920×1080 box scaled with `transform: scale(k)`, k = min(availableWidth/1920, availableHeight/1080). Measure the available height from the iframe's viewport, not the content. Confirm via the Forge docs/MCP how Custom UI sizing works for jira:projectPage (the iframe may auto-grow with content; make the player's content exactly the stage's height so it can't grow). Record what you find in tech.md.
- `components/SlideFrame.jsx` (top bar, progress, nav), `components/Popup.jsx`, `components/SidePanel.jsx`, `components/ActionItemPopup.jsx`, `components/ReassignPopup.jsx`, `components/PersonCard.jsx`, `components/Celebration.jsx`, `components/Skeleton.jsx`.
- `slides/S01Overview.jsx` … `slides/S10Summary.jsx`: data via props only.
- `ribbon/engine.js`: port of the prototype's frame loop (requestAnimationFrame; pause when the tab is hidden; stop when the player unmounts).
- `ribbon/shapes.js`: pure, one function per slide id → array of 5 strands `{ points[60], width, colour, sway }`. Use the prototype's shape functions as the starting point, with lengths, splits and heights from the data:
  - overview: 5 drifting strands
  - delivery: bar split by finished/total
  - scope: the main strand plus a joining strand (added > 0) and a leaving strand (removed > 0)
  - time: a split by group percentages
  - bottlenecks: the knot (coral)
  - team: one strand per person up to 5, ordered by finished items; with more than 5, the top 5 get strands
  - unfinished: one strand crossing, then up to 4 loose ends (one per item, capped at 4)
  - velocity: columns from the series, plus the usual line
  - quality: whole vs. torn pieces by fixed/open
  - summary: the bow
  When a slide needs fewer than 5 strands, the spare strands merge into a visible one (same path), as the prototype does.
- `hooks/useStory.js`: getStory + actions, with optimistic updates for goals.

## Theme rules
- Home and Wrapping: ADS tokens (`var(--ds-…)`), so light/dark follow Jira.
- Player and its popups/panels: Rodie's dark palette from tokens.css, whatever Jira's theme is.

## Fonts
Unbounded + Figtree are already bundled. Use them as her frames do.

## Celebration
A small bundled confetti (a tiny library like canvas-confetti bundled via npm, or a hand-made canvas): once per visit, ≥ 90%, respects reduced motion.

## Text helper
`engine/util/labels.js` `inColumn(name)`: "In Review" → "in review"; "QA" → "in QA". Used by every sentence that names a column (engine sentences, suggestActionItem).

## Decisions made while building
- Frame-by-frame choices (palette, items over points, no roles, close icons, summary buttons, sublines, avatars): `docs/design/figma-index.md`.
- Engine additions the design needed (story version 3): bottleneck `where` ("in review") plus the slide's `title` and `sentence`; unfinished `columns` and each item's `stoppedIndex` (the column track); added items' `finished` ("…, done"); date ranges read "Nov 23 to Dec 6".
- Saved action items also keep `dueDate` and `sprintName` (null = backlog) for the Action items panel.
- Sizing: the docs don't describe the projectPage iframe height, so the player is exactly the iframe's viewport height with overflow hidden (tech.md → Sizing in Jira).
- Velocity can have up to 6 columns but the ribbon has 5 strands: the ribbon draws the last 4 columns and the usual line; older columns are drawn by the slide in the same places and colour.
- Bottlenecks knot: tied until every card shown has an action item, then untied (Dec 20: the in-between loosened state from the S05 frames was removed; items behind "+ N more" don't count).
- Team: cards and strands ordered by finished items; above 5 people, two rows of compact cards (10 at most, then "and N more") carry their own award.
- The Summary slide of a real sprint keeps "Wrap again with the latest Jira data" (spec 03's re-wrap), as a quiet link.

## Review round: how
- **Type and spacing** live in `styles/player.css` as variables on `.stage` (`--t-hero` 240, `--t-large` 88, `--t-medium` 40, `--t-small` 32, `--t-xsmall` 25; `--s-1…6` = 8, 16, 24, 32, 48, 64) and classes `.t-hero … .t-xsmall`. Nothing else sets a font size.
- **Flow**: each slide's text sits in `.flow` (absolute at 120 px margins from y 132, a flex column). Only things tied to a ribbon shape are placed (`.at`) at positions from the shared layouts in `ribbon/shapes.js` (delivery bar labels, time labels, team cards, velocity numbers, quality bar and cards, summary cards). Content stays between y 132 and 950.
- **Titles**: `components/FitTitle.jsx` measures the title and uses `slides/fit.js` (pure): the largest size that fits 1 line down to a minimum, else 2 lines (capped by `wrapMax`). Re-measured when fonts load.
- **Wording**: `slides/text.js` (pure): `scopeSentence`, `signedCount`, `unfinishedSubtitle`, `unfinishedMeta`, panel meta lines, `actionSprintTag`, `actionsLine`, `metricLabel`, `teamSubtitle`. Tested in `test/ui/`.
- **Ribbon**: paths are drawn as smooth curves through the 60 points (Catmull-Rom). `RIBBON_FLOOR` (950) is the lowest any strand reaches, tested for every slide and the extremes. Scope: a 40 px main strand drawn on top, a joining strand from the upper left and a leaving one to the upper right. Bottlenecks: `knotState()` → tied (trefoil + two tails) / untied (3 calm strands edge to edge), all coral.
- **Sizing**: `layout: blank`; Jira's iframe has a fixed height (the visible area), so the player fills `window.innerHeight` (`hooks/useWindowHeight.js`) and Home/Wrapping fill the iframe and scroll inside it (see tech.md). The band colour is the slide background; a `.player-dim` layer dims the bands under popups.
- **Loading**: `index.html` paints the A2 skeleton (with Home's heading) before scripts run, hidden for the first 300 ms; `Home.jsx` holds its loading page until 300 ms after the iframe started (neutral greys until Jira's theme tokens arrive); `App.jsx` lazy-loads `Player.jsx` (which imports the story fonts and `player.css`) and starts the download when a sprint or the sample is opened.
- **Action item sprints** (backend): `storyWithState` fills in `sprintName` for records saved without it from each item's Sprint field (`currentSprintName`: active, else first future, else last closed, else backlog) and saves it back. If that read fails, it's logged and the tag stays empty.
