# Business Logic Code Summary — mc-puzzle-app

## Files Created (application code, workspace root)
- `src/rules.js` — pure puzzle rules: constants, `START`/`GOAL`, `CANDIDATE_MOVES`, `bankCounts`, `isSafe`, `isGoal`, `isValidMove`, `applyMove`, `classifyMove`, `serialize`, `deserialize`. No DOM, no mutation.
- `src/solver.js` — `legalMoves`, `solve` (BFS, optimal/fewest-crossings), `hint`, and `solveDFS` (test-only iterative-deepening reference oracle).

## Tests Created
- `tests/generators.js` — fast-check arbitraries (PBT-07): `arbValidState`, `arbMove`, `arbReachableState`, `arbReachableStateWithValidMove`, `arbChoiceSequence`.
- `tests/rules.test.js` — 8 example-based + 3 property-based tests.
- `tests/solver.test.js` — 4 example-based + 3 property-based tests.

## Test Result
`npm test` → **18 passed, 0 failed.** Solver confirmed optimal at **11 crossings**;
BFS agrees with the independent `solveDFS` oracle on all generated reachable states.

## PBT Coverage Map
| Property | PBT rule | Where | Status |
|---|---|---|---|
| P1 solution verification | PBT-05 | solver.test.js | ✅ |
| P2 conservation/bounds | PBT-03 | rules.test.js | ✅ |
| P3 safety along path | PBT-03 | folded into P1 verify | ✅ |
| P4 oracle (BFS vs DFS) | PBT-05 | solver.test.js | ✅ |
| P5 fixed optimum = 11 | PBT-05 | solver.test.js (example) | ✅ |
| P6 serialize round-trip | PBT-02 | rules.test.js | ✅ |
| P7 stateful play invariants | PBT-06 | solver.test.js | ✅ |
| Idempotence / Commutativity | PBT-04 | — | N/A (documented) |

## Requirement Traceability
FR-1/3/4/8 → `rules.js`; FR-5/6/9 → `solver.js`; QR-1..QR-3 → tests.
