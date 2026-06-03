# Business Rules — mc-puzzle-app

All rules are technology-agnostic and apply to `PuzzleState` and `Move` as defined
in [domain-entities.md](domain-entities.md).

## Move Legality Rules
Evaluated by `isValidMove(state, move)` — these determine whether a move may even be attempted.

| ID | Rule | Detail |
|---|---|---|
| BR-1 | **Boat capacity** | `1 ≤ move.m + move.c ≤ 2`. A move of 0 passengers is illegal. |
| BR-2 | **No empty crossing** | The boat cannot cross empty — covered by the lower bound of BR-1 (`m + c ≥ 1`). |
| BR-3 | **Passenger availability** | Passengers must come from the bank the boat is on. The boat's current bank must have at least `move.m` missionaries and `move.c` cannibals available to board. |

## State Validity Rules
Evaluated by `isSafe(state)` — these determine whether a state is a non-losing state.

| ID | Rule | Detail |
|---|---|---|
| BR-4 | **Missionary safety (per bank)** | On EACH bank, if missionaries are present they must not be outnumbered by cannibals: for a bank with `m` missionaries and `c` cannibals, the bank is safe iff `m === 0 OR m ≥ c`. A state is safe iff BOTH banks are safe. |
| BR-5 | **Count bounds** | `0 ≤ leftM ≤ 3` and `0 ≤ leftC ≤ 3` (and therefore right-bank counts are also in 0..3). Any state produced by a legal move automatically satisfies this. |

## Terminal Rules

| ID | Rule | Detail |
|---|---|---|
| BR-6 | **Goal (win)** | A state is the goal iff `leftM === 0 AND leftC === 0 AND boat === "right"` (equivalently, all 3 missionaries and 3 cannibals are on the right bank). |
| BR-7 | **Loss** | In manual play, a move that is legal (passes BR-1..BR-3) but produces a state that is NOT safe (violates BR-4) results in a **loss**. The resulting unsafe state is shown so the user sees why they lost. |

## Conservation Rule (invariant)

| ID | Rule | Detail |
|---|---|---|
| BR-8 | **People conservation** | For every state reachable by applying moves from a valid start state, `leftM + rightM === TOTAL_MISSIONARIES` and `leftC + rightC === TOTAL_CANNIBALS` always hold. No person is created or destroyed. (Tested as a PBT invariant.) |

## Manual-Play Decision Table
Given the current state and an attempted move:

```
1. If NOT isValidMove(state, move):        -> status = "illegal" (reason: capacity/availability); state unchanged
2. Else compute next = applyMove(state, move)
3. If isGoal(next):                         -> status = "win"
4. Else if NOT isSafe(next):                -> status = "loss" (show next)
5. Else:                                    -> status = "ok" (continue play from next)
```

## Hint / Solver Rules

| ID | Rule | Detail |
|---|---|---|
| BR-9 | **Optimal solution** | The solver returns one solution with the **minimum number of crossings** (BFS guarantees shortest path). |
| BR-10 | **Hint from current state** | A hint computes `solve(currentState)` and returns its first move. If the current state is unsafe or a dead end (no solution), the hint reports that no winning continuation exists rather than returning a move. |
