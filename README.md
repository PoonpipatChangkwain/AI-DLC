# AI-DLC — Claude Code Skill

**AI-DLC (AI-Driven Development Life Cycle)** is a Claude Code skill that runs an
adaptive, gated software-development workflow — taking a software request from idea
to tested code through three phases with explicit human approval gates.

Based on [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows) (MIT-0).

> This repository **packages and distributes the skill**. It is not an application
> — it is meant to be dropped into a project (or your user config) so Claude Code
> can run the AI-DLC workflow.

## What's inside

```
.claude/
├─ skills/aidlc-rules/        # the skill itself
│  ├─ SKILL.md                #   entry point + frontmatter
│  ├─ reference/              #   core-workflow.md (the orchestration spec)
│  ├─ rule-details/           #   per-stage rules, loaded on demand
│  ├─ templates/              #   artifact templates (state, audit, questions, plan)
│  ├─ examples/               #   worked examples
│  ├─ scripts/                #   aidlc-check.js, validate-skill.js, code-map/
│  └─ VERSION                 #   0.2.0
├─ agents/
│  └─ llm-as-judge-for-aidlc.md   # independent Opus judge for Build & Test
├─ hooks/
│  ├─ check-judge-verdict.js      # Stop hook: passing judge verdict before Gate 4
│  └─ check-verification.js       # Stop hook: green, fresh, locked checks before Gate 4
└─ settings.json              # wires up the Stop hook
```

## Install

**Per project** — copy the `.claude/` folder into the root of the project you want
to use it in:

```bash
cp -r .claude /path/to/your-project/
```

**For all your projects** — copy the skill into your user-level Claude config:

```bash
cp -r .claude/skills/aidlc-rules ~/.claude/skills/
```

> The `agents/`, `hooks/`, and `settings.json` enable the Build & Test
> LLM-as-Judge loop. Copy them too (and merge `settings.json` into your existing
> one) if you want that gate enforced. The hook needs Node.js on your `PATH`;
> without it the gate is not enforced.

## Use

Once installed, just ask Claude Code to build something — the skill triggers on
phrases like *"build a …"*, *"implement …"*, *"design the architecture for …"*,
*"add a feature to …"*, or an explicit *"use AI-DLC"*. You can also invoke it
directly with `/aidlc-rules`.

The workflow runs three phases — 🔵 **Inception** (what & why) → 🟢 **Construction**
(how, with an LLM-as-Judge quality loop) → 🟡 **Operations** (deploy & run) — with
exactly **4 human approval gates**. All workflow artifacts are written under an
`aidlc-docs/` folder in the target project. See
[SKILL.md](.claude/skills/aidlc-rules/SKILL.md) for the full contract.

## Code map for newcomers

Reverse Engineering (and Build and Test, for the final code) produces
`aidlc-docs/.../code-map.html`: a clickable map of the repo's real dependencies — Python
imports, TS/JS imports, and Kubernetes / docker-compose / Dockerfile / script references.
Click a part to see its file and line, what it uses, what uses it, and a plain-language
explanation. Facts come from tools; explanations are written by the agent and labelled
as such. One file, opens offline.

## Verification environment

The skill does not rely on prompts alone. At **Environment Setup** it turns the
approved design into checks a tool can run — types, import/architecture contracts,
lint rules whose messages tell the agent the fix, architecture tests, regression tests,
and TLA+ models for risky concurrency — proves each rule with a **canary** (a planted
violation that must fail), and **locks** the guardrail files. `scripts/aidlc-check.js`
runs everything and records evidence; the `check-verification.js` Stop hook refuses
Gate 4 if checks fail, evidence is stale or hand-written, or a guardrail changed.

Tested templates for Python (Ruff, mypy, import-linter, AST architecture tests,
Bandit), TypeScript (tsc strict, dependency-cruiser, Vitest)
and TLA+ live under `.claude/skills/aidlc-rules/templates/verification/`.

## Validate the skill

```bash
node .claude/skills/aidlc-rules/scripts/validate-skill.js
```

Fails on a broken file reference or an orphaned rule/template/script, so dead or
dangling instructions never reach the agent. CI runs it on every push.

## License

The skill is based on [awslabs/aidlc-workflows](https://github.com/awslabs/aidlc-workflows),
licensed MIT-0.
