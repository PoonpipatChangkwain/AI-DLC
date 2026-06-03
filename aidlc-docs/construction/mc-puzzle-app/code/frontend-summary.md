# Frontend Code Summary — mc-puzzle-app

## Files Created (application code, workspace root)
- `index.html` — entry point; semantic DOM with stable `data-testid` attributes on every interactive element; loads `src/ui.js` as a module.
- `src/ui.js` — imperative shell (only DOM-touching module): holds `state` + `mode`, wires controls, renders text, manages the step log, and surfaces hint/solve output.
- `styles/styles.css` — simple responsive single-column layout (card UI), mobile-friendly.

## Components (per functional design)
- **StatusBanner** (`status-banner`) — playing / win / loss / illegal / hint / solve messages (`aria-live="polite"`).
- **BankPanel ×2** (`left-bank`, `right-bank`) — text counts of missionaries/cannibals.
- **BoatIndicator** (`boat-indicator`) — which bank the boat is on.
- **MoveControls** — `select-missionaries`, `select-cannibals`, `cross-button`, `hint-button`, `solve-button`, `reset-button`.
- **StepLog** (`step-log`) — numbered text list of moves / solution steps.

## Interaction Flows Implemented
- **Manual move** → `classifyMove`; illegal rejected with reason; ok/win/loss handled; controls disabled after win/loss.
- **Hint** → `hint(state)`; suggests next optimal move (not auto-applied).
- **Solve** → `solve(state)`; renders full optimal solution + crossing count.
- **Reset** → back to START.

## Automation-friendly
All interactive elements carry stable `data-testid`s using `{role}`-style names
(`cross-button`, `select-missionaries`, etc.) for reliable UI automation.

## Requirement Traceability
FR-2/3/4/7/8/9 (user-facing surface) → `index.html` + `src/ui.js`; NFR-U1/U2 → `styles/styles.css`.
