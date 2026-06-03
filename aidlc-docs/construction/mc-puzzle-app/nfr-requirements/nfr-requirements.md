# NFR Requirements — mc-puzzle-app

Assessed at minimal depth: this is a tiny, single-user, client-side app with a
deterministic, bounded state space. Most traditional NFR concerns (scale,
availability, multi-tenancy) are not applicable.

## Performance
| ID | Requirement | Notes |
|---|---|---|
| NFR-P1 | Solver completes in < 100 ms (effectively instant). | State space ≤ 32 states; BFS is trivial. |
| NFR-P2 | UI updates feel immediate (< 16 ms render per interaction). | Direct DOM text updates; no heavy rendering. |

## Scalability / Availability
| ID | Requirement | Notes |
|---|---|---|
| NFR-S1 | No scalability requirements. | Single user, single browser tab. |
| NFR-A1 | No availability/uptime requirements. | Runs locally; no server to be available. |

## Reliability
| ID | Requirement | Notes |
|---|---|---|
| NFR-R1 | Solver MUST always return the correct optimal solution for any reachable state. | Verified by PBT (P1, P4, P5). |
| NFR-R2 | Illegal moves MUST never mutate game state. | Verified by classifyMove logic + tests. |
| NFR-R3 | No uncaught exceptions during normal play. | Pure functions; defensive validation at boundaries. |

## Maintainability
| ID | Requirement | Notes |
|---|---|---|
| NFR-M1 | Logic (rules, solver) MUST be separated from UI and free of DOM dependencies. | Enables headless testing; pure ES modules. |
| NFR-M2 | Code organized into small ES modules with clear responsibilities. | `rules`, `solver`, `ui`. |
| NFR-M3 | Tests (example-based + property-based) MUST run headlessly without a browser. | Node-based test runner. |

## Usability
| ID | Requirement | Notes |
|---|---|---|
| NFR-U1 | Clear textual feedback for every outcome (ok/win/loss/illegal). | Per frontend-components flows. |
| NFR-U2 | Simple, readable single-column layout; works on desktop and mobile width. | Non-blocking (Q7=A simplicity priority). |

## Security
| ID | Requirement | Notes |
|---|---|---|
| NFR-SEC1 | Security extension is **DISABLED** for this prototype (Q8=B). | No auth, no network, no untrusted input beyond local UI controls. No security rules enforced. |

## Testing (links to enabled PBT extension)
| ID | Requirement | Notes |
|---|---|---|
| NFR-T1 | Property-based testing is **ENABLED (full)**; all applicable PBT rules are blocking. | Properties P1–P7 from functional design. |
| NFR-T2 | A PBT framework MUST be selected and documented (PBT-09). | See tech-stack-decisions.md → **fast-check**. |
| NFR-T3 | PBT runs in CI with seed logging for reproducibility (PBT-08). | Detailed in Build & Test stage. |
