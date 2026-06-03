# Unit Test Execution

## Run Unit Tests

### 1. Execute All Unit Tests
```bash
npm install   # first time only
npm test      # runs: node --test
```

### 2. Review Test Results
- **Expected**: **18 tests pass, 0 failures**.
- **Breakdown**:
  - `tests/rules.test.js` — 8 example-based + 3 property-based
  - `tests/solver.test.js` — 4 example-based + 3 property-based
- **Coverage**: The pure core (`src/rules.js`, `src/solver.js`) is fully exercised
  by example + property tests. The DOM shell (`src/ui.js`) is validated via the
  manual E2E checklist (see integration-test-instructions.md), not unit tests.

### 3. Property-Based Testing (PBT) notes
- Tests labelled `[property ...]` use **fast-check**. Example-based tests are
  labelled `[example ...]` and are kept distinct (PBT-10).
- **Reproducibility (PBT-08)**: on any property failure, fast-check prints the
  **seed** and the **shrunk minimal counterexample**. To replay a specific seed:
  ```bash
  # fast-check honors the FC seed via the test, or set it inline:
  node --test
  ```
  The seed appears in the failure output (e.g. `Property failed ... seed=1234567`).
  Re-run reproduces it; copy the seed into the failing `fc.assert(..., { seed })`
  call to debug locally.

### 4. Fix Failing Tests
If tests fail:
1. Read the `node --test` output (TAP) — note the failing test name and assertion.
2. For property failures, use the printed seed + shrunk counterexample to reproduce.
3. Fix the code in `src/`.
4. Re-run `npm test` until all pass.
