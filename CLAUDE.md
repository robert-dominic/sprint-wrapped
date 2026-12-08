# Sprint Wrapped

A Jira app (Atlassian Forge, Custom UI) that turns a finished sprint into a 10-slide story the team watches together, and acts on in place. Built for Atlassian Codegeist 2026. Build target: Sunday Dec 13. Submission: Dec 20 (hard deadline Dec 22).

Always read these before working:
@docs/steering/product.md
@docs/steering/tech.md
@docs/steering/structure.md

## How we work
- We build one spec at a time from `docs/specs/<nn-name>/`. Each spec has `requirements.md` (what), `design.md` (how) and `tasks.md` (checklist).
- When asked to work on a spec: read all three files, do the tasks in order, and tick each box in `tasks.md` (`- [x]`) as you finish it.
- Don't build anything that isn't in the current spec. If something is missing or unclear, stop and ask. Don't guess.
- If you change a decision that a steering doc records, update that steering doc in the same task.

## Hard rules
- NEVER use a browser: no Chrome, Chromium, Playwright, Puppeteer, screenshots or headless browsers. They burn the developer's mobile data. Verify with `npm test`, builds and `forge lint` only.
- Everything is bundled: fonts, icons, images, libraries. Nothing loads from the internet at runtime (Forge Custom UI blocks it).
- `src/engine/` is pure: no Forge or network imports, and every function is unit tested.
- Never commit secrets or `.env` files.
- For Forge or Jira API details (scope names, endpoints, module config), check the Forge MCP and skills docs first. Don't rely on memory.

## End every task with this report
1. What you built or changed (files)
2. Test, build and `forge lint` results
3. Whether `forge deploy` is needed (always after a `manifest.yml` change, then `forge install --upgrade`)
4. What the developer should check by hand in Jira, as a short numbered list

## Commands
- `npm test`: engine unit tests (Vitest)
- `forge lint`: manifest and config check
- `forge deploy`: push to Atlassian (needed after manifest changes)
- `forge tunnel`: live reload + backend logs while developing
- `cd static/app && npm run build`: frontend build (Vite → `static/app/dist`)
- `forge logs -e development --since 15m`: backend logs of the deployed app
- Forge CLI rules (flags, tunnel, upgrades): see `docs/steering/tech.md` → Forge CLI notes
