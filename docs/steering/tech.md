# Tech

## Platform
- **Atlassian Forge**, Jira Cloud. Module: `jira:projectPage` (a tab at the top of a project).
- **Custom UI**: a React app in an iframe, served from `static/app`. We need Custom UI (not UI Kit) for SVG animation and full visual control.
- Node.js 22 or 24 LTS. Forge CLI is installed globally.
- Forge skills and MCP are installed (`forge skills install`). Use them to confirm module config, scope names and API details.

## Frontend
- React + Vite, plain CSS with design tokens (CSS variables). No CSS framework.
- Talk to the backend only through `@forge/bridge` `invoke('<resolverName>', payload)`. Use `view.getContext()` for the project key.
- Animation: hand-written SVG + `requestAnimationFrame` for the ribbon (ported from the designer's prototype). CSS keyframes for text entrances. Add a library only if a spec says so.
- Fonts bundled from the `@fontsource/unbounded` and `@fontsource/figtree` npm packages (imported in `main.jsx`; Vite copies the woff2 files into the build). Extra font files go in `static/app/src/assets/fonts`. Nothing from Google Fonts or any CDN.
- The manifest needs the inline-styles content permission (React and animation set inline styles).
- Stage: a fixed 1920×1080 element scaled with `transform: scale()` to fit the available tab width.
- **Theme rule:** the app chrome (Home and any screen outside the story) follows Jira's light/dark theme. `main.jsx` calls `view.theme.enable()` from `@forge/bridge`, and those screens take every colour from Atlassian design tokens (`var(--ds-…)`, with the light value as fallback). Our `tokens.css` colours (--bg, --card, --ink, --violet, …) are for the story slides only, which keep their own dark look. Fonts, spacing and radii from `tokens.css` are used everywhere.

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
  - Bump `STORY_VERSION` in `src/storage/cache.js` whenever the story shape changes; older cached stories then count as not wrapped.
  - Also `actions:{sprintId}` (`{ created: [{ fromKey, key, title, assigneeId, at }], reassigned: [{ key, from, to, at }] }`, one reassigned entry per item, keeping the first `from`) and `goals:{sprintId}` (`{ [goalIndex]: 'hit' | 'missed' }`).
- **Actions** (`src/actions/`): every write is as the user. Each action checks that the sprint belongs to this project's board and that the item is in the cached story (a bottleneck for action items, an unfinished item for reassign).
  - Expected failures are thrown as `ActionError` (`src/jira/errors.js`), with a human message per action and status (401/403/404/400/429). The resolver logs them and answers `{ ok: false, message }`; Forge's invoke doesn't reliably pass thrown messages to the frontend. Any other error is logged and re-thrown.
  - Follow-up writes (link and move to sprint after create; the comment after reassign) are not undone when they fail: the main write stays, and the answer carries `warnings`.
  - The next sprint for an action is read live (`nextSprintAfter`: an active sprint other than this one, else the first future one in board order, else none → backlog).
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
- Vitest for `src/engine/` (pure functions with fixture data in `src/sample/` and `test/fixtures/`), and for pure helpers outside the engine (e.g. `src/jira/boardRules.js` → `test/jira/`). `npm test` runs `test/**/*.test.js`.
- No browser testing of any kind. The developer checks the UI by hand in Jira with `forge tunnel`.
- Before reporting a task done: `npm test`, frontend build (`npm run build` in `static/app`, output `static/app/dist`), `forge lint`.

## Conventions
- JavaScript (ES modules). JSDoc types on engine functions and on the slide data contract.
- Small files, one responsibility each. Names: `camelCase.js` for modules, `PascalCase.jsx` for components.
- No dead code, no commented-out blocks, no console.log left in frontend code (backend logs are fine while developing).
