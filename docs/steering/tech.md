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

## Backend
- `@forge/resolver` in `src/index.js` defines the resolvers. They are thin: call `src/jira/`, pass the data to `src/engine/`, return JSON.
- Jira calls through `@forge/api` (`api.asUser()` for reads that should respect the viewer's permissions, and for writes, so actions are made as the person clicking; `asApp()` only where a spec says so). If a spec does use `asApp()` on a user's behalf, it must check that user's permission first (Jira permissions REST API), because `asApp()` skips Jira's own checks.
- Jira REST APIs we expect to use (confirm exact paths and scopes via the Forge docs/MCP):
  - Agile: boards for a project, board configuration (columns), sprints of a board, move issues to a sprint.
  - Platform: issue search (JQL) with changelog, fields (to find the story points field, which varies per site), issue types, create issue, issue links, assign, comment.
  - Issues in a sprint come from JQL search (`GET /rest/api/3/search/jql` with `sprint = <id>`). The agile `GET /rest/agile/1.0/sprint/{id}/issue` is deprecated and not available to new apps.
- **Limits:** resolvers time out after 25 s. Batch requests, request only the fields we need, paginate carefully. If a large sprint risks the limit, the spec will move work to an async job.
- **Storage:** Forge storage (KVS, `@forge/kvs`, backend only; there is no frontend storage API) caches a wrapped sprint's story and the team's Hit/Missed goal answers. Key by sprint id.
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
- Vitest for `src/engine/` (pure functions with fixture data in `src/sample/` and `test/fixtures/`).
- No browser testing of any kind. The developer checks the UI by hand in Jira with `forge tunnel`.
- Before reporting a task done: `npm test`, frontend build (`npm run build` in `static/app`, output `static/app/dist`), `forge lint`.

## Conventions
- JavaScript (ES modules). JSDoc types on engine functions and on the slide data contract.
- Small files, one responsibility each. Names: `camelCase.js` for modules, `PascalCase.jsx` for components.
- No dead code, no commented-out blocks, no console.log left in frontend code (backend logs are fine while developing).
