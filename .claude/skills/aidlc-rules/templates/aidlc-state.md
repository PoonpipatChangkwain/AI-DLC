# AI-DLC State Tracking

> Copy this file to `aidlc-docs/aidlc-state.md` at the start of a project and
> update it every interaction. This is the single source of truth for resuming
> work (see `rule-details/common/session-continuity.md`).

## Project Information
- **Project Name**: [name]
- **Project Type**: [Greenfield / Brownfield]
- **Start Date**: [ISO-8601 timestamp]
- **Current Phase**: [INCEPTION / CONSTRUCTION / OPERATIONS]
- **Current Stage**: [Stage Name]

## Workspace State
- **Existing Code**: [Yes / No]
- **Reverse Engineering Needed**: [Yes / No]
- **Workspace Root**: [absolute path]

## Stage Progress
| Stage | Status | Gate | Timestamp |
|---|---|---|---|
| Workspace Detection | [PENDING / IN_PROGRESS / COMPLETE / SKIPPED] | — | [ISO-8601] |
| Reverse Engineering | [...] | Gate 1 | [...] |
| Requirements Analysis | [...] | Gate 2 | [...] |
| User Stories | [...] | — | [...] |
| Workflow Planning | [...] | Gate 3 | [...] |
| Application Design | [...] | — | [...] |
| Units Generation | [...] | — | [...] |
| Environment Setup | [... / SKIPPED only if approved at Gate 3] | — | [...] |
| Build and Test (LLM-as-Judge) | [... / ESCALATED] | Gate 4 | [...] |
| Operations | [...] | — | [...] |

## Extension Configuration
> Set during Requirements Analysis. Enabled extensions are blocking constraints.
| Extension | Enabled | Opted-in At |
|---|---|---|
| Security Baseline | [YES / NO] | [stage] |
| Property-based Testing | [YES / NO] | [stage] |

## Verification
- **Tier**: [T0–T3]
- **Lock**: [locked_at]

## Unit Progress
| Unit | Unit Design | Code Gen | Judge Score | Status |
|---|---|---|---|---|
| [unit-name] | [COMPLETE / SKIPPED / -] | [...] | [N/100 / -] | [DONE / IN_PROGRESS / -] |
