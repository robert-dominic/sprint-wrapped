Pure logic: raw sprint data in, story out. No Forge or network imports; every function is unit tested in `test/engine/`.
- `index.js`: `buildStory(input)` → `{ sprint, slides[] }`
- `types.js`: the input shape and every slide's output (JSDoc)
- `context.js`: per-sprint context shared by the slides
- `slides/`: one file per slide, each `(input, ctx) => slideData | null`
- `util/`: history replay, columns, points rule, people, goals, time, stats, labels
- `normalize.js` (spec 03): raw Jira shapes → engine input shape
