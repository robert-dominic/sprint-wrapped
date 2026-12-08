# 00 Foundation: design

## Frontend
- If the template's frontend isn't Vite + React, replace it with a Vite + React app in `static/app`, keeping the manifest `resources` path pointing at the built output. Vite `base: './'` so assets load inside the Forge iframe.
- `App.jsx` shows a placeholder "Sprint Wrapped" heading so the tab proves it works after the conversion.
- `styles/tokens.css` defines CSS variables:
  - colours: --bg #14101F, --card #241C36, --ink #FFF4E6, --soft #BFB4CC, --violet #8E7CFF, --teal #3DD6C6, --coral #FF6B4A, --yellow #FFC94D, --pink #FF9BC8
  - fonts: --font-head "Unbounded", --font-body "Figtree"
  - spacing scale 4/8/12/16/24/32/48/64, radii 12/16/20/28
- Fonts: add Unbounded (600, 700) and Figtree (400, 600, 700) as woff2 files from the official @fontsource npm packages (`@fontsource/unbounded`, `@fontsource/figtree`), imported in `main.jsx`. That bundles them with no network calls at runtime.

## Backend
- `src/index.js` keeps a single test resolver `ping` returning `{ ok: true }` until spec 01.
- Create the folders from `structure.md` with minimal placeholder modules where needed.
- `src/engine/util/time.js` with `durationMs(a, b)` and `sprintTimeLabel(ms, sprintLengthMs)` ("Day N" / hours / minutes rule from product.md); `src/engine/util/stats.js` with `median(numbers)`. Both tested. This proves the test setup on real code we will use.

## Permissions (manifest)
Look up the exact current scope names in the Forge docs/MCP. Cover:
- Read: projects, boards (agile), sprints (agile), issues incl. changelog and comments, fields, issue types, users, statuses.
- Write: create issue, create issue link, edit issue (assignee), add comment.
- Storage (app storage / KVS).
- Content: inline styles allowed (Custom UI).

## Tooling
- Vitest at the root (`npm test` → `vitest run`).
- `.gitignore`: node_modules, static/app/build or dist, .env*, .DS_Store, coverage.
