# Audit Log Entry Template

> The audit trail lives at `aidlc-docs/audit.md`. **APPEND** one block like the
> one below for EVERY interaction. Rules (from core-workflow.md):
>
> - Capture the user's **COMPLETE RAW INPUT** exactly — never summarize or paraphrase.
> - Log **every** interaction, not just approvals.
> - **APPEND only** — never overwrite the whole file (that causes duplication).
> - Use ISO-8601 timestamps (`YYYY-MM-DDTHH:MM:SSZ`).

```markdown
## [Stage Name or Interaction Type]
**Timestamp**: [ISO-8601 timestamp]
**User Input**: "[Complete raw user input — never summarized]"
**AI Response**: "[AI's response or action taken]"
**Context**: [Stage, action, or decision made]

---
```

## Example

```markdown
## Requirements Analysis — Approval
**Timestamp**: 2026-06-01T10:05:33Z
**User Input**: "looks good, but use postgres not mysql. go ahead"
**AI Response**: "Updated requirements.md DB choice to PostgreSQL; proceeding to Workflow Planning."
**Context**: Requirements Analysis gate approved with one change.

---
```
