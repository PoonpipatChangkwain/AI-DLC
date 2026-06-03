# NFR Design Patterns — mc-puzzle-app

Patterns chosen to satisfy the NFRs at minimal complexity.

## Applied Patterns

### 1. Functional Core, Imperative Shell  (→ NFR-M1, NFR-M3, NFR-R3)
- **Core** (`rules.js`, `solver.js`): pure functions, no DOM, no I/O, no globals. Deterministic.
- **Shell** (`ui.js`): the only place that touches the DOM and holds mutable UI state.
- **Benefit**: the core is fully unit/property testable headlessly under `node --test`; the shell stays thin.

### 2. Immutable State Transitions  (→ NFR-R2, BR-8)
- `applyMove` never mutates its input; it returns a brand-new `PuzzleState`.
- The UI keeps a history array of past states for the step log / reset.
- **Benefit**: illegal moves cannot corrupt state; reasoning and testing are simpler.

### 3. Result-Object Error Handling (no exceptions for expected cases)  (→ NFR-R3)
- Expected "bad" outcomes (illegal move, loss) are returned as a `MoveOutcome` with a `status` and `reason`, not thrown.
- Exceptions are reserved for true programmer errors (e.g., calling `applyMove` with an invalid move that bypassed validation).
- **Benefit**: predictable control flow; the UI renders reasons without try/catch noise.

### 4. BFS with Memoization (visited set)  (→ NFR-P1, NFR-R1, BR-9)
- The solver explores the state graph breadth-first, keyed by the canonical
  `serialize(state)` string, guaranteeing the first goal hit is shortest (fewest crossings).
- The visited set prevents revisiting (the graph has cycles).
- **Benefit**: provably optimal solution, instant on a ≤32-state space.

### 5. Oracle / Reference-Implementation Testability  (→ NFR-R1, PBT-05)
- A second, independent shortest-path routine (`solveDFS`, test-only) acts as an oracle.
- Property P4 asserts `solve` and the oracle agree on length and solvability for random reachable states.
- **Benefit**: catches subtle solver bugs that fixed examples would miss.

### 6. Boundary Validation  (→ NFR-R2)
- All external inputs (UI passenger selections) are validated by `isValidMove` before `applyMove`.
- UI steppers additionally clamp values as a convenience, but the core validation is authoritative.

### 7. Deterministic, Reproducible Tests  (→ NFR-T3, PBT-08)
- fast-check is configured so that on failure it prints the seed and the shrunk minimal counterexample.
- CI logs the seed on every run so any failure can be replayed exactly.

## Not Applicable (with rationale)
| Pattern category | Status | Rationale |
|---|---|---|
| Resilience (retries, circuit breakers, failover) | **N/A** | No network, no external dependencies, no failure modes to recover from. |
| Scalability (sharding, autoscaling, load balancing) | **N/A** | Single user, single tab, bounded constant-size problem. |
| Caching layer | **N/A** | Solver is already instant; the BFS visited-set is internal, not an infra cache. |
| Queues / messaging | **N/A** | No asynchronous or distributed processing. |
| Security patterns (authn/z, encryption, input sanitization for untrusted data) | **N/A** | Security extension disabled (Q8=B); no untrusted input, no secrets, no network surface. |
