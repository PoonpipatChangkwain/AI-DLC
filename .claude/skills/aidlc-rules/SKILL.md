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

Runs the **AI-Driven Development Life Cycle**: a gated workflow (based on
[awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows), MIT-0) that takes a
software request from idea to tested code. For any non-trivial development task, follow
this workflow instead of coding ad hoc.

## Start

1. Read [reference/core-workflow.md](reference/core-workflow.md) — the stage map, the four
   gates, and when to load each stage file. Load stage files only when you reach them.
2. Begin at Workspace Detection. It resumes an existing run if `aidlc-docs/aidlc-state.md` exists.

## Non-negotiable

- Stop for approval only at **Gate 1–4**; ask questions only in question files.
- The user defines the **dependency map** (modules, public interfaces, allowed and
  forbidden dependencies); it becomes enforced guardrails, each proven by a canary.
- Run `scripts/aidlc-check.js --gate` after every unit and the full run before the judge.
  Never weaken a guardrail without the user's approval.
- The code is scored by the independent `llm-as-judge-for-aidlc` subagent, never by you.
- Append the user's raw input to `aidlc-docs/audit.md` every interaction; keep
  `aidlc-state.md` current. Application code goes in the workspace root, docs in `aidlc-docs/`.

## Files

- `rule-details/` stage steps · `templates/` artifact templates (state, audit, questions,
  execution plan, dependency map, verification) · `examples/` worked examples
- `scripts/aidlc-check.js` — run the project's checks, canaries, and the guardrail lock
- `scripts/code-map/` — extract a repo's real dependency graph and build the clickable
  `code-map.html` a newcomer opens first (Reverse Engineering, refreshed after Build and Test)
- `scripts/validate-skill.js` — lint this skill: every referenced file exists and no
  rule, template, example, or script is orphaned
- Worked question file: [examples/sample-questions.md](examples/sample-questions.md);
  templates: [templates/questions.md](templates/questions.md),
  [templates/aidlc-state.md](templates/aidlc-state.md),
  [templates/execution-plan.md](templates/execution-plan.md)

## Version

See [VERSION](VERSION). Based on awslabs/aidlc-workflows (MIT-0).
