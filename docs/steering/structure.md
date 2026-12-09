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
│  ├─ index.js                resolver definitions only (thin)
│  ├─ jira/                   one file per Jira concern: boards.js, sprints.js,
│  │                          issues.js, fields.js, actions.js (create/assign/comment),
│  │                          request.js (getJson as user), limit.js (concurrency),
│  │                          boardRules.js (pure: picking the sprint board)
│  ├─ engine/                 PURE logic: raw sprint data in → story out
│  │  ├─ index.js             buildStory(input) → { sprint, slides[] }
│  │  ├─ types.js             JSDoc: engine input shape + every slide's output
│  │  ├─ context.js           shared per-sprint context (window, unit, column times, …)
│  │  ├─ normalize.js         raw Jira shapes → engine input shape (spec 03)
│  │  ├─ slides/              one file per slide: overview.js, delivery.js, ...
│  │  └─ util/                history.js (statusAt, inSprintAt, timeline), columns.js,
│  │                          size.js (unit rule), people.js, goals.js,
│  │                          time.js, stats.js, labels.js
│  ├─ storage/                cache.js (KVS read/write for stories + goal answers)
│  └─ sample/                 sampleSprint.js (engine input for the sample story)
├─ test/
│  ├─ engine/                 Vitest tests mirroring src/engine (+ sample.test.js, edgeCases.test.js)
│  ├─ jira/                   tests for pure helpers in src/jira
│  └─ fixtures/               builders.js (input builders), edgeCases.js (edge-case sprints)
└─ static/app/                FRONTEND (Custom UI, React + Vite)
   └─ src/
      ├─ main.jsx · App.jsx    entry + screen routing (Home → Wrapping → Player)
      ├─ api.js               all invoke() calls in one place
      ├─ screens/             Home.jsx, Wrapping.jsx, Player.jsx
      ├─ slides/              S01Overview.jsx … S10Summary.jsx
      ├─ ribbon/              engine.js (morph loop), shapes.js (per-slide shapes from data)
      ├─ components/          SlideFrame, SidePanel, Modal, ActionItemModal,
      │                       ReassignModal, PersonCard, Avatar, Button,
      │                       SprintRow, ProgressBar, Badge (Home)
      ├─ styles/              tokens.css (slide colours, type, spacing), base.css,
      │                       home.css (Jira design tokens)
      └─ assets/fonts/        Unbounded, Figtree (bundled files)
```

## Data flow
`App` → `api.js` → `invoke('wrapSprint', { sprintId })` → resolver → `src/jira/*` fetches raw data → `engine/normalize` → `engine/buildStory` → cached in `storage/` → JSON back to the frontend → `Player` renders the slides in order, and `ribbon/shapes` turns each slide's numbers into strand shapes.

## The slide data contract
`buildStory` returns:
```
{
  sprint: { id, name, start, end, days, length: { value, unit }, range, unit: 'points' | 'items', people: [...] },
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
