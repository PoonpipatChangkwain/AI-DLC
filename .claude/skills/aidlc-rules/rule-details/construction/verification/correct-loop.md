# Correct-Loop: turn repeated mistakes into rules

When the agent makes the same kind of mistake twice, a longer prompt is the wrong fix.
Make the mistake impossible or loud. Runs inside Build & Test (and whenever the user
corrects the same thing twice).

## Trigger

- The judge marks an issue `rule_candidate: true`, or
- the same issue kind appears in two judge iterations or two units, or
- the user corrects the same thing twice (check `audit.md`).

## Steps (in order)

1. **Stop the bleeding** — add the cheapest deterministic check that catches it:
   type/value object > import contract > lint rule (with a fix-it message) >
   AST architecture test > property/regression test > runtime assertion.
   Prose (a line in a rule file) only if none of these can express it.
2. **Add a canary** for the new rule in `checks.json` and run `aidlc-check --canary`.
   It must be CAUGHT.
3. **Pull the weeds** — fix every existing occurrence, so future agents have no bad
   example to copy. Delete comments that explained the workaround; the lint message is
   now the explanation.
4. **Re-lock** — `aidlc-check --lock` (tightening needs no approval), log the new rule
   and its reason in `audit.md`, add a row to the rules table in `environment-summary.md`.
5. **Prune prose** — if a rule file, `AGENTS.md`, or this skill said the same thing, delete
   that sentence: the tool now owns it.

## Record

Append to `aidlc-docs/construction/environment/rule-log.md`:

```markdown
## <date> <rule id>
- Mistake: <what kept happening, where>
- Rule: <tool + rule> · Check id: <id> · Canary: <name> (CAUGHT)
- Occurrences fixed: <n>
```
