# Dependency Map — [project]

> Copy to `aidlc-docs/inception/application-design/dependency-map.md`.
> **The user owns this file.** The agent drafts it; the user confirms or edits it through
> `dependency-map-questions.md`. Every row becomes an enforced rule with a canary at
> Environment Setup. Changing a row after that is a guardrail change (tighten freely,
> weaken only with the user's approval).

## 1. Granularity
- [ ] Layers only (domain / application / infrastructure / presentation)
- [ ] Layers + features (each feature is a module with a public interface)

## 2. Layers (dependencies point inward)

| Layer | Package / folder | May depend on |
|---|---|---|
| presentation | `src/<pkg>/presentation` | application, domain |
| infrastructure | `src/<pkg>/infrastructure` | application (ports), domain |
| application | `src/<pkg>/application` | domain |
| domain | `src/<pkg>/domain` | nothing in the project; no frameworks or I/O libraries |

## 3. Modules (features)

| Module | Owns (one line) | Public interface | May depend on | Must not depend on |
|---|---|---|---|---|
| billing | invoices and their status | `billing.api` | domain | matching, any infrastructure |
| matching | pairing payments to orders | `matching.api` | billing.api, domain | billing internals |

Rules that apply to every module:
- Other modules import only its **public interface**, never its internals.
- No cycles between modules.

## 4. Forbidden libraries per layer/module
| Where | Forbidden | Use instead |
|---|---|---|
| domain | fastapi, sqlalchemy, requests, httpx | ports in application/interfaces |

## 5. Invariants (must always be true)
| # | Invariant | Checked by (filled at Environment Setup) |
|---|---|---|
| I1 | A payment is matched to at most one order | TLA+ model + DB UNIQUE + integration test |

## 6. Current state (brownfield only)
- Current code map: `aidlc-docs/inception/reverse-engineering/code-map.html` (facts in `code-map.*.json`)
- Edges that break this map today (from running the contracts against current code):

| Edge | Decision | Note |
|---|---|---|
| `domain.x -> infrastructure.y` | [fix now / freeze and fix later] | frozen edges are listed as named exceptions in the contract; each one removed is progress |
