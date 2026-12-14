# AI-DLC Execution Plan

> Output of the Workflow Planning stage. Copy to
> `aidlc-docs/inception/plans/execution-plan.md`. Present this to the user for
> approval before any construction begins — the user may request stages be
> included or excluded.

## Summary
- **Project**: [name]
- **Type**: [Greenfield / Brownfield]
- **Generated**: [ISO-8601 timestamp]

## Inception Phase
| Stage | Decision | Depth | Reason |
|---|---|---|---|
| Workspace Detection | ✅ EXECUTE (always) | minimal | Always runs |
| Reverse Engineering | [✅ EXECUTE / ⏭ SKIP] | [—] | [Greenfield / brownfield] |
| Requirements Analysis | ✅ EXECUTE (always) | [minimal/standard/comprehensive] | Always runs |
| User Stories | [✅ / ⏭] | [—] | [user-facing? complexity?] |
| Workflow Planning | ✅ EXECUTE (always) | [—] | Always runs |
| Application Design | [✅ / ⏭] | [—] | [new components?] |
| Units Generation | [✅ / ⏭] | [—] | [needs decomposition?] |

## Verification Environment (Environment Setup — runs once before the units)
- **Tier**: [T0 / T1 / T2 / T3] — risks that drove it: [...]
- **Rules to enforce** (from the design): [domain ↛ infrastructure, money = Decimal, ...]
- **TLA+ models**: [state machine / race → invariants] or none
- **Opt-ins**: [mutation testing / Lean / none]
- Every rule gets a canary; guardrails are locked; weakening one later needs your approval.

## Construction Phase (per unit) — no human gates inside the loop
| Unit | Unit Design (biz+NFR+infra) | design.md? | Reason |
|---|---|---|---|
| [unit-name] | [✅ EXECUTE / ⏭ SKIP] | [yes / no] | [complex logic? real NFRs? infra?] |

- Code Generation runs for every unit (always), with an NFR self-check and `aidlc-check --gate`.
- Build and Test runs after all units (always) with the **LLM-as-Judge loop**
  (score ≥ 75, max 5 iterations) → **Gate 4** before Operations.

## Documents to be written (minimal-by-default)
| Document | Will write? | Note |
|---|---|---|
| requirements.md, execution-plan.md | ✅ always | mandatory |
| {unit}/code-summary.md | ✅ always | one per unit |
| build-and-test-summary.md | ✅ always | single file |
| environment/checks.json + environment-summary.md | ✅ always | guardrails + evidence |
| {unit}/design.md | [yes / no] | only if unit is complex |
| docs/ARCHITECTURE.md / API.md / DATABASE.md | [yes / no] | only if warranted |

## Operations Phase
| Item | Decision | Note |
|---|---|---|
| Run/deploy target | [local / cloud / PaaS / none] | [...] |
| Monitoring / logging / rollback | [✅ / ⏭] | scale to project |

## Extensions
| Extension | Enabled | Note |
|---|---|---|
| Security Baseline | [YES / NO] | [why] |
| Property-based Testing | [YES / NO] | [why] |
