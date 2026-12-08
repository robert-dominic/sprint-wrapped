# 00 Foundation: tasks

- [ ] 1. Read CLAUDE.md, all steering docs and this spec. Inspect what `forge create` generated and list it.
- [ ] 2. Convert or confirm the frontend as React + Vite in `static/app`; update manifest resources if the build path changes; placeholder `App.jsx`.
- [ ] 3. Create the backend and frontend folder structure from `structure.md`.
- [ ] 4. Add the bundled fonts (@fontsource) and `styles/tokens.css` + `styles/base.css` (body uses --bg, --ink, --font-body).
- [ ] 5. Add Vitest; write `util/time.js` and `util/stats.js` with tests (median of even/odd/empty; Day/hour/minute labels at each boundary).
- [ ] 6. Update `manifest.yml` with all permissions from design.md (confirm scope names via the Forge docs/MCP).
- [ ] 7. Add `.gitignore`.
- [ ] 8. Verify: `npm test`, frontend build, `forge lint`. Report in the CLAUDE.md format, including that `forge deploy` + `forge install --upgrade` are needed (the manifest changed).
