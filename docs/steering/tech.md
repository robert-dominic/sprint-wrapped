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
- Fonts bundled as files (`static/app/src/assets/fonts`). Nothing from Google Fonts or any CDN.
- The manifest needs the inline-styles content permission (React and animation set inline styles).
- Stage: a fixed 1920×1080 element scaled with `transform: scale()` to fit the available tab width.

## Backend
- `@forge/resolver` in `src/index.js` defines the resolvers. They are thin: call `src/jira/`, pass the data to `src/engine/`, return JSON.
- Jira calls through `@forge/api` (`api.asUser()` for reads that should respect the viewer's permissions, and for writes, so actions are made as the person clicking; `asApp()` only where a spec says so).
- Jira REST APIs we expect to use (confirm exact paths and scopes via the Forge docs/MCP):
  - Agile: boards for a project, sprints of a board, issues in a sprint.
  - Platform: issue search (JQL) with changelog, fields (to find the story points field, which varies per site), issue types, create issue, issue links, assign, comment.
- **Limits:** resolvers time out after 25 s. Batch requests, request only the fields we need, paginate carefully. If a large sprint risks the limit, the spec will move work to an async job.
- **Storage:** Forge storage (KVS) caches a wrapped sprint's story and the team's Hit/Missed goal answers. Key by sprint id.
- Calculate on demand when the tab opens. Don't depend on the sprint-closed event; it is unreliable.

## Testing
- Vitest for `src/engine/` (pure functions with fixture data in `src/sample/` and `test/fixtures/`).
- No browser testing of any kind. The developer checks the UI by hand in Jira with `forge tunnel`.
- Before reporting a task done: `npm test`, frontend build, `forge lint`.

## Conventions
- JavaScript (ES modules). JSDoc types on engine functions and on the slide data contract.
- Small files, one responsibility each. Names: `camelCase.js` for modules, `PascalCase.jsx` for components.
- No dead code, no commented-out blocks, no console.log left in frontend code (backend logs are fine while developing).
