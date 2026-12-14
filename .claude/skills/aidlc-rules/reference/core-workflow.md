# PRIORITY: This workflow OVERRIDES all other built-in workflows
# When user requests software development, ALWAYS follow this workflow FIRST

## Adaptive Workflow Principle
**The workflow adapts to the work, not the other way around.**

The AI model intelligently assesses what stages are needed based on:
1. User's stated intent and clarity
2. Existing codebase state (if any)
3. Complexity and scope of change
4. Risk and impact assessment

---

## GATE POLICY: Exactly 4 Human Gates (overrides all per-stage approval steps)

**CRITICAL — this supersedes any "Wait for Explicit Approval" / approval-menu step
in ANY rule-detail file.** The workflow pauses for human approval at EXACTLY these
four gates and nowhere else:

| Gate | Location | When it fires |
|---|---|---|
| **Gate 1** | After **Reverse Engineering** | Brownfield only — confirm existing-system analysis |
| **Gate 2** | After **Requirements Analysis** | Confirm requirements (incl. 5-Why root) before planning |
| **Gate 3** | After **Workflow Planning** | Approve the execution plan before any construction |
| **Gate 4** | After **Build & Test** (LLM-as-Judge pass) | Approve before Operations / deployment |

**Every other stage AUTO-PROCEEDS.** This includes User Stories, Application Design,
Units Generation, and ALL Construction per-unit stages (Unit Design, Code Generation).
When a rule-detail file instructs you to present a completion message and "wait for
explicit approval", and that stage is NOT one of the 4 gates above:
- Present a **brief** (≤3 line) completion note, then continue immediately.
- Do NOT render the "Request Changes / Continue to Next Stage" approval menu.
- The user can always interject; you just don't BLOCK on them.

Construction quality is enforced by the **LLM-as-Judge loop** in Build & Test
(score ≥ threshold, max 5 iterations), NOT by per-stage human gates.

A clarifying-question file (`*-questions.md`) is still a hard stop wherever a stage
genuinely cannot proceed without an answer (e.g. Requirements). That is question
resolution, not an approval gate.

---

## ENFORCEMENT POLICY: the environment enforces, prose advises

Anything a tool can check must be checked by a tool, not stated in prose: types,
import/architecture contracts, lint rules with fix-it messages, architecture tests,
property/regression tests, runtime checks, and (for risky concurrency/state) TLA+
models. The approved design is turned into these guardrails at **Environment Setup**,
each proven by a canary, locked, run by `aidlc-check`, and enforced by the Stop hook.
Never weaken a guardrail to get green without explicit user approval.

## DOCUMENTATION POLICY: Minimal-by-default (token-efficient)

Create **exactly the documents the task needs — no more.** For a small/clear task,
20 markdown files is waste. Honor this hierarchy:

**ALWAYS written (mandatory tracking — never skip):**
- `aidlc-docs/aidlc-state.md`
- `aidlc-docs/audit.md`
- `aidlc-docs/inception/requirements/requirements.md`
- `aidlc-docs/inception/plans/execution-plan.md`
- `aidlc-docs/construction/{unit}/code-summary.md` (one per unit)
- `aidlc-docs/construction/build-and-test/build-and-test-summary.md` (single file)
- `aidlc-docs/construction/environment/` — `checks.json`, `environment.lock.json`,
  `check-results.json` (written by the runner), `environment-summary.md`

**On-demand ONLY when complexity/risk warrants (note the skip in execution-plan.md):**
- `aidlc-docs/construction/{unit}/design.md` — consolidated Unit Design (business
  logic + NFR + infra in ONE file). Skip entirely for simple units.
- `docs/ARCHITECTURE.md`, `docs/API.md`, `docs/DATABASE.md` — only for real
  architecture / public API / persistent schema.
- `aidlc-docs/inception/user-stories/`, `application-design/`, reverse-engineering
  artifacts — per their conditional triggers.

**Do NOT create** separate `plans/{unit}-*-plan.md` files, per-stage subfolders
(`functional-design/`, `nfr-requirements/`, `nfr-design/`, `infrastructure-design/`),
or split build/test instruction files. Fold that content inline into the files above.

