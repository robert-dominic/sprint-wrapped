# 00 Foundation: tasks

- [x] 1. Read CLAUDE.md, all steering docs and this spec. Inspect what `forge create` generated and list it.
- [x] 2. Convert or confirm the frontend as React + Vite in `static/app`; update manifest resources if the build path changes; placeholder `App.jsx`.
- [x] 3. Create the backend and frontend folder structure from `structure.md`.
- [x] 4. Add the bundled fonts (@fontsource) and `styles/tokens.css` + `styles/base.css` (body uses --bg, --ink, --font-body).
- [x] 5. Add Vitest; write `util/time.js` and `util/stats.js` with tests (median of even/odd/empty; Day/hour/minute labels at each boundary).
- [x] 6. Update `manifest.yml` with all permissions from design.md (confirm scope names via the Forge docs/MCP).
- [x] 7. Add `.gitignore`.
- [x] 8. Verify: `npm test`, frontend build, `forge lint`. Report in the CLAUDE.md format, including that `forge deploy` + `forge install --upgrade` are needed (the manifest changed).
