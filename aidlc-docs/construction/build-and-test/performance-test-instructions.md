# Performance Test Instructions

## Applicability: Minimal (effectively N/A)
The puzzle's reachable state space is tiny (≤ 32 states), the solver is a single
BFS over that space, and the app is single-user and client-side. There are no
load, throughput, or concurrency requirements (NFR-S1/NFR-A1).

## Lightweight performance checks
| Target | Requirement | How to check |
|---|---|---|
| Solver latency (NFR-P1) | < 100 ms | The `npm test` durations show `solve`/`solveDFS` complete in single-digit milliseconds across many generated inputs. |
| UI responsiveness (NFR-P2) | Immediate | Manual: clicking Cross/Hint/Solve updates the page with no perceptible delay. |

## Optional micro-benchmark
```bash
node -e "import('./src/solver.js').then(({solve}) => { const t=process.hrtime.bigint(); for(let i=0;i<10000;i++) solve(); const ms=Number(process.hrtime.bigint()-t)/1e6; console.log('10k solves in', ms.toFixed(1), 'ms'); })"
```
Expected: thousands of full solves per second — far inside the < 100 ms target.

No load/stress tooling (JMeter, k6) is warranted for this project.
