# Structure

```
sprint-wrapped/
├─ CLAUDE.md                  rules + links to steering (auto-loaded)
├─ manifest.yml               Forge app: modules, resources, permissions
├─ package.json               backend deps + scripts (test, lint)
├─ docs/
│  ├─ steering/               product.md · tech.md · structure.md
│  ├─ specs/<nn-name>/        requirements.md · design.md · tasks.md
│  └─ design/                 designer prototype, brief, Figma link
├─ src/                       BACKEND (runs on Forge)
│  ├─ index.js                resolver definitions only (thin), and the Rovo action handlers' exports
│  ├─ jira/                   one file per Jira concern: boards.js (+ columns, asApp),
│  │                          sprints.js, projects.js (projects the user can see), issues.js (sprint items, bugs), meta.js
│  │                          (statuses, fields, Bug type), search.js (JQL search),
│  │                          changelogs.js (bulk changelogs), actions.js (create/assign/
│  │                          comment, later), request.js (Jira calls), limit.js (concurrency);
│  │                          pure: boardRules.js, sprintRules.js, fieldRules.js, jql.js
│  ├─ engine/                 PURE logic: raw sprint data in → story out
│  │  ├─ index.js             buildStory(input) → { sprint, slides[] }
│  │  ├─ agentSummary.js      story → compact JSON for the Rovo agent
│  │  ├─ types.js             JSDoc: engine input shape + every slide's output
│  │  ├─ context.js           shared per-sprint context (window, points info, column times, …)
│  │  ├─ normalize.js         raw Jira shapes → engine input shape
│  │  ├─ slides/              one file per slide: overview.js, delivery.js, ...
│  │  ├─ actions/             suggest.js (prefilled action item), payloads.js (Jira write
│  │  │                       bodies, ADF, input checks)
│  │  └─ util/                history.js (statusAt, inSprintAt, timeline), columns.js,
│  │                          size.js (points rule), people.js, goals.js,
│  │                          time.js, stats.js, labels.js, plural.js
│  ├─ wrap/                   steps.js (the 4 wrap steps), assemble.js (pure: saved parts →
│  │                          engine input), chunks.js (pure: splitting big values)
│  ├─ rovo/                   handlers.js (the Rovo agent's 3 actions, thin), resolve.js (pure:
│  │                          project, sprint, bottleneck and person from the model's inputs)
│  ├─ actions/                handlers.js (real actions as the user), sample.js (simulated
│  │                          sample actions), storyItems.js (pure: checks against the story)
│  ├─ storage/                cache.js (KVS: stories, wrap parts in chunks), actions.js
│  │                          (action items, reassignments, goal answers), records.js (pure)
│  └─ sample/                 sampleSprint.js (engine input for the sample story)
├─ test/
│  ├─ engine/                 Vitest tests mirroring src/engine (+ sample.test.js, edgeCases.test.js)
│  ├─ jira/                   tests for pure helpers in src/jira
│  ├─ wrap/ · actions/ · storage/ · rovo/   tests for pure helpers in those folders (rovo/ also
│  │                          runs the action handlers with Jira mocked: the sample paths)
│  ├─ ribbon/ · ui/           tests for the frontend's pure ribbon shapes and wording/fit rules
│  └─ fixtures/               builders.js (input builders), edgeCases.js (edge-case sprints),
│                             jira/ (raw Jira JSON shaped like the documented responses)
└─ static/app/                FRONTEND (Custom UI, React + Vite)
   └─ src/
      ├─ main.jsx · App.jsx    entry + screen routing (Home → Wrapping → Player)
      ├─ api.js               all invoke() calls in one place
      ├─ plural.js            display plural ("1 person", "2 items")
      ├─ dates.js             pure calendar helpers for the due date picker
      ├─ route.js             pure: where the user is ↔ the page's URL path (Home, story, slide)
      ├─ screens/             Home.jsx, Wrapping.jsx (Jira theme), Player.jsx (the story)
      ├─ hooks/               useStory (story + actions, optimistic goals), useWindowHeight,
      │                       useReducedMotion, useCountUp, useFocusTrap, useFitSize
      ├─ slides/              S01Overview.jsx … S10Summary.jsx (data via props only),
      │                       common.js (display helpers: names, "went to", metric titles),
      │                       text.js (pure wording/zero rules), fit.js (pure title/text fitting)
      ├─ ribbon/              engine.js (morph loop), shapes.js (pure: slide data → 5 strands,
      │                       plus the layouts the slides share; tested in test/ribbon/),
      │                       palette.js (story colours, person colours)
      ├─ components/          Stage, SlideFrame, Ribbon, Popup, SidePanel, PanelLists (the six
      │                       lists), ActionItemPopup, ReassignPopup, PersonCard, Celebration,
      │                       Avatar, FitTitle, Icon, BusyButton, ColumnTrack, Select, DatePicker,
      │                       Popover (their floating list/calendar), Tooltip; Home: SprintRow,
      │                       ProgressBar, Badge, Skeleton
      ├─ styles/              tokens.css (story colours, type, spacing), base.css,
      │                       home.css (Home + Wrapping, Jira design tokens), player.css
      └─ assets/fonts/        Unbounded, Figtree (bundled files)
```

## Data flow
`App` → `api.js` → `invoke('wrapStep', …)` ×4 → resolver → `src/jira/*` fetches raw data → `engine/normalize` → `engine/buildStory` → cached in `storage/` → JSON back to the frontend → `Player` renders the slides in order, and `ribbon/shapes` turns each slide's numbers into strand shapes.

## The slide data contract
`buildStory` returns:
```
{
  sprint: { id, name, start, end, days, length: { value, unit }, range, points: { reliable, coverage, missing }, people: [...] },
  slides: [ { id: 'overview' | 'delivery' | 'scope' | 'time' | 'bottlenecks'
                | 'team' | 'unfinished' | 'velocity' | 'quality' | 'summary',
              ...slideData } ]          // null slides already removed
}
```
Each slide file in `engine/slides/` exports one function `(input, ctx) => slideData | null`. `ctx` comes from `engine/context.js`; `ctx.results` holds the slides already built (unfinished reads bottlenecks; summary reads all). Full shapes are in `engine/types.js`. The frontend never calculates; it only displays.

## Rules
- Backend never imports from `static/`; frontend never imports from `src/`.
- New Jira call → goes in `src/jira/`. New number on a slide → goes in that slide's engine file + a test.
- One React component per file. Slide components receive their slide data as props only.
