# Business Logic Model — mc-puzzle-app

Technology-agnostic algorithm and function design. Functions are pure unless noted.
References: [domain-entities.md](domain-entities.md), [business-rules.md](business-rules.md).

## Module: rules (pure puzzle logic)

### `bankCounts(state) -> { leftM, leftC, rightM, rightC }`
Derives both banks' counts from a `PuzzleState`.

### `isSafe(state) -> boolean`
Implements BR-4 on both banks: `(leftM === 0 || leftM >= leftC) && (rightM === 0 || rightM >= rightC)`.

### `isGoal(state) -> boolean`
Implements BR-6: `state.leftM === 0 && state.leftC === 0 && state.boat === "right"`.

### `isValidMove(state, move) -> boolean`
Implements BR-1..BR-3:
- `move.m >= 0 && move.c >= 0`
- `1 <= move.m + move.c <= 2`
- boarding bank (the one the boat is on) has at least `move.m` M and `move.c` C.

### `applyMove(state, move) -> PuzzleState`
Precondition: `isValidMove(state, move)` is true.
- If `boat === "left"`: subtract passengers from left, boat becomes `"right"`.
- If `boat === "right"`: add passengers to left (they leave the right bank), boat becomes `"left"`.
- Returns a NEW state (no mutation). Conserves people (BR-8).

### `classifyMove(state, move) -> MoveOutcome`
Implements the manual-play decision table (illegal / win / loss / ok).

### `serialize(state) -> string` / `deserialize(key) -> PuzzleState`
Canonical key `"<leftM><leftC><l|r>"`. `deserialize(serialize(s)) === s` (round-trip).

## Module: solver

### `legalMoves(state) -> Move[]`
Returns candidate moves (the 5-element candidate set) filtered to those where
`isValidMove(state, move)` AND `isSafe(applyMove(state, move))`. These are the
edges explored by the search (unsafe successors are pruned).

### `solve(startState) -> Solution`  — **Breadth-First Search**
- Standard BFS over the state graph; nodes are states, edges are legal+safe moves.
- Visited set keyed by `serialize(state)` to avoid revisiting.
- BFS dequeues by insertion order, so the first time `isGoal` is reached the path is
  of **minimum length** → fewest crossings (BR-9).
- Reconstruct the path (moves + intermediate states) from parent links.
- If the queue empties without reaching the goal: `{ moves: [], states: [], crossings: 0, solvable: false }`.
- State space is tiny (≤ 32 states), so this is effectively instant (NFR-4).

### `hint(state) -> Move | null`
`const sol = solve(state); return sol.solvable ? sol.moves[0] : null;` (BR-10).

### `solveDFS(startState) -> Solution`  — *reference oracle (test-only)*
An independent shortest-path implementation (e.g., iterative-deepening DFS or a
second BFS written separately) used ONLY by tests as an oracle to cross-check
`solve`. Not shipped in the app runtime.

## Testable Properties (PBT-01)

Per the enabled Property-Based Testing extension (full mode), the following
properties are identified and MUST be carried into Code Generation as PBT test
requirements. Generators produce valid `PuzzleState` / `Move` values respecting
business constraints (PBT-07).

| # | Category (PBT rule) | Property | Notes |
|---|---|---|---|
| P1 | **Verification / "easy to verify"** (PBT-05) | For any solvable start state, every move in `solve(start)` is legal, every intermediate state is safe, and the final state is the goal. | The classic "hard to compute, easy to check" solver property. |
| P2 | **Invariant** (PBT-03) | `applyMove` conserves people: for any state + legal move, total M = 3 and total C = 3 in the result (BR-8). | Generate legal (state, move) pairs. |
| P3 | **Invariant** (PBT-03) | Along any produced solution path, `isSafe` holds for every state. | Subsumes part of P1; tested explicitly. |
| P4 | **Oracle / reference** (PBT-05) | For random reachable start states, `solve(s).crossings === solveDFS(s).crossings` (both shortest), and solvability agrees. | Cross-check against independent implementation. |
| P5 | **Oracle (fixed)** (PBT-05) | `solve(START).crossings === 11`. | Known optimum; also pinned as an example-based test (PBT-10). |
| P6 | **Round-trip** (PBT-02) | `deserialize(serialize(s)) === s` for all valid states. | State key encoding. |
| P7 | **Stateful** (PBT-06) | Applying any random sequence of *legal & safe* moves keeps conservation (P2) and safety invariants; the game model never reaches an inconsistent state. | Stateful PBT over the play model. |

**Not applicable:** Idempotence (PBT-04) and Commutativity have no meaningful
target here (moves are not idempotent and order matters) — these will be marked
N/A in the PBT compliance summary with this rationale.
