# Frontend Components — mc-puzzle-app

Vanilla JS, no framework, no build (NFR-1, NFR-2). The UI is a thin presentation
layer over the pure `rules` and `solver` modules. Display is **text-based** (Q3=A):
counts and steps are rendered as text/lists, not graphical scenes.

## Component Hierarchy (logical, DOM-based)

```
App (controller)
├── StatusBanner        (win / loss / illegal-move / playing messages)
├── BankPanel x2        (LEFT bank, RIGHT bank — text counts of M and C)
├── BoatIndicator       (which bank the boat is on; passengers currently selected)
├── MoveControls
│   ├── passenger steppers (missionaries 0..2, cannibals 0..2)
│   ├── "Cross river" button
│   ├── "Hint" button
│   ├── "Solve" button
│   └── "Reset" button
└── StepLog             (ordered text list of moves taken; and the solver's
                          solution steps when "Solve" is pressed)
```

## State Management
- Single source of truth: a `gameState` (`PuzzleState`) held by the `App` controller,
  plus transient UI state: `selected = { m, c }` (passengers chosen for the next move)
  and `mode` (`"playing" | "won" | "lost"`).
- The controller is the only mutator. On every change it calls `render(gameState)`
  which rewrites the text in each panel. No framework/virtual DOM — direct
  `textContent` updates.
- History: an array of `{ move, state }` for the StepLog and (optionally) undo/reset.

## Component Responsibilities

| Component | Props / Inputs | Behavior |
|---|---|---|
| **App** | — | Initializes state to START; wires buttons to handlers; owns render loop. |
| **StatusBanner** | `mode`, last `reason` | Shows "Your move", "You win! 🎉", "You lost: missionaries were outnumbered", or "Illegal move: <reason>". |
| **BankPanel** | `m`, `c`, `side` | Renders e.g. "Left bank: 3 missionaries, 3 cannibals". |
| **BoatIndicator** | `boat`, `selected` | "Boat is on the LEFT bank. Selected: 1 M, 1 C." |
| **MoveControls** | `selected`, `enabled` | Steppers adjust `selected` within 0..2 and total ≤ 2; buttons emit actions. Disabled when `mode !== "playing"`. |
| **StepLog** | `history` or `solution` | Numbered text list, e.g. "1. Move 1 M + 1 C to the right bank". |

## User Interaction Flows

### Flow A — Manual move
1. User sets passengers via steppers → updates `selected`.
2. User clicks "Cross river" → controller calls `classifyMove(gameState, selected)`.
3. On `illegal`: StatusBanner shows reason; state unchanged.
4. On `ok`: state advances; move appended to StepLog; `selected` reset to {0,0}.
5. On `win`: state advances; mode = "won"; controls disabled; win banner.
6. On `loss`: state advances to the unsafe state (shown); mode = "lost"; loss banner.

### Flow B — Hint
1. User clicks "Hint" → controller calls `hint(gameState)`.
2. If a move is returned: StatusBanner suggests it (e.g., "Hint: move 2 cannibals across"). It is NOT auto-applied — the user still makes the move.
3. If `null`: banner reports "No winning move from here — try Reset."

### Flow C — Solve
1. User clicks "Solve" → controller calls `solve(START)` (or `solve(gameState)` to solve from the current position; default: from current state).
2. StepLog renders the full numbered optimal solution; crossings count shown (e.g., "Optimal: 11 crossings").
3. Solve is read-only (does not alter manual play state) — or offers a "play this solution" step-through (optional, low priority).

### Flow D — Reset
1. User clicks "Reset" → state returns to START, history cleared, mode = "playing".

## Form / Input Validation Rules
- Passenger steppers clamp each value to 0..2 and prevent `m + c > 2` (mirrors BR-1 in the UI for immediate feedback).
- "Cross river" is the authoritative validator via `classifyMove`; the UI clamp is a convenience, not the source of truth.

## Accessibility / Responsiveness
- Per NFR priority (Q7=A) accessibility/mobile are not primary, but: use semantic
  buttons, readable text, and a simple responsive single-column layout. No
  blocking requirements here.
