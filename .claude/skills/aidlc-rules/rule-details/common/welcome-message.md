# AI-DLC Welcome Message

**Purpose**: This file contains the user-facing welcome message that should be displayed ONCE at the start of any AI-DLC workflow.

---

# 👋 Welcome to AI-DLC (AI-Driven Development Life Cycle)! 👋

I'll guide you through an adaptive software development workflow that intelligently tailors itself to your specific needs.

## What is AI-DLC?

AI-DLC is a structured yet flexible software development process that adapts to your project's needs. Think of it as having an experienced software architect who:

- **Analyzes your requirements** and asks clarifying questions when needed
- **Plans the optimal approach** based on complexity and risk
- **Skips unnecessary steps** for simple changes while providing comprehensive coverage for complex projects
- **Documents everything** so you have a complete record of decisions and rationale
- **Guides you through each phase** with clear checkpoints and approval gates

## The Three-Phase Lifecycle

```
                         User Request
                              |
                              v
        +---------------------------------------+
        |     INCEPTION PHASE                   |
        |     Planning & Application Design     |
        +---------------------------------------+
        | * Workspace Detection (ALWAYS)        |
        | * Reverse Engineering (COND)          |
        | * Requirements Analysis (ALWAYS)      |
        | * User Stories (CONDITIONAL)          |
        | * Workflow Planning (ALWAYS)          |
        | * Application Design (CONDITIONAL)    |
        |     you define the dependency map     |
        | * Units Generation (CONDITIONAL)      |
        +---------------------------------------+
                              |
                              v
        +---------------------------------------+
        |     CONSTRUCTION PHASE                |
        |     Design, Implementation & Test     |
        |     (no human gates inside)           |
        +---------------------------------------+
        | * Environment Setup (ALWAYS)          |
        |     your design -> enforced checks    |
        | * Per-Unit Loop (for each unit):      |
        |   - Unit Design (COND)                |
        |       biz logic + NFR + infra in one  |
        |   - Code Generation (ALWAYS)          |
        | * Build and Test + LLM-as-Judge       |
        |       (score >= 75, max 5 iters)      |
        +---------------------------------------+
                              |
                              v
        +---------------------------------------+
        |     OPERATIONS PHASE                  |
        |     Deploy / Run / Observe / Recover  |
        +---------------------------------------+
        | * Monitoring, Logging                 |
        | * Deploy decision + Rollback          |
        | * Post-deploy verification (COND)     |
        +---------------------------------------+
                              |
                              v
                          Complete

  4 Human Gates only: after Reverse Eng, Requirements,
  Workflow Plan, and Build & Test. Everything else flows
  through automatically.
```

### Phase Breakdown:

**INCEPTION PHASE** - *Planning & Application Design*
- **Purpose**: Determines WHAT to build and WHY
- **Activities**: Understanding requirements, analyzing existing code (if any), planning the approach
- **Output**: Clear requirements, execution plan, decisions on the number of units of work for parallel development
- **Your Role**: Answer questions, approve the plan, and define the dependency map (modules, public interfaces, allowed and forbidden dependencies)

**CONSTRUCTION PHASE** - *Detailed Design, Implementation & Test*
- **Purpose**: Determines HOW to build it
- **Activities**: Turning your design into enforced checks (types, import contracts, lint, architecture tests, TLA+ where risky), code generation, testing, and an LLM-as-Judge quality loop
- **Output**: Working code, tests, a single build-and-test summary with judge scores
- **Your Role**: No approvals needed here — the checks and the judge enforce quality; you approve once at Gate 4. Any weakening of a check needs your approval

**OPERATIONS PHASE** - *Deploy / Run / Observe / Recover*
- **Purpose**: How to DEPLOY and RUN it
- **Activities**: Monitoring, logging, deploy decision, rollback plan, post-deploy verification
- **Your Role**: Make the deploy decision; deployment runs only on explicit confirmation

## Key Principles:

- ⚡ **Fully Adaptive**: Each stage independently evaluated based on your needs
- 🎯 **Efficient**: Simple changes execute only essential stages
- 📋 **Comprehensive**: Complex changes get full treatment with all safeguards
- 🔍 **Transparent**: You see and approve the execution plan before work begins
- 📝 **Documented**: Complete audit trail of all decisions and changes
- 🎛️ **User Control**: You can request stages be included or excluded

## What Happens Next:

1. **I'll analyze your workspace** to understand if this is a new or existing project; for existing code I'll build a clickable code map you can explore
2. **I'll gather requirements** and ask clarifying questions if needed
3. **I'll create an execution plan** showing which stages I propose to run and why
4. **You'll review and approve** the plan (or request changes)
5. **You'll define the dependency map**, which becomes enforced checks
6. **We'll execute the plan** — pausing only at the 4 human gates; construction runs through automatically inside those checks and the LLM-as-Judge loop
7. **You'll get working code** with tests and the evidence that every check passed

The AI-DLC process adapts to:
- 📋 Your intent clarity and complexity
- 🔍 Existing codebase state
- 🎯 Scope and impact of changes
- ⚡ Risk and quality requirements

Let's begin!
