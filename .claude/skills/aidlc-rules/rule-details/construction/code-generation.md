# Code Generation (per-unit, ALWAYS — NO human gate)

Generates code + tests for one unit. **This is not a gate** (see the "Gates" section of
core-workflow.md): plan internally, generate, self-check, then auto-proceed. Do not present an
approval menu and do not block.

**Brownfield**: "generate" means modify existing files in-place — never create
`ClassName_modified.*` / `ClassName_new.*` duplicates.

---

## Step 1: Plan (internal — do NOT write a separate plan file)
Read the unit's `design.md` (if it exists), the requirements, and the workspace root
+ project type from `aidlc-state.md`. Form a short checkbox list of generation steps
(structure setup, business logic + tests, API layer + tests, repository + tests,
frontend + tests, migrations, docs). Keep this list inline in your working context —
do **not** create `aidlc-docs/construction/plans/{unit}-code-generation-plan.md`.

## Step 2: Determine code location (NEVER aidlc-docs/)
- Brownfield: existing structure (`src/main/java/`, `lib/`, `pkg/`, …)
- Greenfield single unit: `src/`, `tests/`, `config/` at workspace root
- Greenfield multi-unit microservices: `{unit}/src/`, `{unit}/tests/`
- Greenfield multi-unit monolith: `src/{unit}/`, `tests/{unit}/`

## Step 3: Generate
Execute each step, marking it `[x]` in your inline list immediately after. Apply the
coding standards: type annotations, docstrings on public methods, real error handling
(no bare excepts), no hardcoded secrets/config, timeouts on external calls, structured
logging, functions ≤ ~50 lines, tests alongside code.

For UI code, add stable `data-testid` attributes (`{component}-{role}`), no dynamic IDs.

## Step 4: NFR self-check (catch delivery bugs here, before Build & Test)
Re-read `requirements.md` and confirm the code honors EVERY stated constraint. The
classic miss: a requirement says the artifact must run a certain way and the code
violates it. Example — "**opens directly as an HTML file (file://)**" means do NOT
emit ES-module `import`/`export` or bare module specifiers, which fail under file://;
inline the scripts or use classic `<script>` tags instead. Fix any violation now.

## Step 4b: Gate checks (deterministic, every unit)
Run `node .claude/skills/aidlc-rules/scripts/aidlc-check.js --gate` and fix the code
until it passes. Lint/contract/architecture-test messages are the instructions — follow
the fix they name. Never edit guardrail files, `checks.json`, or add suppressions
(`noqa`, `type: ignore`, `eslint-disable`, `@ts-expect-error`) to get green. If the same
kind of violation recurs, run the correct-loop (`construction/verification/correct-loop.md`).

## Step 5: Summary (single file)
Write `aidlc-docs/construction/{unit-name}/code-summary.md`:
- Files created/modified (brownfield: distinguish modified vs created), with paths
- What each implements + stories covered
- Tests added
- NFR self-check result (which constraints verified)
- `aidlc-check --gate` result

## Step 6: Update state & auto-proceed
Mark Code Generation complete for this unit in `aidlc-state.md`, log in `audit.md`,
present a brief ≤3-line note (files + judge will run in Build & Test), and continue to
the next unit — or to Build & Test if this was the last unit. **No approval wait.**

---

## Completion criteria
- All planned steps done; all unit stories implemented
- Code + tests in the workspace root (never in aidlc-docs/)
- NFR self-check passed (or remaining gaps noted for the judge)
- Single `code-summary.md` written
