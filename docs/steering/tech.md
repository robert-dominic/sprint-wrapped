# Tech

## Platform
- **Atlassian Forge**, Jira Cloud. Module: `jira:projectPage` (a tab at the top of a project).
- Manifest `layout: blank` on the project page (Forge: "no margins or breadcrumbs and no header"). Jira's project tabs stay; its page title is gone, so Home shows its own small "Sprint Wrapped" heading.
- **Custom UI**: a React app in an iframe, served from `static/app`. We need Custom UI (not UI Kit) for SVG animation and full visual control.
- Node.js 22 or 24 LTS. Forge CLI is installed globally.
- Forge skills and MCP are installed (`forge skills install`). Use them to confirm module config, scope names and API details.

## Frontend
- React + Vite, plain CSS with design tokens (CSS variables). No CSS framework.
- Talk to the backend only through `@forge/bridge` `invoke('<resolverName>', payload)`. Use `view.getContext()` for the project key.
- Animation: hand-written SVG + `requestAnimationFrame` for the ribbon (ported from the designer's prototype). CSS keyframes for text entrances. Add a library only if a spec says so.
- Fonts bundled from the `@fontsource/unbounded` and `@fontsource/figtree` npm packages (imported in `main.jsx`; Vite copies the woff2 files into the build). Extra font files go in `static/app/src/assets/fonts`. Nothing from Google Fonts or any CDN.
- The manifest needs the inline-styles content permission (React and animation set inline styles).
- Stage: a fixed 1920×1080 element scaled with `transform: scale(k)`, k = min(width / 1920, height / 1080), centred (`components/Stage.jsx`).
- **Full-bleed ribbon**: the ribbon is drawn behind the stage in a player-wide layer (`Stage`'s `back`): its SVG view box is the stage's coordinates widened to the whole player, and strand ends that touch a stage edge run on straight past it (`bleedEnds` in `ribbon/shapes.js`, tested), so it flows edge to edge with no cut ends in the bands. Text stays on the 16:9 stage. The stage itself has no background; while a popup is open the bands are dimmed (`dimBands`).
- **Sizing in Jira**: the Forge docs say nothing about this module's iframe height (`jira:projectPage` has no `viewportSize`, `@forge/bridge` has no resize API, the context has no size). Measured in Jira with `layout: blank` (temporary readout, Dec 10): the iframe has a **fixed height equal to the visible area below Jira's tabs** (`innerHeight` 591 = visible height); when our content grew to 1311 px, `innerHeight` stayed 591, the content scrolled inside our iframe, and Jira's page didn't scroll. So:
  - The player fills exactly `window.innerHeight` and follows `resize` (`hooks/useWindowHeight.js`); no measuring. Scroll bars are hidden while playing (`html.playing`). The stage scales to fit; bands beside it use the slide background.
  - Home and Wrapping fill the iframe (`html`, `body` 100%, `#root` min-height 100%). Longer content scrolls the document itself: one scroll bar, inside our app. No nested scroll areas.
  - Never use `100vh` for layout (Forge warns its frames handle viewport units badly); use `innerHeight` or percentages.
- **Where the user is lives in the URL**: `view.createHistory()` (available for `jira:projectPage`; paths are relative to the app's URL, per the Forge bridge docs) keeps the route in the project page's own URL: `/` Home, `/sprint/{id}` wrapping, `/sprint/{id}/slide/{n}` a story, `/sample/slide/{n}` the sample (pure `route.js`, tested). Opening Home or a story pushes an entry; a slide change replaces it, so Back / Forward move between Home and stories. `main.jsx` reads the history before the first render (the boot skeleton stays up), so a refresh opens the same place: a sprint's story straight from storage (`getStory`) on the same slide; a sprint that isn't wrapped (yet, or after a `STORY_VERSION` bump) goes to Wrapping. Outside Jira (no history) the app runs without remembering.
- **Loading**: Jira shows its own loading skeleton before our iframe loads; Forge has no setting to change it for this module (`emitsReadyEvent` exists only for `global:ui`). So ours shows only when Home's data takes longer than 300 ms: `index.html` paints Home's heading + skeleton before any script runs but keeps it hidden for 300 ms (CSS animation delay), and `Home.jsx` keeps its loading page hidden until 300 ms after the iframe started (`performance.now()`). A fast load goes from Jira's skeleton straight to the list. Both skeletons share one geometry (`Skeleton.jsx`); neutral greys until Jira's theme tokens arrive (the body stays transparent until then). The player, ribbon, `player.css` and the Unbounded/Figtree fonts are a separate chunk (`React.lazy`), fetched when a sprint or the sample is opened.
- **Present**: the Custom UI iframe allows `fullscreen` (Forge "Custom UI iframe" feature policies). Present calls `requestFullscreen()` on the player when `document.fullscreenEnabled`; if that's off or refused, it shows a tip (Jira's expand button, then F11). The iframe also allows `clipboard-write` (Copy summary).
- The story's people are shown as initials on a colour circle; Jira avatar URLs would load images from outside the app.
- **Theme rule:** the app chrome (Home and any screen outside the story) follows Jira's light/dark theme. `main.jsx` calls `view.theme.enable()` from `@forge/bridge`, and those screens take every colour from Atlassian design tokens (`var(--ds-…)`, with the light value as fallback). Our `tokens.css` colours (--bg, --card, --ink, --blue, …) are for the story player only (slides, its popups and side panel), which keeps its own dark look whatever Jira's theme is. Home and Wrapping use Jira's font (`--ds-font-family-body`, system font fallback) as Rodie drew them; the story uses Unbounded + Figtree. Spacing and radii from `tokens.css` are used everywhere.

## UI rules (story player)
- **A. One type scale** (stage px, `styles/player.css`): Hero 240 (the one big number per slide) > Large 88 (slide titles, card numbers) > Medium 40 (names, card headings, item titles) > Small 32 (labels, sentences, buttons) > Extra small 25 (meta: keys, dates, owners, tags). **One spacing scale**: 8 · 16 · 24 · 32 · 48 · 64. No other sizes; shrink content only where needed.
- **B. Slides flow**: text stacks in a flex column (`.flow`) and is never pinned where it can overlap. Only things tied to a ribbon shape are placed, from the shared layouts in `ribbon/shapes.js`. Big titles shrink to fit 1 line, 2 at most (`FitTitle` + pure `slides/fit.js`). Content stays between y 132 and 950; the ribbon stays above 950 too (`RIBBON_FLOOR`), clear of the arrows and "N / total".
- **C. Popups and side panels** scale with the stage and keep their proportions; never larger than the stage (1920×1080). Popups live inside the stage. The side panel is a drawer: drawn at stage size in the player-wide layer (`Stage`'s `edge`), scaled by the same k, flush with the player's right edge, sliding in with a transform and back out when it closes. The player's boxes use `overflow: clip` and dialogs focus with `preventScroll`, so opening one never shifts the screen. Scroll bars inside the story are thin, blue thumb, transparent track.
- **Nothing in the navigation row**: slide content ("+ N more", tips) stays in the slide, never beside the arrows. "+ N more" sits under the last card or row, on the right.
- **Labels never overlap shapes**: a label tied to a shape gets its own space from the shared layout (e.g. the Velocity usual label in the gutter left of the columns, on the slide background; the knot in the free space beside the Bottlenecks title, above the cards; it stays tied until every card shown on the slide has an action item, then animates straight into its untied state, whose strands run edge to edge, in the gap between the title block and the cards on the left (`UNTIED_BAND`) and fanning up through the free space on the right, so the full-bleed run-ons hide both ends; no in-between state, and items behind "+ N more" don't count); both are tested in `test/ribbon/`.
- **Text never clips**: short lists in fixed-height cards (Scope's Added/Removed) show only the rows that fit inside the card's padding and grow "+ N more" (`rowsToTry` + `useFitSize`); labels that must fit a slot step down in size (`ColumnTrack`, `hooks/useFitSize.js` + pure `firstFitting`); card text steps down the type scale, then the card grows.
- **D. Clickable looks clickable**: links (`.link`, blue, underline on hover), buttons (`.btn`), clickable cards (hover + "View ›"), pointer cursor. Anything else looks plain: done states are chips, not disabled buttons; a card with nothing behind it isn't clickable. Buttons and chips centre their content both ways; icons are line SVGs (`components/Icon.jsx`) on the text's centre line, not glyphs like "→" or "✕".
- **One overlay at a time**: a popup opened from a side panel (Create action item, Reassign, person card) closes the panel as it opens, so the popup is in front with focus.
- **Our own form fields**: no native `<select>` or date input in the story. Dropdowns are `components/Select.jsx` (avatar + name + optional small secondary text, chevron icon, keys ↑ ↓ Home End Enter Space Esc Tab) and due dates `components/DatePicker.jsx` (a brand calendar, no quick picks, opening on the chosen date's month or this month, today ringed, days before today not pickable; pure date helpers in `dates.js`). Their lists and calendar float in `components/Popover.jsx`, drawn on the stage (so a popup's scroll box never clips them, and they scale with the stage), below their field or above it when there's no room on the stage. Inside a dialog they handle Esc themselves first (`data-own-escape`, honoured by `useFocusTrap`). Every field in a popup shares one style (`.field`); a focused (or open) field shows only its own border in blue, with no outline or ring (it overrides the stage-wide yellow `:focus-visible` outline, which stays for buttons and links).
- **Hover tips**: one plain line each (award pills, team numbers), drawn once on the stage above everything by `components/Tooltip.jsx`; the player hands slides `ui.tip(text)` props. Texts live in `slides/text.js` (`AWARD_TIPS`, `METRIC_TIPS`).
- **Loading in place**: a button whose popup needs data (Create action item, Reassign) shows a spinner in place of its label (`BusyButton`, same width) while the data loads; the popup opens only when it's ready, or with the error and a retry. No "Loading…" popups.
- **Words**: "items", never "work items"; "mid-sprint" for things added or removed after the start; destinations "→ Sprint 5" / "→ Backlog" on chips, tags and panel meta, "Sprint 5" / "the Backlog" in sentences. Zero parts are dropped from sentences, a zero count is a dimmed "0" (never "−0"), meta lines join parts with " · ", and counts agree with their noun (`slides/text.js`, tested in `test/ui/`).

## Backend
- `@forge/resolver` in `src/index.js` defines the resolvers. They are thin: call `src/jira/`, pass the data to `src/engine/`, return JSON.
- Resolvers read the project key from the resolver context (`context.extension.project.key`), never from the payload.
- Never turn a failed Jira call into empty data ("no board", "no sprints"). `getJson` logs `{ path, status, message }` and throws; resolvers log and re-throw so the UI shows its error state.
- All Jira GETs go through `src/jira/request.js` (`getJson(route\`…\`)`, as the user). Parallel calls use `mapWithLimit` (`src/jira/limit.js`) with a small limit.
- Jira calls through `@forge/api`:
  - `api.asUser()` for work items (search, changelog, comments), sprints, boards list, and **all writes**, so reads respect the viewer's permissions and actions are made as the person clicking.
  - `api.asApp()` for read-only **board metadata** (board configuration, column names and their statuses). Those endpoints need board-admin rights as a user, and ordinary team members must not be refused. Only that metadata; never work item data or writes. The permission check is that the board id must come from the board list fetched with `asUser()`, which proves the viewer can see the board.
  - Any other `asApp()` use only where a spec says so. If a spec does use `asApp()` on a user's behalf, it must check that user's permission first (Jira permissions REST API), because `asApp()` skips Jira's own checks.
- Jira REST APIs we expect to use (confirm exact paths and scopes via the Forge docs/MCP):
  - Agile: boards for a project, board configuration (columns), sprints of a board, move issues to a sprint.
  - Platform: issue search (JQL) with changelog, fields (to find the story points field, which varies per site), issue types, create issue, issue links, assign, comment.
  - Sprint boards: don't decide by board type or the `/board/{id}/features` API (it missed sprints on a team-managed `simple` board, and needs board admin). A board supports sprints when `GET /rest/agile/1.0/board/{id}/sprint` answers 200; Jira answers 400 "does not support sprints" for Kanban. Any other failure is an error.
  - The `jira:projectPage` context has `extension.project.key` (and `extension.board.id` / `.type` in Jira Software). Prefer that board when it supports sprints.
  - The agile sprint list is ordered by state and backlog position, not date: read every page and sort newest-first by start date ourselves.
  - Home's "X of Y done" and past sprints' finished counts use the status **at that sprint's completion** (closed sprints), replayed from status changelogs; active sprints use the current status. Sub-tasks are excluded (`issuetype not in subTaskIssueTypes()`).
  - Issues in a sprint come from JQL search (`POST /rest/api/3/search/jql`, nextPageToken). The agile `GET /rest/agile/1.0/sprint/{id}/issue` is deprecated and not available to new apps. `sprint = <id>` misses items removed mid-sprint: project items updated since the start that aren't in the sprint now are checked against their Sprint field history.
  - Changelogs come from `POST /rest/api/3/changelog/bulkfetch` (up to 1000 issues and 10 field ids per call, paginated with nextPageToken), filtered to status, assignee, the Sprint field and the points field(s). Not from search `expand=changelog`, which truncates long histories.
  - Status categories come from `GET /rest/api/3/status` (every status of the site, so items from other projects resolve too). The Bug type comes from `GET /rest/api/3/project/{key}/statuses`. Points and Sprint field ids come from `GET /rest/api/3/field` (Sprint: schema `com.pyxis.greenhopper.jira:gh-sprint`; points: number fields named "Story point estimate" / "Story Points"), cached in KVS for a day.
  - `statusCategoryChangedDate` isn't documented as a JQL field, and wouldn't count reopened items correctly, so completion-time counts replay changelogs instead.
  - A sprint id from the frontend is trusted only after reading the sprint as the user and finding its board in the project's board list (also read as the user).
- **Limits:** resolvers time out after 25 s. Batch requests, request only the fields we need, paginate carefully. If a large sprint risks the limit, the spec will move work to an async job.
- **Storage:** Forge storage (KVS, `@forge/kvs`, backend only; there is no frontend storage API) caches a wrapped sprint's story and the team's Hit/Missed goal answers. Key by sprint id.
  - Keys: `story:{sprintId}` (head with `version` and `parts`) + `story:{sprintId}:{n}` pieces; `wrap:{sprintId}:read|trace` for a wrap in progress (deleted when the story is saved); `meta:fields`.
  - KVS values are limited to 240 KiB, so JSON is stored as text in pieces of 60 000 characters (`src/wrap/chunks.js`).
  - Bump `STORY_VERSION` in `src/storage/cache.js` whenever the story shape changes; older cached stories then count as not wrapped. (Version 3 since spec 05: bottleneck `where`/`title`/`sentence`, unfinished `columns`/`stoppedIndex`, added items' `finished`, "to" in date ranges. Version 4 since the Dec 19 wording review: "before it started" for To Do bottlenecks, time `headline.tiedWith` and no time sentence, the Helper award and comments counted only on others' items, a whole-number velocity usual and a tip with a full stop, one-day date ranges.)
  - Also `actions:{sprintId}` (`{ created: [{ fromKey, key, title, assigneeId, dueDate, sprintName, at }], reassigned: [{ key, from, to, at }] }`, one reassigned entry per item, keeping the first `from`) and `goals:{sprintId}` (`{ [goalIndex]: 'hit' | 'missed' }`).
- **Actions** (`src/actions/`): every write is as the user. Each action checks that the sprint belongs to this project's board and that the item is in the cached story (a bottleneck for action items, an unfinished item for reassign).
  - Expected failures are thrown as `ActionError` (`src/jira/errors.js`), with a human message per action and status (401/403/404/400/429). The resolver logs them and answers `{ ok: false, message }`; Forge's invoke doesn't reliably pass thrown messages to the frontend. Any other error is logged and re-thrown.
  - Follow-up writes (link and move to sprint after create; the comment after reassign) are not undone when they fail: the main write stays, and the answer carries `warnings`.
  - The next sprint for an action is read live (`nextSprintAfter`: an active sprint other than this one, else the first future one in board order, else none → backlog).
  - Action items saved before spec 05 have no `sprintName`. `storyWithState` then reads each item's Sprint field as the user (`key in (…)` search) and saves the sprint it's in now (active, else first future, else last closed; none = backlog). If that fails it's logged and the sprint stays unknown (no tag), never "Backlog".
  - Links to work items are relative (`/browse/KEY`); the frontend opens them with `@forge/bridge`'s router (spec 05).
  - The sample story's actions run the same checks without calling Jira, save nothing, and answer with `sample: true` (created keys are `SAMPLE-n`).
  - Writes that answer 201/204 with no body are fine: `tryRequest` returns `data: null`.
- **Wrap flow:** four resolver calls in sequence (`wrapStep` with `read`, `trace`, `bottlenecks`, `highlights`), each well inside the 25 s limit. Each logs `wrapStep { sprintId, step, ms, count }`.
- Calculate on demand when the tab opens. Don't depend on the sprint-closed event; it is unreliable.

## Permissions (manifest scopes)
Confirmed with the Forge MCP (`get-api-required-scopes`). Classic scopes where the API offers them; the agile APIs only publish granular ones.
- `read:jira-work`: projects, JQL search with changelog/comments, fields, issue types, statuses
- `read:jira-user`: users
- `write:jira-work`: create issue, issue link, assign, comment
- `read:board-scope:jira-software` + `read:project:jira`: boards of a project
- `read:board-scope.admin:jira-software`: board configuration (columns → statuses)
- `read:sprint:jira-software`, `write:sprint:jira-software`: sprints of a board; move an action item into the next sprint
- `storage:app`: KVS
- Content: `styles: unsafe-inline`

Keep scopes minimal: add one only when a new API needs it, and look it up first. Any scope change needs `forge deploy` then `forge install --upgrade`, and is a major version upgrade.

## Forge CLI notes
- Run every Forge command (except `create`, `version`, `login`) from the app root.
- `forge deploy --non-interactive -e development` (development unless told otherwise). Never `--no-verify`.
- `forge install --non-interactive --upgrade --site <site> --product jira -e development` after scope or permission changes.
- `forge lint` after every manifest change.
- Tunnel: code changes hot-reload, no redeploy. After a manifest change: redeploy, then restart the tunnel. If the tunnel was closed after changes, ask before redeploying.
- Logs: `forge logs -e development -n 50 --since 15m`; add `--verbose` to a failing command to troubleshoot.

## Testing
- Vitest for `src/engine/` (pure functions with fixture data in `src/sample/` and `test/fixtures/`), and for pure helpers outside the engine (e.g. `src/jira/boardRules.js` → `test/jira/`), including the frontend's pure code: ribbon shapes (`static/app/src/ribbon/shapes.js` → `test/ribbon/`) and wording/title-fit rules and calendar helpers (`static/app/src/slides/text.js`, `fit.js`, `dates.js` → `test/ui/`). `npm test` runs `test/**/*.test.js`.
- No browser testing of any kind. The developer checks the UI by hand in Jira with `forge tunnel`.
- Before reporting a task done: `npm test`, frontend build (`npm run build` in `static/app`, output `static/app/dist`), `forge lint`.

## Conventions
- JavaScript (ES modules). JSDoc types on engine functions and on the slide data contract.
- Small files, one responsibility each. Names: `camelCase.js` for modules, `PascalCase.jsx` for components.
- No dead code, no commented-out blocks, no console.log left in frontend code (backend logs are fine while developing).