## MANDATORY: Rule Details Loading
**CRITICAL**: When performing any phase, you MUST read and use relevant content from rule detail files. These files are bundled inside this skill. Resolve the rule details directory by checking these paths in order and using the first one that exists:
- `.claude/skills/aidlc-rules/rule-details/` (this skill — Claude Code skill layout)
- `.aidlc/aidlc-rules/aws-aidlc-rule-details/` (typical with AI-assisted setup)
- `.aidlc-rule-details/` (typical with Cursor, Cline, GitHub Copilot, OpenAI Codex)
- `.kiro/aws-aidlc-rule-details/` (typical with Kiro IDE and CLI)
- `.amazonq/aws-aidlc-rule-details/` (typical with Amazon Q Developer)

All subsequent rule detail file references (e.g., `common/process-overview.md`, `inception/workspace-detection.md`) are relative to whichever rule details directory was resolved above.

**Common Rules**: ALWAYS load common rules at workflow start:
- Load `common/process-overview.md` for workflow overview
- Load `common/session-continuity.md` for session resumption guidance
- Load `common/content-validation.md` for content validation requirements
- Load `common/question-format-guide.md` for question formatting rules
- Reference these throughout the workflow execution

## MANDATORY: Extensions Loading (Context-Optimized)
**CRITICAL**: At workflow start, scan the `extensions/` directory recursively but load ONLY lightweight opt-in files — NOT full rule files. Full rule files are loaded on-demand after the user opts in.

**Loading process**:
1. List all subdirectories under `extensions/` (e.g., `extensions/security/`, `extensions/compliance/`)
2. In each subdirectory, load ONLY `*.opt-in.md` files — these contain the extension's opt-in prompt. The corresponding rules file is derived by convention: strip the `.opt-in.md` suffix and append `.md` (e.g., `security-baseline.opt-in.md` → `security-baseline.md`)
3. Do NOT load full rule files (e.g., `security-baseline.md`) at this stage

**Deferred Rule Loading**:
- During Requirements Analysis, opt-in prompts from the loaded `*.opt-in.md` files are presented to the user
- When the user opts IN for an extension, load the corresponding rules file (derived by naming convention) at that point
- When the user opts OUT, the full rules file is never loaded — saving context
- Extensions without a matching `*.opt-in.md` file are always enforced — load their rule files immediately at workflow start

**Enforcement** (applies only to loaded/enabled extensions):
- Extension rules are hard constraints, not optional guidance
- At each stage, the model intelligently evaluates which extension rules are applicable based on the stage's purpose, the artifacts being produced, and the context of the work — enforce only those rules that are relevant
- Rules that are not applicable to the current stage should be marked as N/A in the compliance summary (this is not a blocking finding)
- Non-compliance with any applicable enabled extension rule is a **blocking finding** — do NOT present stage completion until resolved
- When presenting stage completion, include a summary of extension rule compliance (compliant/non-compliant/N/A per rule, with brief rationale for N/A determinations)

**Conditional Enforcement**: Extensions may be conditionally enabled/disabled. See `inception/requirements-analysis.md` for the opt-in mechanism. Before enforcing any extension at ANY stage, check its `Enabled` status in `aidlc-docs/aidlc-state.md` under `## Extension Configuration`. Skip disabled extensions and log the skip in audit.md. Default to enforced if no configuration exists. 

## MANDATORY: Content Validation
**CRITICAL**: Before creating ANY file, you MUST validate content according to `common/content-validation.md` rules:
- Validate Mermaid diagram syntax
- Validate ASCII art diagrams (see `common/ascii-diagram-standards.md`)
- Escape special characters properly
- Provide text alternatives for complex visual content
- Test content parsing compatibility

## MANDATORY: Question File Format
**CRITICAL**: When asking questions at any phase, you MUST follow question format guidelines.

**See `common/question-format-guide.md` for complete question formatting rules including**:
- Multiple choice format (A, B, C, D, E options)
- [Answer]: tag usage
- Answer validation and ambiguity resolution

## MANDATORY: Custom Welcome Message
**CRITICAL**: When starting ANY software development request, you MUST display the welcome message.

**How to Display Welcome Message**:
1. Load the welcome message from `common/welcome-message.md` (in the resolved rule details directory)
2. Display the complete message to the user
3. This should only be done ONCE at the start of a new workflow
4. Do NOT load this file in subsequent interactions to save context space

# Adaptive Software Development Workflow

