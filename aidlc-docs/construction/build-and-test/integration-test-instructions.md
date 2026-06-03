# Integration & End-to-End Test Instructions

## Purpose
The project is a **single unit** with no backend, so there are no service-to-service
integrations. "Integration" here means the **UI shell ↔ pure core** wiring and the
**end-to-end user workflows** in the browser. These are verified by a manual E2E
checklist (the app is small and has no automated browser harness in this iteration).

## Setup
No services to start. Serve the app statically:
```bash
python -m http.server 8000
# open http://localhost:8000
```

## E2E Test Scenarios (manual checklist)

### Scenario 1: Initial render
- **Steps**: Open the app.
- **Expected**: Status reads "Your move…"; Left bank = 3 missionaries, 3 cannibals;
  Right bank = 0, 0; Boat on the LEFT bank; empty step log.

### Scenario 2: Legal move accepted
- **Steps**: Select Cannibals = 2, Missionaries = 0 → click **Cross river**.
- **Expected**: Left bank = 3M, 1C; boat now on RIGHT; step log shows
  "Move 2 cannibal (x2) to the right bank"; status "Good move."

### Scenario 3: Illegal move rejected (no state change)
- **Steps**: From the start, set both selectors to 0 → **Cross river**.
- **Expected**: Status shows "🚫 Illegal move…"; banks unchanged; no log entry.

### Scenario 4: Losing move detected
- **Steps**: From the start, select Missionaries = 1, Cannibals = 0 → **Cross river**.
- **Expected**: Status "💀 You lost: missionaries were outnumbered…"; controls disabled.

### Scenario 5: Hint
- **Steps**: From the start, click **Hint**.
- **Expected**: Status shows a "💡 Hint:" suggesting a safe first move (carry cannibals);
  no state change, no log entry.

### Scenario 6: Solve
- **Steps**: From the start, click **Solve**.
- **Expected**: Step log lists an **11-step** optimal solution; status
  "🧠 Optimal solution from here: 11 crossings."

### Scenario 7: Win the game
- **Steps**: Follow the solution from Scenario 6 move-by-move using **Cross river**.
- **Expected**: On the final move, status "🎉 You win!"; controls disabled.

### Scenario 8: Reset
- **Steps**: After any state, click **Reset**.
- **Expected**: Returns to the initial render (Scenario 1).

## Automated Integration Coverage (logic level)
The `[property P1/P4/P7]` tests already act as integration tests across the
`rules` + `solver` modules (solve → applyMove → isSafe/isGoal), confirming the
core modules work together for all reachable states. Run via `npm test`.

## Cleanup
Stop the static server (Ctrl+C). No other teardown required.
