# AI-DLC Adaptive Workflow Overview

**Purpose**: Technical reference for AI model and developers to understand complete workflow structure.

**Note**: Similar content exists in welcome-message.md (user welcome message) and README.md (documentation). This duplication is INTENTIONAL - each file serves a different purpose:
- **This file**: Detailed technical reference with Mermaid diagram for AI model context loading
- **welcome-message.md**: User-facing welcome message with ASCII diagram
- **README.md**: Human-readable documentation for repository

## The Three-Phase Lifecycle:
• **INCEPTION PHASE**: Planning and architecture (Workspace Detection + conditional phases + Workflow Planning)
• **CONSTRUCTION PHASE**: Design, implementation, build and test (per-unit Unit Design + Code Generation + Build & Test with LLM-as-Judge)
• **OPERATIONS PHASE**: Real deploy/run/observe/recover phase (monitoring, logging, deploy decision, rollback, verification)

## The Adaptive Workflow:
• **Workspace Detection** (always) → **Reverse Engineering** (brownfield only) → **Requirements Analysis** (always, adaptive depth, incl. 5-Why root) → **Conditional Phases** (as needed) → **Workflow Planning** (always, incl. verification tier) → **Environment Setup** (always) → **Unit Design** (per-unit, conditional) → **Code Generation** (always, per-unit) → **Build and Test** (always, LLM-as-Judge) → **Operations** (conditional)

## Exactly 4 Human Gates:
The workflow pauses for approval at EXACTLY four points; every other stage auto-proceeds.
• **Gate 1** — after Reverse Engineering (brownfield only)
• **Gate 2** — after Requirements Analysis (confirm root requirement)
• **Gate 3** — after Workflow Planning (approve the execution plan)
• **Gate 4** — after Build & Test (LLM-as-Judge passed) before Operations/deploy
Construction quality is enforced by the **LLM-as-Judge loop** (score ≥ 75, max 5
iterations), not by per-stage approval menus.

## How It Works:
• **AI analyzes** your request, workspace, and complexity to determine which stages are needed
• **These stages always execute**: Workspace Detection, Requirements Analysis (adaptive depth), Workflow Planning, Code Generation (per-unit), Build and Test
• **All other stages are conditional**: Reverse Engineering, User Stories, Application Design, Units Generation, Unit Design (per-unit, consolidated business-logic + NFR + infra), Operations
• **No fixed sequences**: Stages execute in the order that makes sense for your specific task

## Your Team's Role:
• **Answer questions** in dedicated question files using [Answer]: tags with letter choices (A, B, C, D, …)
• **"Other" always available**: describe a custom response if the provided options don't match
• **Approve at the 4 gates**; non-gate stages flow through automatically
• **Collectively decide** on architectural approach when needed

## AI-DLC Three-Phase Workflow:

```mermaid
flowchart TD
    Start(["User Request"])
    
    subgraph INCEPTION["🔵 INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>ALWAYS</b>"]
        RE["Reverse Engineering<br/><b>CONDITIONAL</b>"]
        RA["Requirements Analysis<br/><b>ALWAYS</b>"]
        Stories["User Stories<br/><b>CONDITIONAL</b>"]
        WP["Workflow Planning<br/><b>ALWAYS</b>"]
        AppDesign["Application Design<br/><b>CONDITIONAL</b>"]
        UnitsG["Units Generation<br/><b>CONDITIONAL</b>"]
    end
    
    subgraph CONSTRUCTION["🟢 CONSTRUCTION PHASE (no human gates inside)"]
        UD["Unit Design<br/>(biz+NFR+infra)<br/><b>CONDITIONAL</b>"]
        CG["Code Generation<br/><b>ALWAYS</b>"]
        BT["Build and Test<br/>+ LLM-as-Judge<br/><b>ALWAYS</b>"]
    end
    
    subgraph OPERATIONS["🟡 OPERATIONS PHASE"]
        OPS["Operations<br/>deploy/monitor/rollback<br/><b>CONDITIONAL</b>"]
    end
    
    Start --> WD
    WD -.-> RE
    WD --> RA
    RE --> RA
    
    RA -.-> Stories
    RA --> WP
    Stories --> WP
    
    WP -.-> AppDesign
    WP -.-> UnitsG
    AppDesign -.-> UnitsG
    UnitsG --> UD
    
    WP --> CG
    UD --> CG
    CG -.->|Next Unit| UD
    CG --> BT
    BT -->|Judge ≥75| OPS
    OPS --> End(["Complete"])
    
    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff

    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style OPS fill:#FBC02D,stroke:#F57F17,stroke-width:3px,color:#000
    style RE fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style Stories fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style AppDesign fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000

    style UnitsG fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style UD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style INCEPTION fill:#BBDEFB,stroke:#1565C0,stroke-width:3px, color:#000
    style CONSTRUCTION fill:#C8E6C9,stroke:#2E7D32,stroke-width:3px, color:#000
    style OPERATIONS fill:#FFF59D,stroke:#F57F17,stroke-width:3px, color:#000
    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    
    linkStyle default stroke:#333,stroke-width:2px
```

**Stage Descriptions:**

**🔵 INCEPTION PHASE** - Planning and Architecture
- Workspace Detection: Analyze workspace state and project type (ALWAYS)
- Reverse Engineering: Analyze existing codebase (CONDITIONAL - Brownfield only)
- Requirements Analysis: Gather and validate requirements (ALWAYS - Adaptive depth)
- User Stories: Create user stories and personas (CONDITIONAL)
- Workflow Planning: Create execution plan (ALWAYS)
- Application Design: High-level component identification and service layer design (CONDITIONAL)
- Units Generation: Decompose into units of work (CONDITIONAL)

**🟢 CONSTRUCTION PHASE** - Design, Implementation, Build and Test (no human gates inside)
- Unit Design: Consolidated business-logic + NFR + infrastructure design in ONE design.md (CONDITIONAL, per-unit)
- Code Generation: Generate code + tests, with an NFR self-check; auto-proceeds (ALWAYS, per-unit)
- Build and Test: Build, test, and run the LLM-as-Judge loop (score ≥ 75, max 5 iterations) → Gate 4 (ALWAYS)

**🟡 OPERATIONS PHASE** - Deploy, run, observe, recover
- Operations: Monitoring, logging, deploy decision, rollback, post-deploy verification (CONDITIONAL)

**Key Principles:**
- Phases execute only when they add value
- Exactly 4 human gates; non-gate stages auto-proceed
- Construction quality enforced by the LLM-as-Judge loop, not per-stage approval
- Minimal documentation by default — write only the docs the task needs
- INCEPTION focuses on "what" and "why" (incl. 5-Why root requirement)
- CONSTRUCTION focuses on "how" plus build/test
- OPERATIONS handles deploy/run/observe/recover
- Simple changes may skip conditional stages; complex changes get full treatment