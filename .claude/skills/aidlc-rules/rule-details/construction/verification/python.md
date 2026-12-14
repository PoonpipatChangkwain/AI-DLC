# Python Verification Environment

Load this during Environment Setup (and when adding rules later) for Python projects.
Templates: `templates/verification/python/` (`checks.json`, `importlinter.ini`,
`pyproject-tools.toml`, `test_architecture.py`, `ci.yml`, `checks.t3-example.json`).
All templates were run end to end on a sample project; the pitfalls below came from that run.

---

## 1. Codebase shape (layer 1)

Default layout for a service (adapt names; keep the direction):

```text
src/<pkg>/
  domain/            # entities, value objects, pure rules. No I/O, no frameworks.
  application/       # use cases; interfaces/ holds Protocol ports owned by this layer
  infrastructure/    # adapters: DB, HTTP clients, file parsers. Implements ports.
  presentation/      # FastAPI routers, CLI, schemas
  main.py            # composition root: the only place adapters are wired to use cases
tests/{unit,integration,property,contract,regression,architecture}/
```

Dependency direction: `presentation | infrastructure -> application -> domain`.
Make illegal states unrepresentable instead of validating late:

- Money: `decimal.Decimal` everywhere; convert at the boundary with `Decimal(str(x))`.
- Statuses: `enum.Enum` / `Literal[...]`, never bare strings.
- External data: Pydantic models with `ConfigDict(extra="forbid", strict=True)`; the
  adapter returns domain types, never `dict`.
- Ports: `typing.Protocol` in `application/interfaces/`; use cases take ports in `__init__`.
- Frozen dataclasses for value objects; no module-level mutable state.

## 2. Static analysis and architecture contracts (layer 2)

| Concern | Tool | Check id | Notes |
|---|---|---|---|
| Format | `ruff format --check` | format | gate |
| Lint, complexity, banned APIs, security-lite | `ruff check` | lint | gate; `C90`, `PL`, `TID`, `S` enabled |
| Types | `mypy --strict` (or Pyright strict — pick ONE) | types | gate |
| Layer/import boundaries | import-linter | architecture | gate |
| Rules imports can't express | pytest + `ast` | architecture-tests | gate |
| Security patterns | Bandit (Semgrep optional) | security | not gate |

### import-linter contracts
- `layers` with `a | b` puts two modules on the same level (independent of each other).
  This is the main contract. One contract per boundary in `component-dependency.md`.
- `forbidden` for "this layer must not import that library" (needs
  `include_external_packages = True` to name third-party packages).
- `independence` means *no imports in either direction* between the listed modules —
  use it for sibling features/bounded contexts, **never** for layers that are meant to
  depend on each other.
- Import-linter sees static imports only; `importlib`/`__import__` bypass it — the AST
  architecture test bans those in domain.

**Pitfall (found in testing):** with a `src/` layout, import-linter fails with
"Could not find package" unless the package is importable. The template check sets
`"env": {"PYTHONPATH": "src"}` and runs it through `{python}` so the project venv is used.

### Banned APIs: put the fix in the message
`[tool.ruff.lint.flake8-tidy-imports.banned-api]` turns a recurring agent mistake into a
lint error whose message says what to do instead (`pickle` → JSON + Pydantic,
`datetime.utcnow` → `datetime.now(tz=UTC)`).

**Pitfall (caught by a canary):** ruff's banned-api cannot ban builtins such as
`float()`. The "money is never float" rule lives in `tests/architecture` as an AST check.
This is exactly why every rule needs a canary.

### Architecture tests (AST)
`test_architecture.py` covers what import contracts cannot: no I/O calls in domain,
no `float` in money layers, ports are `Protocol`s. Each assertion message is an
instruction to the agent. Add new ones through the correct-loop
(`construction/verification/correct-loop.md`), each with a canary.

## 3. Tests that catch logic bugs (layer 3)

- **Unit** (pytest): pure domain rules. Coverage is a hint, not a target —
  100 % coverage does not mean the rules are right.
- **Integration**: real adapters against real dependencies (Testcontainers for
  PostgreSQL/Redis) — mocks hide wiring bugs. Run through the composition root.
- **Property-based (Hypothesis)** for every core rule at T2+. Useful properties:

  | Property | Example assertion |
  |---|---|
  | Conservation | matched + unmatched amounts == input total |
  | Uniqueness | each payment id appears in at most one pair |
  | Validity | every pair has equal amounts and ids from the input |
  | Idempotency | importing the same file twice adds no rows |
  | Determinism | same input → same output (order-independent where specified) |
  | Round-trip | `parse(serialize(x)) == x` |

  Set `derandomize = true` in CI so failures reproduce. Generate money with
  `st.decimals(places=2, allow_nan=False, allow_infinity=False)`.
- **Robustness / fuzz**: for parsers of external input, `@given(st.text())` /
  `st.binary()` and assert only *expected* error types are raised — never `except Exception: pass`.
  Atheris (coverage-guided) is optional for high-risk parsers; run it as a time-boxed
  non-gate check.
- **Regression dataset**: `tests/regression/*.json` cases from real incidents or the
  business spec. **Expected results come from the spec or a human, never from the code
  under test.** Changing an expected result is a guardrail weakening.
- **Contract tests**: per external source, an adapter test that maps a recorded
  payload to the canonical model; Schemathesis against the FastAPI OpenAPI schema at T2+.
- **Mutation testing** (opt-in): `mutmut` on the core domain package to find tests that
  pass whatever the code does. Run as a non-gate, time-boxed check; record the score
  and surviving mutants in the summary. (Not part of the tested template — configure
  per project and confirm it runs before adding it to `checks.json`.)

## 4. Formal methods (layer 4) — T3 only
See `construction/verification/formal-methods.md`. For Python the model is TLA+
(run by Java `tla2tools.jar`); the invariants are then enforced in PostgreSQL
(`UNIQUE`, `CHECK`, `SELECT ... FOR UPDATE`, idempotency keys) and proven by an
integration test that races two workers.

## 5. Runtime checks (layer 5)

- HTTP: `fastapi.testclient.TestClient` in tests; plus a smoke check that starts the
  real server (`uvicorn`) and hits `/health` and one real flow.
- Browser: Playwright for Python for UI flows; save screenshots/traces as evidence.
- Observability: structured logs with a correlation id, no secrets or personal data in
  logs; assertions for invariants that must hold at runtime (raise, don't log-and-continue).

## 6. `checks.json` for Python

`templates/verification/python/checks.json` is the T1/T2 base. `checks.t3-example.json`
adds TLA+ (a positive model and a negative control with `expect_fail`). Canaries in the
template: domain imports infrastructure, float used for money, I/O inside domain,
`pickle` import. Replace the package name `reconcile` everywhere.

## 7. Install

```bash
python -m venv .venv && . .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install ruff mypy import-linter bandit pytest hypothesis   # + pytest-cov testcontainers as needed
```

Prefer adding them to `[project.optional-dependencies].dev` (template) so CI installs
the same set. Pin versions in a lock file for reproducible results.
