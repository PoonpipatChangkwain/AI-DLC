# Code Generation Plan — mc-puzzle-app

> **This plan is the single source of truth for Code Generation.** Steps are executed
> in order; each checkbox is marked [x] immediately after the step completes.

## Unit Context
- **Unit**: `mc-puzzle-app` (the entire app — single unit, greenfield)
- **Dependencies**: none (no other units/services)
- **Interfaces/contracts**: none external (client-side only)
- **Data entities**: in-memory `PuzzleState` only — no database, no persistence
- **Tech**: vanilla JS ES modules, no build; tests via `node --test` + fast-check

## Code Location (from aidlc-state.md)
- **Workspace root (application code)**: `c:\Users\User\Desktop\AI-DLC skills`
- **Documentation (markdown summaries)**: `aidlc-docs/construction/mc-puzzle-app/code/`
- Greenfield single-unit layout: `src/`, `tests/`, `styles/` at workspace root.

## Requirement / Story Traceability
| Req | Covered by |
|---|---|
| FR-1 (model M&C, start state) | `src/rules.js` (constants, START/GOAL) |
| FR-2 (manual play, ≤2 passengers) | `src/rules.js` (isValidMove/applyMove), `src/ui.js` |
| FR-3 (validate moves) | `src/rules.js` (isValidMove, classifyMove) |
| FR-4 (win/loss detection) | `src/rules.js` (isGoal, isSafe, classifyMove) |
| FR-5/FR-6 (optimal solver, one solution) | `src/solver.js` (BFS solve) |
| FR-7 (text step list display) | `src/ui.js`, `index.html` |
| FR-8 (reset) | `src/ui.js` |
| FR-9 (hint = next optimal move) | `src/solver.js` (hint) |
| QR-1..QR-3 (PBT properties P1–P7) | `tests/*.test.js`, `tests/generators.js` |

## Generation Steps

- [x] **Step 1 — Project Structure Setup** (greenfield)
  - Create `index.html` (loads `src/ui.js` as a module; defines the DOM with `data-testid` attributes).
  - Create directories `src/`, `styles/`, `tests/`.
  - Create `package.json` (name, type=module, `test` script = `node --test`, devDependency `fast-check`).
  - Create `.gitignore` (node_modules).

- [x] **Step 2 — Business Logic Generation (core)**
  - Create `src/rules.js`: constants, START/GOAL, `bankCounts`, `isSafe`, `isGoal`, `isValidMove`, `applyMove`, `classifyMove`, `serialize`, `deserialize`, `CANDIDATE_MOVES`. (FR-1..FR-4, FR-8)
  - Create `src/solver.js`: `legalMoves`, `solve` (BFS, optimal), `hint`, and `solveDFS` reference oracle (exported for tests). (FR-5/6/9)

- [x] **Step 3 — Business Logic Unit Testing (example-based + PBT)**
  - Create `tests/generators.js`: fast-check arbitraries for `PuzzleState` (valid/reachable) and `Move` (PBT-07).
  - Create `tests/rules.test.js`: example-based asserts (start/goal, known illegal/loss cases) + PBT P2 (conservation), P3 (safety), P6 (serialize round-trip).
  - Create `tests/solver.test.js`: example-based (optimum = 11 crossings, full known solution) + PBT P1 (solution verification), P4 (oracle vs `solveDFS`), P5 (fixed optimum), P7 (stateful play invariants).
  - Clearly separate/label PBT vs example-based tests (PBT-10).

- [x] **Step 4 — Business Logic Summary** (markdown)
  - Create `aidlc-docs/construction/mc-puzzle-app/code/business-logic-summary.md`.

- [x] **Step 5 — Frontend Components Generation**
  - Create `src/ui.js`: controller (gameState + UI state, event wiring, text rendering, history/reset, hint/solve display).
  - Finalize `index.html` DOM (StatusBanner, BankPanel×2, BoatIndicator, MoveControls, StepLog) with stable `data-testid`s.
  - Create `styles/styles.css`: simple responsive single-column layout.
  - (FR-2, FR-3, FR-4, FR-7, FR-8, FR-9 UI surface)

- [x] **Step 6 — Frontend Components Summary** (markdown)
  - Create `aidlc-docs/construction/mc-puzzle-app/code/frontend-summary.md`.

- [x] **Step 7 — Documentation Generation**
  - Create `README.md` at workspace root: what it is, how to run the app (open `index.html` / serve statically), how to run tests (`npm install` then `npm test`), and the puzzle rules.

## Not Applicable Steps (with rationale)
| Step | Status | Rationale |
|---|---|---|
| API Layer (gen/test/summary) | N/A | No backend or API — client-side only. |
| Repository Layer (gen/test/summary) | N/A | No persistence/data store. |
| Database Migration Scripts | N/A | No database; state is in-memory. |
| Deployment Artifacts | N/A | No deployment infra; README documents local run. |

## PBT Plan Compliance (PBT-01…10 at planning)
- Test steps explicitly include PBT for every identified property (P1–P7) alongside example-based tests (PBT-01, PBT-10).
- Round-trip (PBT-02 → P6), invariants (PBT-03 → P2/P3), oracle (PBT-05 → P4/P5), stateful (PBT-06 → P7) all have dedicated steps.
- Generators are domain-aware and reusable (PBT-07 → `tests/generators.js`).
- Shrinking/seed reproducibility (PBT-08) relied upon via fast-check defaults; seed logging covered in Build & Test.
- Framework fast-check (PBT-09) added in `package.json`.
- Idempotence (PBT-04) / Commutativity → N/A (documented in functional design).

## Scope Summary
**7 active steps** (4 N/A categories). Generates: `index.html`, `src/rules.js`,
`src/solver.js`, `src/ui.js`, `styles/styles.css`, `tests/generators.js`,
`tests/rules.test.js`, `tests/solver.test.js`, `package.json`, `.gitignore`,
`README.md`, plus 2 markdown summaries under `aidlc-docs/`.
