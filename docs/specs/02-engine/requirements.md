# 02 Engine: requirements

Goal: the pure engine that turns one sprint's data into the 10-slide story. No Jira calls in this spec. It works on a fixed input shape, and spec 03 fills that shape from Jira. Correct numbers matter more than anything else in the product.

1. `buildStory(input)` in `src/engine/index.js` returns `{ sprint, slides }` as described in structure.md. Slides with too little data return null and are removed.
2. Every rule in product.md "Calculation rules" is implemented, in one file per slide under `src/engine/slides/`.
3. Status is always judged at the right moment: "finished" means Done **at the sprint's completion time**, worked out from status history, never from today's status.
4. All durations count only time inside the sprint window (start → completion), and only while the item was in the sprint.
5. Points or items: one unit for the whole story (rule in design.md), with `unit` in the output so the UI can say "points" or "items".
6. The sample sprint (`src/sample/sampleSprint.js`) is a complete engine input that reproduces the numbers in the designer's prototype (listed in design.md). A test checks this.
7. Edge-case fixtures in `test/fixtures/` cover: no story points, no sprint goal, several goals, no Bug type, zero bugs, a sprint that lasted minutes, fewer than 3 past sprints, nothing added or removed, everything finished, a single person, an app/bot account in the history.
8. Every slide function has unit tests. `npm test` passes.
