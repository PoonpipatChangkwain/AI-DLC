# Operations (real phase)

**Purpose**: Deploy, run, observe, and recover the system.

**Output**: ONE file — `aidlc-docs/operations/operations-summary.md`.

**Gate policy**: Operations is reached only after Gate 4. The single human decision
here is the **deploy decision**, asked via a question file. Do not add new gates.

**Adaptive depth**: scale to the project. A local single-page HTML app needs only a
"how to run it" note and can skip monitoring/rollback. A production service needs the
full treatment. Include only sections that apply.

---

## Step 1: Deploy decision (question file)
Create `aidlc-docs/operations/deploy-decision-questions.md`:

```markdown
## Deployment
A) Deploy now
B) Save artifacts only (no deploy)
X) Other

[Answer]:

## Deploy target (if A)
A) Cloud (AWS/GCP/Azure)   B) On-prem   C) PaaS (Railway/Render/Fly)   D) Hybrid   X) Other

[Answer]:
```

Deployment is an outward-facing action — **confirm before executing it** and only run
it on explicit "deploy now". If the answer is "save artifacts only", produce the plan
and stop.

## Step 2: operations-summary.md (include only applicable sections)

```markdown
# Operations Summary — {project}

## Run / Deploy
- How to run locally: [command or "open index.html"]
- Deploy target & steps: [... or N/A]

## Monitoring            (production-ish only)
- Infra: CPU >80% 5m, Memory >85%, Disk/Network
- App: request rate, error rate >1%, P95/P99 vs NFR
- Business: active users, key transactions

## Logging               (if a running service)
- App logs (JSON, 30d), Access (90d), Audit (1y), Security (1y)
- Structured fields: timestamp, level, service, trace_id, action, duration_ms, status

## Deployment pipeline   (if deploying)
- build → test → (human approval for prod) → deploy → verify
- Snapshot DB before migrate; have a down-migration ready

## Rollback              (if deploying)
- Triggers: error rate >5% in 10m, P95 >2x baseline, health fail 3x
- Steps: switch traffic to previous (blue-green) → smoke test → incident note

## Post-deploy verification
- 0–5m: health 200, error <0.1%, latency in NFR
- 5–30m: key flows ok, connections stable, no leak
- 1–24h: audit logs correct, jobs running, integrations alive
```

## Step 3: Update state & audit
Mark Operations complete in `aidlc-state.md`; log all input in `audit.md`.

## Step 4: Close out
Present a brief summary. If deployed, report verification results plainly (including
any failures). If only planning, state that artifacts are saved and deployment was
deferred at the user's request.
