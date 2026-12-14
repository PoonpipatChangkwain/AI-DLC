# Unit Design (consolidated, per-unit)

Replaces the former Functional Design + NFR Requirements + NFR Design +
Infrastructure Design stages. Writes **at most one file**:
`aidlc-docs/construction/{unit-name}/design.md`.

## Gate policy
This stage is **NOT a human gate** (see the "Gates" section of core-workflow.md). Do not present an
approval menu and do not block. Ask a blocking question only if you genuinely cannot
design without it. Otherwise produce the file and auto-proceed to Code Generation.

## When to run / skip
- **Run** only when the unit has complex business logic, new data models, real NFRs
  (performance/security/scalability), or new infrastructure.
- **Skip** for simple units — go straight to Code Generation. A skipped Unit Design
  is normal and should be noted in the execution plan, not apologized for.

## Adaptive depth
Include only the sections that apply to this unit. Omit the rest — do not pad a small
unit with empty NFR/infra boilerplate.

## design.md structure (include only applicable sections)

```markdown
# Unit Design — {unit-name}

## 1. Functional design        (if complex business logic / data models)
- Domain entities & relationships (brief)
- Key business rules & validation
- Core flow: input → validate → business logic → persist → response
- Edge cases & error handling strategy
- Public interface / function signatures the unit exposes

## 2. NFR                       (only if real non-functional constraints exist)
- Performance: response/throughput targets (only the ones that matter)
- Reliability / availability target
- Security: auth, input validation, secrets handling, rate limiting
- Scalability notes
- Design response to the above: caching / async / pooling / retry+backoff /
  circuit breaker / observability — list only what you will actually implement

## 3. Infrastructure            (only if new infra / deployment concerns)
- Compute, datastore, networking choices
- Deployment target & environment separation
- Rough monthly cost order-of-magnitude (only if cloud resources are involved)
```

## Traceability
Reference the requirements (and the 5-Why root requirement) and any user stories the
unit implements, so Code Generation and the LLM-as-Judge can check NFR compliance.

## On completion
Mark Unit Design complete for this unit in `aidlc-state.md`, log in `audit.md`,
present a one-line note, and continue to Code Generation. No approval wait.
