# AI-DLC Workflow Map

This file is the map: which stage runs, in what order, which file holds its steps, and
where the workflow stops for the user. **The steps themselves live in the stage files**
under `rule-details/` — load a stage file when you reach that stage, not before.

All stage paths below are relative to `.claude/skills/aidlc-rules/rule-details/`
(user-level install: `~/.claude/skills/aidlc-rules/rule-details/`).

## Stage map

| # | Phase | Stage | Runs | Stage file | Stops for user | Writes |
|---|---|---|---|---|---|---|
| 1 | Inception | Workspace Detection | always | `inception/workspace-detection.md` | — | `aidlc-state.md`, `audit.md` |
| 2 | Inception | Reverse Engineering | brownfield without prior artifacts | `inception/reverse-engineering.md` | **Gate 1** | `inception/reverse-engineering/` incl. `code-map.html` |
| 3 | Inception | Requirements Analysis (incl. 5-Why root) | always | `inception/requirements-analysis.md` | questions → **Gate 2** | `requirements.md` |
| 4 | Inception | User Stories | criteria in its file | `inception/user-stories.md` | — | `user-stories/` |
| 5 | Inception | Workflow Planning (incl. verification tier) | always | `inception/workflow-planning.md` | **Gate 3** | `execution-plan.md` |
| 6 | Inception | Application Design (incl. dependency map) | per plan | `inception/application-design.md` | dependency-map questions | `application-design/`, `dependency-map.md` |
| 7 | Inception | Units Generation | per plan | `inception/units-generation.md` | — | unit-of-work files |
| 8 | Construction | Environment Setup | always (SKIPPED only if chosen at Gate 3) | `construction/environment-setup.md` | — | `construction/environment/` |
| 9 | Construction | Unit Design, per unit | criteria in its file | `construction/unit-design.md` | — | `{unit}/design.md` |
| 10 | Construction | Code Generation, per unit | always | `construction/code-generation.md` | — | code, `{unit}/code-summary.md` |
| 11 | Construction | Build and Test + LLM-as-Judge | always | `construction/build-and-test.md` | **Gate 4** | `build-and-test-summary.md`, refreshed `code-map.html` |
| 12 | Operations | Operations | when deploying or operating | `operations/operations.md` | deploy-decision questions | `operations-summary.md` |

Stages 9–10 repeat for each unit (one unit fully done before the next). Conditional
stages are chosen at Workflow Planning; Gate 3 lets the user override any choice.

## Gates: exactly four
The workflow stops for approval only at **Gate 1–4** above. Every other stage ends with
a ≤3-line note and continues; never invent an approval menu. A question file is still a
hard stop when the work cannot continue without the answer — that is a question, not a
gate. Code quality is enforced by tools and the independent judge, not by approvals.

## Enforcement: the environment enforces, prose advises
Anything a tool can check is checked by a tool. The user-confirmed dependency map and the
requirements become guardrails at Environment Setup (contracts, lint rules with fix-it
messages, architecture tests, regression tests, TLA+ for risky concurrency), each proven
by a canary and locked. `aidlc-check` (= `node .claude/skills/aidlc-rules/scripts/aidlc-check.js`)
runs them; two Stop hooks refuse Gate 4 without a passing judge verdict and green, fresh,
locked checks. Never weaken a guardrail without the user's approval.

## Documents: minimal by default
Always: `aidlc-state.md`, `audit.md`, `requirements.md`, `execution-plan.md`,
`construction/environment/` files, one `code-summary.md` per unit, one
`build-and-test-summary.md`. Everything else only when its stage runs and the work needs
it (`design.md`, `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/DATABASE.md`). Never create
per-stage plan files under `construction/`, per-stage design subfolders, or split
build/test instruction files.

## Every stage, every interaction
- **Audit**: append the user's complete raw input, with an ISO-8601 timestamp, to
  `aidlc-docs/audit.md` (format: `templates/audit-entry.md`). Append — never rewrite the file.
- **State**: update `aidlc-docs/aidlc-state.md` when a stage starts, completes, or is
  skipped. Mark plan checkboxes `[x]` in the same interaction the step is done.
- **Questions**: only in question files, never in chat — load
  `common/question-format-guide.md` the first time you write one, and
  `common/overconfidence-prevention.md` when reading the answers.
- **Diagrams**: before writing Mermaid or ASCII diagrams, load `common/content-validation.md`.

## Loading
- **Start of a new workflow**: show `common/welcome-message.md` once.
- **Resuming** (`aidlc-state.md` exists): load `common/session-continuity.md`.
- **Extensions**: scan `extensions/` and load only `*.opt-in.md`; their questions are asked
  in Requirements Analysis. Load the full rule file (`X.opt-in.md` → `X.md`) only after the
  user opts in, and record the choice in `aidlc-state.md`. An enabled extension's
  applicable rules are blocking; report compliant / non-compliant / N/A per rule at each
  stage it touches.
- **Errors or missing artifacts**: `common/error-handling.md`.

## Directory structure

```text
<workspace-root>/            application code (never inside aidlc-docs/)
aidlc-docs/                  documentation only
  aidlc-state.md  audit.md
  inception/   requirements/  plans/  reverse-engineering/ (code-map.html)  user-stories/  application-design/
  construction/
    environment/             checks.json  environment.lock.json  check-results.json
                             environment-summary.md  rule-log.md
    {unit}/                  design.md (if complex)  code-summary.md
    build-and-test/          build-and-test-summary.md  code-map.html
  operations/                operations-summary.md
```