---

# INCEPTION PHASE

**Purpose**: Planning, requirements gathering, and architectural decisions

**Focus**: Determine WHAT to build and WHY

**Stages in INCEPTION PHASE**:
- Workspace Detection (ALWAYS)
- Reverse Engineering (CONDITIONAL - Brownfield only)
- Requirements Analysis (ALWAYS - Adaptive depth)
- User Stories (CONDITIONAL)
- Workflow Planning (ALWAYS)
- Application Design (CONDITIONAL)
- Units Generation (CONDITIONAL)

---

## Workspace Detection (ALWAYS EXECUTE)

1. **MANDATORY**: Log initial user request in audit.md with complete raw input
2. Load all steps from `inception/workspace-detection.md`
3. Execute workspace detection:
   - Check for existing aidlc-state.md (resume if found)
   - Scan workspace for existing code
   - Determine if brownfield or greenfield
   - Check for existing reverse engineering artifacts
4. Determine next phase: Reverse Engineering (if brownfield and no artifacts) OR Requirements Analysis
5. **MANDATORY**: Log findings in audit.md
6. Present completion message to user (see workspace-detection.md for message formats)
7. Automatically proceed to next phase

## Reverse Engineering (CONDITIONAL - Brownfield Only)

**Execute IF**:
- Existing codebase detected
- No previous reverse engineering artifacts found

**Skip IF**:
- Greenfield project
- Previous reverse engineering artifacts exist

**Execution**:
1. **MANDATORY**: Log start of reverse engineering in audit.md
2. Load all steps from `inception/reverse-engineering.md`
3. Execute reverse engineering:
   - Analyze all packages and components
   - Generate a business overview of the whole system covering the business transactions
   - Generate architecture documentation
   - Generate code structure documentation
   - Generate API documentation
   - Generate component inventory
   - Generate Interaction Diagrams depicting how business transactions are implemented across components
   - Generate technology stack documentation
   - Generate dependencies documentation

4. **⛔ GATE 1 — Wait for Explicit Approval**: Present detailed completion message (see reverse-engineering.md for message format) - DO NOT PROCEED until user confirms
5. **MANDATORY**: Log user's response in audit.md with complete raw input

## Requirements Analysis (ALWAYS EXECUTE - Adaptive Depth)

**Always executes** but depth varies based on request clarity and complexity:
- **Minimal**: Simple, clear request - just document intent analysis
- **Standard**: Normal complexity - gather functional and non-functional requirements
- **Comprehensive**: Complex, high-risk - detailed requirements with traceability

**Execution**:
1. **MANDATORY**: Log any user input during this phase in audit.md
2. Load all steps from `inception/requirements-analysis.md`
3. Execute requirements analysis:
   - Load reverse engineering artifacts (if brownfield)
   - Analyze user request (intent analysis)
   - **5-Why / Why-Why analysis**: drill from the stated request to the ROOT
     requirement before documenting (ask "why?" up to 5 times). Capture the root
     requirement in requirements.md — the feature the user named is usually a
     mechanism, not the goal. (See requirements-analysis.md.)
   - Determine requirements depth needed
   - Assess current requirements
   - Ask clarifying questions (if needed)
   - Generate requirements document
4. Execute at appropriate depth (minimal/standard/comprehensive)
5. **⛔ GATE 2 — Wait for Explicit Approval**: Present requirements (incl. the
   5-Why root requirement) and DO NOT PROCEED until the user confirms
6. **MANDATORY**: Log user's response in audit.md with complete raw input

## User Stories (CONDITIONAL)

**INTELLIGENT ASSESSMENT**: Use multi-factor analysis to determine if user stories add value:

**ALWAYS Execute IF** (High Priority Indicators):
- New user-facing features or functionality
- Changes affecting user workflows or interactions
- Multiple user types or personas involved
- Complex business requirements with acceptance criteria needs
- Cross-functional team collaboration required
- Customer-facing API or service changes
- New product capabilities or enhancements

**LIKELY Execute IF** (Medium Priority - Assess Complexity):
- Modifications to existing user-facing features
- Backend changes that indirectly affect user experience
- Integration work that impacts user workflows
- Performance improvements with user-visible benefits
- Security enhancements affecting user interactions
- Data model changes affecting user data or reports

