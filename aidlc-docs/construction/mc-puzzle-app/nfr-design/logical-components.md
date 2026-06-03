# Logical Components — mc-puzzle-app

All components are in-process JavaScript modules. There are no infrastructure
components (no servers, databases, queues, caches, or external services).

## Component Map

```
+-------------------------------------------------------------+
|                        Browser (client)                     |
|                                                             |
|   index.html  --loads-->  ui.js  (Imperative Shell)         |
|                              |                              |
|                  imports     |     imports                  |
|              +---------------+----------------+             |
|              v                                v             |
|         solver.js                          rules.js         |
|        (Functional Core)  --imports-->  (Functional Core)   |
|                                                             |
+-------------------------------------------------------------+

        tests/ (Node, headless)  -- import --> rules.js, solver.js
            rules.test.js
            solver.test.js
            generators.js  (fast-check arbitraries, PBT-07)
```

## Components

### rules.js  (Functional Core)
- **Responsibility**: puzzle domain rules — `bankCounts`, `isSafe`, `isGoal`,
  `isValidMove`, `applyMove`, `classifyMove`, `serialize`, `deserialize`, plus
  constants and the START/GOAL states.
- **Dependencies**: none.
- **NFRs served**: NFR-M1, NFR-R2, NFR-R3.

### solver.js  (Functional Core)
- **Responsibility**: `legalMoves`, `solve` (BFS, optimal), `hint`. Imports `rules.js`.
- **Dependencies**: `rules.js`.
- **NFRs served**: NFR-P1, NFR-R1, BR-9/BR-10.

### ui.js  (Imperative Shell)
- **Responsibility**: holds `gameState` + UI state, wires DOM events to core
  functions, renders text into the page, manages history/reset, and surfaces
  hints/solutions. The ONLY DOM-touching module.
- **Dependencies**: `rules.js`, `solver.js`, the DOM.
- **NFRs served**: NFR-P2, NFR-U1, NFR-U2.

### tests/ (headless test harness)
- **rules.test.js / solver.test.js**: example-based (`node:assert`) + property-based (fast-check) tests; clearly separated/labelled per PBT-10.
- **generators.js**: reusable fast-check arbitraries for `PuzzleState` and `Move` that respect business constraints (PBT-07).
- **NFRs served**: NFR-M3, NFR-T1..T3.

## Integration Notes
- Modules are plain ES modules; the browser loads `ui.js` via `<script type="module">`,
  while Node imports the same `rules.js`/`solver.js` directly — no bundler, no transpile.
- No shared mutable global state; the only mutable state lives inside the `ui.js` shell.

## Infrastructure Components
**None.** Per NFR-S1/NFR-A1 and the client-side-only decision, there are no queues,
caches, circuit breakers, databases, or deployment infrastructure to design.
