# Execution Plan — Missionaries & Cannibals Puzzle Solver

## Detailed Analysis Summary

### Change Impact Assessment
- **User-facing changes**: Yes — entire app is a new user-facing puzzle UI
- **Structural changes**: Yes — new (greenfield) codebase, but a single cohesive component
- **Data model changes**: Yes — a new in-memory puzzle-state model (no persistence)
- **API changes**: No — client-side only, no APIs or contracts
- **NFR impact**: Yes — client-side-only / no-build constraint, plus mandatory Property-Based Testing

### Risk Assessment
- **Risk Level**: Low
- **Rollback Complexity**: Easy (self-contained static files, version-controlled)
- **Testing Complexity**: Moderate — solver correctness must be proven (PBT enabled, full)

## Workflow Visualization

### Mermaid Diagram

```mermaid
flowchart TD
    Start(["User Request"])

    subgraph INCEPTION["🔵 INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>SKIP</b>"]
        WP["Workflow Planning<br/><b>COMPLETED</b>"]
        AD["Application Design<br/><b>SKIP</b>"]
        UG["Units Generation<br/><b>SKIP</b>"]
    end

    subgraph CONSTRUCTION["🟢 CONSTRUCTION PHASE"]
        FD["Functional Design<br/><b>EXECUTE</b>"]
        NFRA["NFR Requirements<br/><b>EXECUTE</b>"]
        NFRD["NFR Design<br/><b>EXECUTE</b>"]
        ID["Infrastructure Design<br/><b>SKIP</b>"]
        CG["Code Generation<br/><b>EXECUTE</b>"]
        BT["Build and Test<br/><b>EXECUTE</b>"]
    end

    subgraph OPERATIONS["🟡 OPERATIONS PHASE"]
        OPS["Operations<br/><b>PLACEHOLDER</b>"]
    end

    Start --> WD --> RA --> US --> WP --> AD --> UG --> FD --> NFRA --> NFRD --> ID --> CG --> BT --> OPS --> End(["Complete"])

    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRA fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style US fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style AD fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style UG fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style ID fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style OPS fill:#FFF59D,stroke:#F9A825,stroke-width:2px,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

### Text Alternative

```
🔵 INCEPTION PHASE
- Workspace Detection ....... COMPLETED
- Reverse Engineering ....... SKIPPED (greenfield)
- Requirements Analysis ..... COMPLETED
- User Stories .............. SKIP
- Workflow Planning ......... COMPLETED (this document)
- Application Design ........ SKIP
- Units Generation .......... SKIP

🟢 CONSTRUCTION PHASE  (single unit: "mc-puzzle-app")
- Functional Design ......... EXECUTE
- NFR Requirements .......... EXECUTE
- NFR Design ................ EXECUTE
- Infrastructure Design ..... SKIP
- Code Generation ........... EXECUTE (always)
- Build and Test ............ EXECUTE (always)

🟡 OPERATIONS PHASE
- Operations ................ PLACEHOLDER
```

## Phases to Execute

### 🔵 INCEPTION PHASE
- [x] Workspace Detection (COMPLETED)
- [x] Reverse Engineering (SKIPPED — greenfield, no existing code)
- [x] Requirements Analysis (COMPLETED)
- [x] User Stories (SKIPPED — approved by user)
- [x] Workflow Planning (IN PROGRESS → COMPLETED)
- [ ] Application Design — **SKIP**
  - **Rationale**: The app is one small, cohesive component. Component/module boundaries and method signatures are trivial and will be defined directly in Functional Design, avoiding redundant documentation (aligns with the user's simplicity/speed priority, NFR-3).
- [ ] Units Generation — **SKIP**
  - **Rationale**: A single unit of work; no decomposition into multiple services/modules is needed. The whole app is treated as one unit (`mc-puzzle-app`).

### 🟢 CONSTRUCTION PHASE  (unit: `mc-puzzle-app`)
- [ ] Functional Design — **EXECUTE**
  - **Rationale**: There is a real data model (puzzle state), business rules (boat capacity, "missionaries not outnumbered"), and an algorithm (BFS shortest-path solver). PBT-01 also requires identifying testable properties during this stage.
- [ ] NFR Requirements — **EXECUTE** (minimal)
  - **Rationale**: Capture the client-side/no-build tech-stack decisions and — required by PBT-09 — record the property-based testing framework selection (**fast-check**).
- [ ] NFR Design — **EXECUTE** (minimal)
  - **Rationale**: NFR Requirements executes, so document how the no-build static structure and the PBT approach are realized.
- [ ] Infrastructure Design — **SKIP**
  - **Rationale**: No backend, no cloud resources, no deployment infrastructure. Client-side only (NFR-1).
- [ ] Code Generation — **EXECUTE** (ALWAYS)
  - **Rationale**: Implementation planning and code generation for the app + tests.
- [ ] Build and Test — **EXECUTE** (ALWAYS)
  - **Rationale**: Test execution instructions including PBT with seed logging (PBT-08).

### 🟡 OPERATIONS PHASE
- [ ] Operations — **PLACEHOLDER**

## Estimated Timeline
- **Total stages to actively execute**: 5 (Functional Design, NFR Requirements, NFR Design, Code Generation, Build & Test)
- **Estimated effort**: Small — a focused single-session build for a self-contained app.

## Success Criteria
- **Primary Goal**: A runnable, client-side Missionaries & Cannibals web app with manual play, validation, win/loss detection, and an on-demand optimal (11-crossing) solver + hint, shown as a text step list.
- **Key Deliverables**: `index.html`, CSS, JS modules (puzzle model, solver, UI controller), and a test suite (example-based + property-based via fast-check).
- **Quality Gates**: All tests pass, including the PBT oracle test asserting the optimal solution length and the invariant tests for move legality.