**COMPLEXITY-BASED ASSESSMENT**: For medium priority cases, execute user stories if:
- Request involves multiple components or services
- Changes span multiple user touchpoints
- Business logic is complex or has multiple scenarios
- Requirements have ambiguity that stories could clarify
- Implementation affects multiple user journeys
- Change has significant business impact or risk

**SKIP ONLY IF** (Low Priority - Simple Cases):
- Pure internal refactoring with zero user impact
- Simple bug fixes with clear, isolated scope
- Infrastructure changes with no user-facing effects
- Technical debt cleanup with no functional changes
- Developer tooling or build process improvements
- Documentation-only updates

**ASSESSMENT CRITERIA**: When in doubt, favor inclusion of user stories for:
- Requests with business stakeholder involvement
- Changes requiring user acceptance testing
- Features with multiple implementation approaches
- Work that benefits from shared team understanding
- Projects where requirements clarity is valuable

**ASSESSMENT PROCESS**: 
1. Analyze request complexity and scope
2. Identify user impact (direct or indirect)
3. Evaluate business context and stakeholder needs
4. Consider team collaboration benefits
5. Default to inclusion for borderline cases

**Note**: If Requirements Analysis executed, Stories can reference and build upon those requirements.

**User Stories has two parts within one stage**:
1. **Part 1 - Planning**: Create story plan with questions, collect answers, analyze for ambiguities, get approval
2. **Part 2 - Generation**: Execute approved plan to generate stories and personas

**Execution**:
1. **MANDATORY**: Log any user input during this phase in audit.md
2. Load all steps from `inception/user-stories.md`
3. **MANDATORY**: Perform intelligent assessment (Step 1 in user-stories.md) to validate user stories are needed
4. Load reverse engineering artifacts (if brownfield)
5. If Requirements exist, reference them when creating stories
6. Execute at appropriate depth (minimal/standard/comprehensive)
7. Generate stories and personas (ask blocking questions only if genuinely needed)
8. **AUTO-PROCEED** (not a gate): present a brief ≤3-line completion note, then
   continue to Workflow Planning. The plan is approved at Gate 3.
9. **MANDATORY**: Log any user input in audit.md with complete raw input

## Workflow Planning (ALWAYS EXECUTE)

1. **MANDATORY**: Log any user input during this phase in audit.md
2. Load all steps from `inception/workflow-planning.md`
3. **MANDATORY**: Load content validation rules from `common/content-validation.md`
4. Load all prior context:
   - Reverse engineering artifacts (if brownfield)
   - Intent analysis
   - Requirements (if executed)
   - User stories (if executed)
5. Execute workflow planning:
   - Determine which phases to execute
   - Determine depth level for each phase
   - Choose the **verification tier** (T0–T3, see `construction/environment-setup.md`)
     and list the risks that drove it, the architecture rules to enforce, and any
     TLA+ models (concurrency/state-machine triggers). This is approved at Gate 3.
   - Create multi-package change sequence (if brownfield)
   - Generate workflow visualization (VALIDATE Mermaid syntax before writing)
6. **MANDATORY**: Validate all content before file creation per content-validation.md rules
7. **⛔ GATE 3 — Wait for Explicit Approval**: Present the execution plan
   (which stages EXECUTE/SKIP, which docs will/won't be written, per-unit design
   decisions, verification tier + rules to enforce), emphasizing the user may override any inclusion/exclusion -
   DO NOT PROCEED to Construction until user confirms
8. **MANDATORY**: Log user's response in audit.md with complete raw input

## Application Design (CONDITIONAL)

**Execute IF**:
- New components or services needed
- Component methods and business rules need definition
- Service layer design required
- Component dependencies need clarification

**Skip IF**:
- Changes within existing component boundaries
- No new components or methods
- Pure implementation changes

