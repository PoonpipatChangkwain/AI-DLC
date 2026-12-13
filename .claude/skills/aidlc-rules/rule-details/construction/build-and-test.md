# Build and Test (with LLM-as-Judge loop)

**Purpose**: Build all units, run tests, and gate code quality with an LLM-as-Judge
loop before the human Gate 4.

**Output**: ONE file — `aidlc-docs/construction/build-and-test/build-and-test-summary.md`.
Do NOT create separate build / unit / integration / performance instruction files;
fold any commands you need to document into the single summary.

## Prerequisites
- Code Generation complete for all units.

---

## Step 1: Build & run tests
Build the project and run the applicable test levels (skip those that don't apply):

| Level | Purpose | Target |
|---|---|---|
| Unit | individual functions | meaningful coverage of core logic |
| Integration | unit/service interactions | key paths covered |
| Performance | validate NFR perf targets | per NFR (only if NFRs exist) |
| Security | OWASP basics / dependency scan | 0 critical (only if relevant) |

Record actual results (pass/fail counts, coverage, perf numbers).

---

## Step 2: LLM-as-Judge evaluation (delegated to an INDEPENDENT subagent)

**Do NOT score your own code.** Independence is the point — the agent that wrote the
code must not grade it. Delegate every judge pass to the dedicated Opus subagent
**`llm-as-judge-for-aidlc`** (defined in `.claude/agents/llm-as-judge-for-aidlc.md`).

Invoke it with the Agent/Task tool, `subagent_type: "llm-as-judge-for-aidlc"`, passing:
- the changed/generated source file paths (workspace root),
- `aidlc-docs/inception/requirements/requirements.md` (constraints + 5-Why root),
- the unit's `design.md` if present,
- the latest test results / how to run the suite,
- the current iteration number.

It returns a structured `VERDICT` (per-dimension scores on the 100-point rubric —
Correctness 30 / Code Quality 25 / Error Handling 20 / NFR Compliance 15 / Test
Coverage 10 — a total, `pass` = total ≥ 75, and an ordered `issues` work-list). The
rubric itself lives in the agent definition; keep this file and that agent in sync.

**Threshold = 75. Max 5 iterations.**

```
iteration = 1
verdict = invoke_subagent("llm-as-judge-for-aidlc", code, requirements, tests, iteration)
while verdict.total < 75 and iteration < 5:
    apply_fixes(verdict.issues)   # YOU (main agent) edit the real source files
    rerun_tests()
    iteration += 1
    verdict = invoke_subagent("llm-as-judge-for-aidlc", code, requirements, tests, iteration)

if verdict.total >= 75:  proceed to Gate 4
else:                    STOP → escalate_to_human_review(verdict.issues)
```

Division of labor: **the subagent judges and lists issues; the main agent fixes the
code.** Never let the judge edit the code it is grading. Log every iteration's verdict
(total + the issues fixed that round) in the summary file.

---

## Step 3: Write the summary (single file)

`aidlc-docs/construction/build-and-test/build-and-test-summary.md`:

```markdown
# Build and Test Summary

## Build
- Status: [Success/Failed] · Tool: [...] · Artifacts: [...]

## Tests
- Unit: [pass/total], coverage [x]%
- Integration / Performance / Security: [results or N/A]

## LLM-as-Judge
Judge: llm-as-judge-for-aidlc (independent Opus subagent) - final total: [N]/100 - pass: [true/false]

| Iter | Correctness | Quality | Errors | NFR | Coverage | Total |
|---|---|---|---|---|---|---|
| 1 | .. | .. | .. | .. | .. | .. |
| .. |
- Issues fixed across iterations: [...]
- Unresolved (if escalated): [...]

## Ready for Operations: [Yes/No]
```

> **⚠️ Enforced by a Stop hook.** The `Judge: llm-as-judge-for-aidlc ...` line above is
> **required** — the `.claude/hooks/check-judge-verdict.js` Stop hook blocks the turn
> from ending if Build & Test is marked complete without a passing judge verdict
> recorded here. Write it from the SUBAGENT's actual VERDICT, never a self-assessment.

---

## Step 4: Update state & audit
Mark Build and Test `COMPLETE` in `aidlc-state.md` only if the final verdict passed
(total >= 75). If it escalated, mark it `ESCALATED` instead. Log in `audit.md`.

---

## Step 5: ⛔ GATE 4 — Present and wait

```markdown
# 🔨 Build and Test Complete — Judge score: [N]/100

> **📋 REVIEW:** `aidlc-docs/construction/build-and-test/build-and-test-summary.md`
>
> 🔧 **Request Changes** — adjust the build/tests/code
> ✅ **Approve & Continue** — proceed to **Operations**
```

DO NOT proceed to Operations until the user approves. Log the response in audit.md.

If the judge escalated (score < 75 after 5 iterations), say so plainly here and list
the unresolved issues — do not present a passing gate.
