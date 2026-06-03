# Requirements — Missionaries & Cannibals Puzzle Solver

## 1. Intent Analysis Summary

| Aspect | Determination |
|---|---|
| **User request** | Build a web application for the River Crossing puzzle — specifically **Missionaries & Cannibals** |
| **Request type** | New Project (greenfield) |
| **Scope estimate** | Single component (self-contained client-side web app) |
| **Complexity estimate** | Moderate — puzzle state modeling + search algorithm + interactive UI |
| **Requirements depth** | Standard |

## 2. Product Overview

A browser-based application that lets a user **play** the classic Missionaries &
Cannibals puzzle by hand, and on demand **reveals an optimal solution** computed
by a built-in solver. The app runs entirely in the browser with no backend and
no build step — opening the HTML file (or serving it statically) is enough.

### The Puzzle (Missionaries & Cannibals)
- Three missionaries and three cannibals are on the left bank of a river, with a boat.
- The boat carries **1 or 2** people and **cannot cross empty** (it needs at least one person to row).
- Goal: move all six to the right bank.
- **Constraint**: on **either** bank, if missionaries are present they must **not be outnumbered** by cannibals (otherwise the missionaries are eaten → loss). A bank with zero missionaries is always safe.

## 3. Functional Requirements

| ID | Requirement | Source |
|---|---|---|
| FR-1 | The app SHALL model the Missionaries & Cannibals puzzle with the standard starting state (3 missionaries, 3 cannibals, boat on the left bank). | Q1=B |
| FR-2 | The app SHALL allow the user to **play manually**: select up to 2 people (any mix of missionaries/cannibals) on the boat's current bank and move the boat to the other bank. | Q2=C |
| FR-3 | The app SHALL **validate each move**: reject moves that violate boat capacity (0 or >2 passengers) and detect loss states (missionaries outnumbered on a bank). | Q2=C |
| FR-4 | The app SHALL detect and announce the **win state** (all six on the right bank) and **loss states**. | Q2=C |
| FR-5 | The app SHALL provide an **optimal solution** on demand (a "Solve" / "Hint" action) computing the fewest-crossings solution. | Q2=C, Q4=A |
| FR-6 | The solver SHALL return **one optimal solution** (minimum number of crossings). | Q4=A |
| FR-7 | The app SHALL display puzzle state and the solution as a **text/step list** (e.g., "Move 1 missionary + 1 cannibal to the right bank"), with the current counts on each bank shown as text. | Q3=A |
| FR-8 | The app SHALL provide a **reset** action to return to the starting state. | Implied by FR-2 play loop |
| FR-9 | A **hint** SHALL surface the next optimal move from the current (still-solvable) state; if the current state is off the optimal path, the app SHALL still produce a valid next move toward a solution. | Q2=C |

## 4. Non-Functional Requirements

| ID | Requirement | Source |
|---|---|---|
| NFR-1 | The app SHALL run **client-side only** in a modern browser — no backend server, no network calls. | Q6 (local, single-player) |
| NFR-2 | The app SHALL be implemented in **plain HTML + CSS + JavaScript** with **no build step**. | Q5=A |
| NFR-3 | The app SHALL prioritize **simplicity and a fast path to a working demo**. | Q7=A |
| NFR-4 | The solver SHALL compute an optimal solution effectively instantly (state space is tiny; sub-100ms). | Derived |
| NFR-5 | The app SHALL be runnable locally by a single user (open the file or serve statically). | Q6 |

## 5. Quality / Testing Requirements

| ID | Requirement | Source |
|---|---|---|
| QR-1 | **Property-Based Testing is ENABLED (full enforcement, all PBT rules blocking).** The solver and puzzle-rules logic MUST be covered by property-based tests in addition to example-based tests. | Q9=A |
| QR-2 | A JavaScript PBT framework (recommended: **fast-check**) SHALL be selected, documented, and used for property tests. (PBT-09) | Q9=A |
| QR-3 | Identified properties to test include: **(a) Verification/oracle** — every move in a produced solution is legal and the final state is the goal (PBT-05, "easy to verify"); **(b) Invariant** — total people count is conserved across moves and bank constraints are never violated in a valid path (PBT-03); **(c) Oracle** — the solver's solution length equals the known optimum (11 crossings for the standard 3/3 problem) (PBT-05). | PBT-01 |
| QR-4 | **Security extension is DISABLED** for this prototype — security rules are not enforced. | Q8=B |

## 6. Constraints & Assumptions

- **Constraint**: No backend, no build tooling, no external runtime dependencies beyond a dev-time test framework.
- **Assumption**: Standard 3-missionaries / 3-cannibals / boat-capacity-2 variant (not user-configurable in this scope — Q1=B selected the fixed variant, not the configurable engine option D).
- **Assumption**: "Local first" (Q6) means client-side only; deployment to a host is out of scope for now.

## 7. Success Criteria

1. A user can open the app and play Missionaries & Cannibals, with illegal/losing moves clearly flagged.
2. Reaching the goal state shows a win message.
3. The "Solve" action displays a correct, optimal (11-crossing) step-by-step solution as text.
4. Property-based and example-based tests pass, including the oracle test asserting the optimal solution length.

## 8. Out of Scope (this iteration)

- Other puzzle variants (Wolf/Goat/Cabbage) or a configurable custom-puzzle engine.
- Animated or graphical scene rendering (text-only per Q3=A).
- Backend, accounts, persistence, or multiplayer.
- Production hosting/deployment and security hardening.

## 9. Key Requirements Summary

- **What**: A client-side, no-build, vanilla JS web app for the **Missionaries & Cannibals** puzzle.
- **Experience**: Manual play with move validation + win/loss detection, plus on-demand optimal solver and hints, shown as a **text step list**.
- **Solver**: Returns **one optimal** (fewest-crossings) solution; standard optimum is 11 crossings.
- **Testing**: **Property-based testing enabled (full)** via fast-check, complementing example-based tests; **security extension disabled**.
- **Priority**: Simplicity and a fast, runnable local demo.
