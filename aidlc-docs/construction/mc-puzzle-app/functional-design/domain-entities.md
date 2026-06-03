# Domain Entities — mc-puzzle-app

Technology-agnostic domain model. Counts are constrained to the classic puzzle:
3 missionaries (M) and 3 cannibals (C) total, boat capacity 2.

## Constants
- `TOTAL_MISSIONARIES = 3`
- `TOTAL_CANNIBALS = 3`
- `BOAT_CAPACITY = 2`

## Entity: PuzzleState
Represents a complete snapshot of the puzzle.

| Field | Type | Description |
|---|---|---|
| `leftM` | integer 0..3 | Missionaries currently on the LEFT bank |
| `leftC` | integer 0..3 | Cannibals currently on the LEFT bank |
| `boat` | enum `"left"` \| `"right"` | Which bank the boat is on |

**Derived (not stored):**
- `rightM = TOTAL_MISSIONARIES - leftM`
- `rightC = TOTAL_CANNIBALS - leftC`

> Rationale: the right-bank counts are fully determined by the left-bank counts,
> so only left counts + boat position are stored. This keeps state minimal and
> makes equality/serialization trivial.

**Canonical key (for solver visited-set & serialization):**
`key = "${leftM}${leftC}${boat[0]}"` → e.g. `"33l"` for the start state.
This is a lossless encoding (see round-trip property PBT-02).

**Start state**: `{ leftM: 3, leftC: 3, boat: "left" }`
**Goal state**: `{ leftM: 0, leftC: 0, boat: "right" }`

## Entity: Move
Represents moving passengers in the boat from the boat's current bank to the other bank.

| Field | Type | Description |
|---|---|---|
| `m` | integer 0..2 | Missionaries to put in the boat |
| `c` | integer 0..2 | Cannibals to put in the boat |

- A move's direction is implicit: from the bank where the boat currently is, to the opposite bank.
- The full set of *candidate* moves is: `{m,c}` where `m,c ≥ 0` and `1 ≤ m+c ≤ 2`
  → `[{1,0},{2,0},{0,1},{0,2},{1,1}]` (5 candidates).

## Entity: MoveOutcome
Result of attempting a move (used by manual play and the engine).

| Field | Type | Description |
|---|---|---|
| `ok` | boolean | Whether the move was applied |
| `state` | PuzzleState \| null | Resulting state if applied |
| `status` | enum | `"ok"` \| `"win"` \| `"loss"` \| `"illegal"` |
| `reason` | string \| null | Human-readable explanation when not `ok`/`win` |

## Entity: Solution
Output of the solver.

| Field | Type | Description |
|---|---|---|
| `moves` | Move[] | Ordered list of moves from a start state to the goal |
| `states` | PuzzleState[] | States after each move (states.length === moves.length) |
| `crossings` | integer | `moves.length` — number of river crossings |
| `solvable` | boolean | `false` (with empty moves) if no solution exists from the given state |

For the standard start state, the optimal solution has **`crossings === 11`**.
