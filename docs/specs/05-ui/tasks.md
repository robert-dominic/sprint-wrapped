# 05 UI: tasks

- [x] 1. View every frame and the prototype; write docs/design/figma-index.md; update tokens.css.
- [x] 2. inColumn label fix in the engine (+ tests).
- [x] 3. Stage + sizing (research Forge Custom UI sizing; record it in tech.md), SlideFrame, keyboard, Present with fallback tip.
- [x] 4. ribbon/shapes.js (+ tests for every slide and the extremes) and ribbon/engine.js.
- [x] 5. Slides 1–5 in her design.
- [x] 6. Slides 6–10 in her design.
- [x] 7. Popup, ActionItemPopup (with saving/done/error), ReassignPopup, PersonCard.
- [x] 8. SidePanel with the six lists.
- [x] 9. Celebration, count-up, entrance stagger, Time's 0.7 s pause, reduced motion.
- [x] 10. Home + Wrapping restyled with every state (skeleton, empty, no board, error, older sprints), light and dark.
- [x] 11. Routing: Home → Wrapping → Player; sample → Player; delete StoryCheck.
- [x] 12. Update product.md / tech.md / structure.md.
- [x] 13. Verify: npm test, frontend build, forge lint. Report in the CLAUDE.md format, including the figma-index decisions. Hand checks (numbered): play Sprint 1 and the sample end to end; the ribbon morphs between every slide; no page scroll while playing; Present; each popup and side panel; Hit/Missed toggle; light and dark Home; reduced motion (OS setting) turns morphs off.

## Review round
- [x] 14. Rules A–D: type and spacing scales, flowing slides with fitted titles, popups and panels scaled with the stage, clickable vs plain (+ tech.md).
- [x] 15. Loading and sizing: boot skeleton, code-split player and fonts, content-height Home/Wrapping, player sized to the visible area with background bands.
- [x] 16. Slide fixes: 1 (title), 3 (cards, zero, sentence, View ›, ribbon), 5 (one card, knot states), 7 (rows, subtitle), 10 (filled cards, buttons, links).
- [x] 17. Person card landscape; side panel rows; action items' real sprint (backend).
- [x] 18. Tests (wording/zero rules, title fitting, knot states, ribbon floor); verify: npm test, build, forge lint.
- [x] 19. Sizing round: `layout: blank`, player fills `innerHeight`, Home/Wrapping fill the iframe and scroll inside it, Home heading, skeleton only after 300 ms, sizing findings in tech.md.
- [x] 20. Layout round: Home heading size; Bottlenecks and Unfinished "+ N more" under the cards; knot in free space; Unfinished rows (stack, fitted column labels); Velocity label gutter and tip; one Quality bar and stat card layout; Summary text fit; spinner buttons; side panel drawer at the player's edge; centred buttons with SVG icons; tests for the layouts and fitting.
- [x] 21. Time labels on one line each (fitted to their segment); popups from a side panel close it; copy catalog in `docs/copy-catalog.md`.
- [x] 22. Wording + UI review of slides 1–10 (requirements 46–48), with tests for the wording rules, dates and the ribbon bleed; `STORY_VERSION` 4; copy catalog updated.
- [x] 23. Hand-check fixes (requirement 49): Scope list cards fit inside their padding; date picker without quick picks; tests for row fitting.
- [x] 24. Date picker restored to the earlier calendar (minus quick picks); the route in the page URL (`route.js`, `view.createHistory`), refresh and Back / Forward reopen the same place (requirement 50).
- [x] 25. Untied knot strands edge to edge (requirement 51), tested in `test/ribbon/`.
- [x] 26. Knot always tied: loosened/untied states, `knotState`, `UNTIED_BAND` and their tests removed; the ribbon no longer depends on action items (requirement 30).
- [x] 27. Knot: tied until every shown card has an action item, then untied (requirements 30, 51); the loosened state and its tests removed, the untied state restored as before.
- [x] 28. Popup fields on focus: blue border only, no yellow outline (`.popup .field:focus`, overriding `.stage :focus-visible`).
- [x] 29. Slide 6: award pills under their own person's card (stacked, `awardPillLayout`, tested); hovering a whole card shows its tip after a short delay.
