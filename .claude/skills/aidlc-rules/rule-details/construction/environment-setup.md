# Environment Setup (Construction, ALWAYS — before the per-unit loop, NO gate)

**Purpose**: turn the approved design into an environment that *rejects* wrong code,
so the agent works inside the system's boundaries instead of relying on prompts.

> Prose is the last resort. Every rule that a tool can check must live in a tool:
> a type, an import contract, a lint rule, a test, a database constraint, a model
> check. `AGENTS.md`, this skill and code comments only hold what needs judgment.

**Output** (all under `aidlc-docs/construction/environment/`, plus guardrail files
in the workspace root):
- `checks.json` — the list of checks, the canaries, and the guarded paths
- `environment.lock.json` — written by `aidlc-check --lock`
- `check-results.json` — written by `aidlc-check` (never by hand)
- `environment-summary.md` — one page: tier, checks, canaries, invariant map, gaps

The runner is `node .claude/skills/aidlc-rules/scripts/aidlc-check.js` (below: `aidlc-check`).
Use `~/.claude/skills/...` if the skill is installed at user level.

---

## The trust pyramid (what to build, in order)

| # | Layer | Python | TypeScript | Always? |
|---|---|---|---|---|
| 1 | Codebase shape: layers, ports, illegal states unrepresentable | package layout, `Protocol`, Pydantic `extra="forbid"`, `Decimal`, `Enum` | folders, interfaces, branded types, discriminated unions | yes |
| 2 | Static analysis + architecture contracts | Ruff, mypy `--strict`, import-linter, AST architecture tests, Bandit | tsc `--strict`, ESLint, dependency-cruiser | yes (T1+) |
| 3 | Tests that catch logic bugs | pytest, regression datasets, mutmut | Vitest, Stryker | yes (T1+) |
| 4 | Formal methods | TLA+/TLC, Lean | TLA+/TLC, Lean | only when triggered (T3) |
| 5 | Runtime checks | FastAPI TestClient, Testcontainers, Playwright | Playwright, CDP | T2+ when there is a runtime |
| 6 | Feedback loop | `aidlc-check`, CI workflow, Stop hook | same | yes |
| 7 | Judgment | LLM-as-Judge, human review at gates | same | yes |

Language details: `construction/verification/python.md`, `construction/verification/typescript.md`.
Formal methods: `construction/verification/formal-methods.md`. Load only the one(s) you need.
For another language, use the same layers with that ecosystem's tools (Go: `depguard`
+ `go vet` + `staticcheck`; Java: ArchUnit + Error Prone; Rust: `cargo clippy` +
crate boundaries) and say so in the summary.

## Verification tiers (chosen at Workflow Planning, approved at Gate 3)

| Tier | When | Required checks |
|---|---|---|
| **T0** | throwaway script, static page, spike | format + lint (+ smoke run if there is one) |
| **T1** | normal app or library | T0 + strict types + architecture contracts + canaries + unit/integration tests |
| **T2** | user data, external input, public API, money, security | T1 + regression dataset for core rules + contract/schema tests + security lint + runtime smoke (real HTTP / browser) + regression dataset |
| **T3** | concurrency, distributed state, multi-step state machines, financial invariants | T2 + TLA+ model of each risky state machine **with a negative control** + each invariant mapped to an enforcing mechanism (DB constraint, lock, idempotency key) and an integration test |

Mutation testing and Lean are opt-in at any tier when the user asks or a core
algorithm justifies the cost. Never pick a lower tier to save effort; pick the tier the
risk demands and say which risk drove it.

---

## Step 1: Derive the rules from the approved design

Read the user-confirmed `dependency-map.md` (the source of truth for boundaries),
`requirements.md` (constraints, NFRs, 5-Why root), the execution plan (tier) and any
`design.md`. If Application Design was skipped and the tier is T1+, draft the map now
from `templates/dependency-map.md` and get it confirmed through
`dependency-map-questions.md` before continuing (same questions as Application Design
step 10b). Write a **rules table** in `environment-summary.md`:

| Rule (from design) | Source | Enforced by | Check id | Canary |
|---|---|---|---|---|
| Domain does not depend on infrastructure | dependency-map.md §2 | import-linter `layers` | architecture | domain imports infra |
| Modules are used only through their public interface | dependency-map.md §3 | AST architecture test | architecture-tests | import of a module's internals |
| Money is Decimal, never float | requirements NFR-3 | AST test | architecture-tests | float used for money |
| A payment matches at most one order | requirements FR-7 | TLA+ + UNIQUE(payment_id) + integration test | tla-matching, tests | race model (expect_fail) |

