# NFR Design Plan — mc-puzzle-app

## Scope
Translate the NFRs and tech-stack decisions into concrete design patterns and a
logical component breakdown.

## Clarifying Questions
The NFR profile is minimal and unambiguous (single-user, client-side, bounded
state space, PBT-full, security-off). Heavyweight patterns (resilience, scaling,
circuit breakers, caches, queues) are **not applicable** and are marked N/A with
rationale rather than asked about. **No open questions.**

## Plan Checklist
- [x] Document applicable design patterns (pure-core/imperative-shell, immutable state, BFS+memoization, testability/oracle, boundary validation, PBT reproducibility) — `nfr-design/nfr-design-patterns.md`
- [x] Document logical components and their integration — `nfr-design/logical-components.md`
- [x] Mark non-applicable infra/resilience/scaling patterns as N/A with rationale
