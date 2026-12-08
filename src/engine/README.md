Pure logic: raw sprint data in, story out. No Forge or network imports; every function is unit tested in `test/engine/`.
- `index.js`: `buildStory(input)` → `{ sprint, slides[] }`
- `normalize.js`: raw Jira shapes → engine input shape
- `slides/`: one file per slide, each `(input, ctx) => slideData | null`
- `util/`: `time.js`, `stats.js`, `labels.js`