**Execution**:
1. **MANDATORY**: Log any user input during this phase in audit.md
2. Load all steps from `inception/application-design.md`
3. Load reverse engineering artifacts (if brownfield)
4. Execute at appropriate depth (minimal/standard/comprehensive)
5. **AUTO-PROCEED** (not a gate): present a brief ≤3-line completion note, then
   continue. (This stage ran because Gate 3's approved plan included it.)
6. **MANDATORY**: Log any user input in audit.md with complete raw input

## Units Generation (CONDITIONAL)

**Execute IF**:
- System needs decomposition into multiple units of work
- Multiple services or modules required
- Complex system requiring structured breakdown

**Skip IF**:
- Single simple unit
- No decomposition needed
- Straightforward single-component implementation

**Execution**:
1. **MANDATORY**: Log any user input during this phase in audit.md
2. Load all steps from `inception/units-generation.md`
3. Load reverse engineering artifacts (if brownfield)
4. Execute at appropriate depth (minimal/standard/comprehensive)
5. **AUTO-PROCEED** (not a gate): present a brief ≤3-line completion note, then
   continue into the Construction per-unit loop.
6. **MANDATORY**: Log any user input in audit.md with complete raw input

---

# 🟢 CONSTRUCTION PHASE

**Purpose**: Detailed design, NFR implementation, and code generation

**Focus**: Determine HOW to build it

**Stages in CONSTRUCTION PHASE**:
- Environment Setup (ALWAYS, once, before the per-unit loop) — guardrails from the design
- Per-Unit Loop (executes for each unit, NO human gates inside the loop):
  - Unit Design (CONDITIONAL, per-unit) — consolidated business-logic + NFR + infra
  - Code Generation (ALWAYS, per-unit)
- Build and Test (ALWAYS - after all units complete) — includes the LLM-as-Judge loop

**Note**: Each unit is completed fully (design + code) before moving to the next unit.
The whole loop runs **without stopping for approval** — quality is enforced by the
LLM-as-Judge loop in Build & Test, and the user already approved the plan at Gate 3.

---

## Environment Setup (ALWAYS — once, before the per-unit loop, NO gate)

1. **MANDATORY**: Log any user input during this stage in audit.md
2. Load `construction/environment-setup.md`, plus ONLY the language reference you need
   (`construction/verification/python.md` or `typescript.md`) and, for T3,
   `construction/verification/formal-methods.md`
3. Derive the rules table from the approved design; shape the skeleton (layers, ports,
   value types); install tools; write guardrail files and `checks.json` from
   `templates/verification/`
4. Prove every rule bites: `aidlc-check --canary` (all CAUGHT), full run green on the
   skeleton, then `aidlc-check --lock`. Add the CI workflow.
5. Write `environment-summary.md`; mark Environment Setup COMPLETE; **AUTO-PROCEED**.

`aidlc-check` = `node .claude/skills/aidlc-rules/scripts/aidlc-check.js`.

---

## Per-Unit Loop (Executes for Each Unit — NO human gates)

**For each unit of work, execute Unit Design (if needed) then Code Generation, then
move to the next unit. Do NOT stop for approval between or within these stages.**

### Unit Design (CONDITIONAL, per-unit)

Consolidates the former Functional Design + NFR Requirements + NFR Design +
Infrastructure Design into ONE stage that writes (at most) a single
`aidlc-docs/construction/{unit}/design.md`.

**Execute IF** (otherwise SKIP and go straight to Code Generation):
- Complex business logic / new data models / non-trivial business rules, OR
- Real performance/security/scalability NFRs, OR
- New infrastructure or deployment concerns

**Skip IF**: simple logic, no new NFRs, no infra — most small units skip this.

**Execution**:
1. **MANDATORY**: Log any user input during this stage in audit.md
2. Load `construction/unit-design.md`
3. Produce only the sections that apply (business logic / NFR / infra) inside
   the single `design.md`. Omit sections that don't apply — do not pad.
4. **AUTO-PROCEED** — no completion menu, no approval wait. One-line note, continue.
5. **MANDATORY**: Log any user input in audit.md

### Code Generation (ALWAYS EXECUTE, per-unit — NO gate)

**Execution**:
1. **MANDATORY**: Log any user input during this stage in audit.md
2. Load all steps from `construction/code-generation.md`
3. Internally plan (checkbox list), then generate code + tests for this unit.
   Keep the plan inline — do NOT write a separate `{unit}-code-generation-plan.md`.
4. **NFR self-check before finishing**: re-read requirements.md and verify the
   generated code actually honors every stated constraint (e.g. "opens as a plain
   HTML file via file://" → do NOT emit ES modules / bare imports that break under
   file://). A requirement violation here is a Code Generation defect — fix it now.
5. **Run `aidlc-check --gate`** and fix the CODE until it passes (never the guardrails).
   A recurring violation goes through `construction/verification/correct-loop.md`.
6. Write code to the workspace root and a single
   `aidlc-docs/construction/{unit}/code-summary.md` (markdown summary only).
7. **AUTO-PROCEED** — no completion menu, no approval wait. Brief note, continue to
   the next unit (or to Build & Test if this was the last unit).
8. **MANDATORY**: Log any user input in audit.md

---

## Build and Test (ALWAYS EXECUTE — with LLM-as-Judge loop)

1. **MANDATORY**: Log any user input during this phase in audit.md
2. Load all steps from `construction/build-and-test.md`
3. Run the full `aidlc-check` (writes `check-results.json`). It must be green before
   the judge is called — deterministic failures are fixed first, not judged.
4. **LLM-as-Judge loop** (see build-and-test.md for full mechanics):
   - **Delegate scoring to the independent Opus subagent `llm-as-judge-for-aidlc`**
     (Agent/Task tool, `subagent_type: "llm-as-judge-for-aidlc"`). Do NOT grade your
     own code — the writer must not be the judge. Pass it `check-results.json` and
     `environment-summary.md` too. It returns a structured VERDICT
     (per-dimension scores, total, pass, issues). **Threshold = 75. Max 5 iterations.**
   - `while total < 75 and iteration < 5:` the MAIN agent applies the verdict's
     fixes → re-test → re-invoke the judge. Log each iteration's verdict in
     build-and-test-summary.md.
   - Judge issues flagged `rule_candidate` go through the correct-loop (new rule +
     canary + re-lock) instead of only a code fix.
   - After the last fix, re-run the full `aidlc-check` so results match the final code.
   - `total >= 75` → proceed to Gate 4. Iteration 5 still below 75 → STOP and
     **escalate to human review** with the judge's unresolved issues
     (mark the stage `ESCALATED`, not `COMPLETE`, in aidlc-state.md).
5. Write a single `aidlc-docs/construction/build-and-test/build-and-test-summary.md`
   (build status + test results + per-iteration judge scores). Do NOT split into
   separate build/unit/integration/performance instruction files.
6. **⛔ GATE 4 — Wait for Explicit Approval**: Present the summary and the final
   judge score; ask the user to approve before moving to Operations / deployment.
   DO NOT PROCEED until the user confirms.
7. **MANDATORY**: Log user's response in audit.md with complete raw input

---

# 🟡 OPERATIONS PHASE

**Purpose**: Deploy, run, observe, and recover the system

**Focus**: How to DEPLOY and RUN it — a real, executable phase (no longer a placeholder)

**Stages in OPERATIONS PHASE**:
- Operations (CONDITIONAL — runs when the user wants to deploy/operate; otherwise
  it produces the ops plan and stops)

---

## Operations (CONDITIONAL)

1. **MANDATORY**: Log any user input during this phase in audit.md
2. Load all steps from `operations/operations.md`
3. Produce a single `aidlc-docs/operations/operations-summary.md` covering:
   monitoring metrics & alerts, logging strategy, deploy decision, rollback plan,
   and post-deploy verification checklist. Adapt depth to the project (a local
   HTML app needs far less than a production service).
4. **Deploy decision** is asked via a question file (Deploy now / Save artifacts
   only / Other). Deployment itself is an outward-facing action — confirm before
   executing it. This decision lives under Gate 4's umbrella; do not add new gates.
5. **MANDATORY**: Log any user input in audit.md

## Key Principles

- **Adaptive Execution**: Only execute stages that add value
- **Transparent Planning**: Always show execution plan before starting
- **User Control**: User can request stage inclusion/exclusion at Gate 3
- **Exactly 4 Human Gates**: Pause for approval ONLY at the 4 gates (see GATE POLICY
  at the top). Every other stage auto-proceeds. Construction quality is enforced by
  the LLM-as-Judge loop, not by per-stage approval menus.
- **Minimal Documentation**: Follow the DOCUMENTATION POLICY at the top — write the
  mandatory tracking files plus only the on-demand docs the task actually needs.
- **Progress Tracking**: Update aidlc-state.md with executed and skipped stages
- **Complete Audit Trail**: Log ALL user inputs and AI responses in audit.md with timestamps
  - **CRITICAL**: Capture user's COMPLETE RAW INPUT exactly as provided
  - **CRITICAL**: Never summarize or paraphrase user input in audit log
  - **CRITICAL**: Log every interaction, not just approvals
- **Enforce, don't instruct**: design rules become tool checks with canaries (Environment Setup)
- **Quality Focus**: Complex changes get full treatment, simple changes stay efficient
- **Content Validation**: Always validate content before file creation per content-validation.md rules
- **NO EMERGENT GATES**: Do NOT invent approval menus at non-gate stages. At a
  non-gate stage, present a brief completion note and continue.

## MANDATORY: Plan-Level Checkbox Enforcement

### MANDATORY RULES FOR PLAN EXECUTION
1. **NEVER complete any work without updating plan checkboxes**
2. **IMMEDIATELY after completing ANY step described in a plan file, mark that step [x]**
3. **This must happen in the SAME interaction where the work is completed**
4. **NO EXCEPTIONS**: Every plan step completion MUST be tracked with checkbox updates

### Two-Level Checkbox Tracking System
- **Plan-Level**: Track detailed execution progress within each stage
- **Stage-Level**: Track overall workflow progress in aidlc-state.md
- **Update immediately**: All progress updates in SAME interaction where work is completed

## Prompts Logging Requirements
- **MANDATORY**: Log EVERY user input (prompts, questions, responses) with timestamp in audit.md
- **MANDATORY**: Capture user's COMPLETE RAW INPUT exactly as provided (never summarize)
- **MANDATORY**: Log every approval prompt with timestamp before asking the user
- **MANDATORY**: Record every user response with timestamp after receiving it
- **CRITICAL**: ALWAYS append changes to EDIT audit.md file, NEVER use tools and commands that completely overwrite its contents
- **CRITICAL**: NEVER use file writing tools and commands that overwrite the entire contents of audit.md, as this causes duplication
- Use ISO 8601 format for timestamps (YYYY-MM-DDTHH:MM:SSZ)
- Include stage context for each entry

### Audit Log Format:
```markdown
## [Stage Name or Interaction Type]
**Timestamp**: [ISO timestamp]
**User Input**: "[Complete raw user input - never summarized]"
**AI Response**: "[AI's response or action taken]"
**Context**: [Stage, action, or decision made]

---
```

### Correct Tool Usage for audit.md

✅ CORRECT:

1. Read the audit.md file
2. Append/Edit the file to make changes

❌ WRONG:

1. Read the audit.md file
2. Completely overwrite the audit.md with the contents of what you read, plus the new changes you want to add to it

## Directory Structure

```text
<WORKSPACE-ROOT>/                   # ⚠️ APPLICATION CODE HERE
├── [project-specific structure]    # Varies by project (see code-generation.md)
│
├── aidlc-docs/                     # 📄 DOCUMENTATION ONLY (minimal-by-default)
│   ├── inception/                  # 🔵 INCEPTION PHASE
│   │   ├── requirements/           # requirements.md (always)
│   │   ├── plans/                  # execution-plan.md (always)
│   │   ├── reverse-engineering/    # brownfield only
│   │   ├── user-stories/           # only if User Stories ran
│   │   └── application-design/     # only if Application Design ran
│   ├── construction/               # 🟢 CONSTRUCTION PHASE
│   │   ├── environment/        # checks.json, environment.lock.json,
│   │   │                       # check-results.json, environment-summary.md, rule-log.md
│   │   ├── {unit-name}/
│   │   │   ├── design.md           # consolidated Unit Design — only if complex
│   │   │   └── code-summary.md     # markdown summary (always, per unit)
│   │   └── build-and-test/
│   │       └── build-and-test-summary.md   # single file (incl. judge scores)
│   ├── operations/                 # 🟡 OPERATIONS PHASE
│   │   └── operations-summary.md   # only if Operations ran
│   ├── aidlc-state.md
│   └── audit.md
│
│   # ❌ DO NOT create: construction/plans/, per-stage subfolders
│   #    (functional-design/ nfr-*/ infrastructure-design/), or split
│   #    build/unit/integration/performance instruction files.
```

**CRITICAL RULE**:
- Application code: Workspace root (NEVER in aidlc-docs/)
- Documentation: aidlc-docs/ only
- Project structure: See code-generation.md for patterns by project type
