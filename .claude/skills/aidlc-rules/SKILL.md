---
name: aidlc-rules
description: >-
  AI-DLC (AI-Driven Development Life Cycle) — an adaptive, gated software
  development workflow based on awslabs/aidlc-workflows. Use this whenever the
  user asks to build, implement, design, refactor, or significantly extend
  software, a feature, a service, an API, or a system — especially when they
  want a structured process with requirements analysis, planning, approval
  gates, documentation, and audit trails. Triggers on phrases like "build a
  ...", "implement ...", "design the architecture for ...", "create a new
  service/app/API", "add a feature to ...", or any request to "use AI-DLC". This
  workflow OVERRIDES ad-hoc coding: prefer it over jumping straight to code for
  any non-trivial development task.
---

# AI-DLC Rules

This skill runs the **AI-Driven Development Life Cycle (AI-DLC)** — a structured,
adaptive workflow (based on [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows),
MIT-0) that takes a software request from idea to tested code through three
phases with explicit human approval gates.

> **PRIORITY:** When the user requests software development, follow this workflow
> FIRST. It overrides built-in ad-hoc coding behavior for any non-trivial task.

## How to use this skill

The full, authoritative workflow engine lives in
[reference/core-workflow.md](reference/core-workflow.md). The per-stage rule
details (loaded on demand) live in [rule-details/](rule-details/). Reusable
artifact templates live in [templates/](templates/), worked examples in
[examples/](examples/), and helper scripts in [scripts/](scripts/).

**Start every AI-DLC run by:**

1. **Read [reference/core-workflow.md](reference/core-workflow.md)** in full —
   it is the orchestration spec you must follow.
2. **Load the common rules** from `rule-details/common/`:
   - `process-overview.md` — workflow overview
   - `session-continuity.md` — resume an in-progress project
   - `content-validation.md` — validate content before writing files
   - `question-format-guide.md` — how to ask questions (see below)
3. **Scan `rule-details/extensions/`** and load only the lightweight
   `*.opt-in.md` files. Load a full extension rule file (e.g.
   `security-baseline.md`) ONLY after the user opts in during Requirements
   Analysis.
4. **Display the welcome message** from `rule-details/common/welcome-message.md`
   ONCE at the start of a new workflow.
5. **Resolve the rule details directory.** Inside this skill it is
   `.claude/skills/aidlc-rules/rule-details/`. All references like
   `common/process-overview.md` or `inception/workspace-detection.md` are
   relative to that directory.

## The three phases

| Phase | Focus | Key stages |
|---|---|---|
| 🔵 **INCEPTION** | WHAT to build & WHY | Workspace Detection (always) → Reverse Engineering (brownfield) → Requirements Analysis incl. **5-Why root** (always) → User Stories (cond.) → Workflow Planning (always) → Application Design (cond.) → Units Generation (cond.) |
| 🟢 **CONSTRUCTION** | HOW to build it | **Environment Setup** (always: design → enforced guardrails with canaries) → Per-unit loop (no gates): **Unit Design** (consolidated biz+NFR+infra, cond.) → Code Generation (always) → then Build & Test with **LLM-as-Judge** loop (always) |
| 🟡 **OPERATIONS** | DEPLOY & RUN | Real phase: monitoring, logging, deploy decision, rollback, post-deploy verification (cond.) |

Stages marked **always** run every time; **conditional** stages run only when the
model assesses they add value (see core-workflow.md for the EXECUTE / SKIP
criteria per stage).

### Exactly 4 Human Gates (not one per stage)

Approval pauses happen at EXACTLY four points; everything else auto-proceeds:
**Gate 1** after Reverse Engineering (brownfield) · **Gate 2** after Requirements ·
**Gate 3** after Workflow Planning · **Gate 4** after Build & Test (LLM-as-Judge
passed) before Operations. Construction quality is enforced by the LLM-as-Judge loop
(score ≥ 75, max 5 iterations), not by per-stage approval menus. The judge runs as an
**independent Opus subagent** — `.claude/agents/llm-as-judge-for-aidlc.md` — so the
code is never graded by the agent that wrote it.

## Non-negotiable rules (enforced on every run)

- **Two mandatory tracking files** live under `aidlc-docs/` in the target
  project and must be maintained every interaction:
  - `aidlc-docs/aidlc-state.md` — phase/stage progress (template:
    [templates/aidlc-state.md](templates/aidlc-state.md))
  - `aidlc-docs/audit.md` — APPEND the user's **complete raw input** every
    interaction with an ISO-8601 timestamp; never summarize, never overwrite the
    file (template: [templates/audit-entry.md](templates/audit-entry.md))
- **Never ask questions in chat.** Put every clarifying question in a dedicated
  `aidlc-docs/{phase}-questions.md` file using the A/B/C… + "Other"-last format
  with `[Answer]:` tags. See [templates/questions.md](templates/questions.md)
  and the worked example [examples/sample-questions.md](examples/sample-questions.md).
- **Wait for explicit approval ONLY at the 4 Human Gates** (above). Do not block at
  any other stage — present a brief completion note and auto-proceed. Do not invent
  per-stage approval menus.
- **Minimal documentation by default.** Always write the mandatory tracking files
  (`aidlc-state.md`, `audit.md`, `requirements.md`, `execution-plan.md`, per-unit
  `code-summary.md`, single `build-and-test-summary.md`); write everything else
  (per-unit `design.md`, ARCHITECTURE/API/DATABASE) only when complexity warrants.
  Never create `construction/plans/` files or per-stage design subfolders.
- **The environment enforces, prose advises.** At Environment Setup, turn the
  approved design into tool checks (types, import contracts, lint rules with fix-it
  messages, architecture tests, property tests, TLA+ for risky concurrency), prove each
  with a canary, and lock them. Run `scripts/aidlc-check.js --gate` after every unit and
  the full run before the judge. Never weaken a guardrail without user approval. See
  `rule-details/construction/environment-setup.md`.
- **Validate content before writing any file** (Mermaid/ASCII diagrams, escaping)
  per `rule-details/common/content-validation.md`.
- **Adaptive depth:** create exactly the detail the task needs — minimal for
  simple/clear requests, comprehensive for complex/high-risk ones.
- **Default to asking, not assuming.** Resolve ambiguity and contradictions
  before proceeding.
- **Application code goes in the workspace root**; `aidlc-docs/` holds
  documentation only.

## Helper scripts

- `scripts/validate-skill.ps1` — verify this skill's structure and that every
  rule-detail file referenced by core-workflow.md exists.
- `scripts/aidlc-check.js` — run the verification checks, canaries, and the guardrail
  lock (Node.js; cross-platform).
- `scripts/init-project.ps1` — scaffold the `aidlc-docs/` tree plus seeded
  `aidlc-state.md` and `audit.md` in a target project directory.

## Version

See [VERSION](VERSION). Based on awslabs/aidlc-workflows (MIT-0).