Every row of the dependency map becomes a rule. Brownfield edges the user chose to
**freeze** are written as named exceptions in the contract (import-linter
`ignore_imports`, dependency-cruiser `pathNot`), one per edge, each with a note — the
contract still fails on any *new* violation, and every removed exception is progress. If a rule cannot be enforced by a tool,
write "prose only" in *Enforced by* and keep it — that row is a known gap, listed in
the summary, and the judge checks it by reading.

## Step 2: Shape the codebase so wrong code is hard to write

Create the skeleton the rules need **before** any unit code: layer packages/folders,
port interfaces (`Protocol` / TS `interface`) owned by the inner layer, value types
(`Decimal` money, `Enum` statuses, Pydantic/zod models with unknown fields rejected),
and a composition root that wires adapters. Delete or quarantine legacy patterns in
brownfield code that agents would copy (or list them as allowed exceptions in the
contract with an expiry note).

## Step 3: Install the tools and write the guardrail files

Use the templates in `templates/verification/<language>/`. Adapt names to the project;
keep one contract per design boundary. Lint messages must tell the agent *what to do
instead* — that message is the instruction, so it lives in the tool, not in prose.

## Step 4: Write `checks.json`

```json
{
  "version": 1, "tier": "T2", "language": "python",
  "checks": [
    { "id": "lint", "layer": "static", "gate": true, "run": ["{python}", "-m", "ruff", "check", "src", "tests"] },
    { "id": "tla-x-bug-detected", "layer": "formal", "expect_fail": true, "run": ["java", "..."] }
  ],
  "canaries": [ { "name": "...", "check": "architecture", "file": "src/...", "content": "..." } ],
  "guarded_paths": [".importlinter", "pyproject.toml", "tests/architecture/", "specs/"],
  "fingerprint_exclude": ["tools"]
}
```

- `run` is an argument array (no shell). Placeholders: `{python}` (project venv, else
  python3/python), `{project}`, `{tmp}`. Optional: `cwd`, `env`, `timeout_s` (default 600).
- `gate: true` marks fast deterministic checks (format, lint, types, architecture).
  They run after every unit and are re-run live by the Stop hook — keep them under ~60 s total.
- `expect_fail: true` is a **negative control**: the check passes only if the command
  fails (e.g. the TLA+ model with the fix switched off must find the bug).
- `canaries` plant a deliberate violation and require the named check to fail.
  **Every architecture contract and every custom rule needs at least one canary.**
  A rule that cannot catch its canary is decoration, not enforcement.
- `guarded_paths` are the guardrail files. `checks.json` is always guarded.

## Step 5: Prove the guardrails bite, then lock

```bash
node .claude/skills/aidlc-rules/scripts/aidlc-check.js --canary   # every canary CAUGHT
node .claude/skills/aidlc-rules/scripts/aidlc-check.js            # skeleton is green
node .claude/skills/aidlc-rules/scripts/aidlc-check.js --lock     # record guardrail hashes
```

If a canary is MISSED, the rule is broken — fix the rule (a config that "looks" like
enforcement but does nothing is the most dangerous outcome). Do not delete the canary.

## Step 6: CI

Add the CI workflow from the template (`--verify-lock`, `--canary`, full run). CI is the
enforcement the agent cannot edit around locally; recommend the user protect guardrail
paths with CODEOWNERS and make the CI job a required status check.

## Step 7: Summary, state, auto-proceed

Write `environment-summary.md` (tier, rules table, checks, canaries all CAUGHT,
known gaps). Mark **Environment Setup** COMPLETE in `aidlc-state.md`, log in `audit.md`,
one-line note, continue to the per-unit loop. **No approval wait** — the tier was
approved at Gate 3 and the dependency map was confirmed by the user.

---

## Guardrail change policy (applies for the rest of the workflow)

- **Tightening** (new contract, new lint rule, new canary, new test): allowed any time.
  Re-run `--canary` and `--lock`, log the change and why in `audit.md`.
- **Weakening** (removing/relaxing a contract, rule, test, ignore-list entry, spec
  invariant, or a check from `checks.json`): **only with explicit user approval**,
  asked via a question file, logged verbatim in `audit.md`, then `--lock`.
- Never add `# noqa`, `# type: ignore`, `eslint-disable`, `@ts-expect-error`, or
  `--no-verify` to get green. If a suppression is genuinely right, it is a weakening.
- The Stop hook (`.claude/hooks/check-verification.js`) blocks Gate 4 when guardrails
  differ from the lock, results are stale or hand-written, or the gate checks fail now.

## Skip rule

Environment Setup is SKIPPED only if the user explicitly chose that at Gate 3
(record `SKIPPED` in `aidlc-state.md` and the reason in `audit.md`). Even T0 writes a
`checks.json` so Build & Test has evidence.
