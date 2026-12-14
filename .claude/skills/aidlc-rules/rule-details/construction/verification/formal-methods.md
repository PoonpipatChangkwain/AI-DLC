# Formal Methods: TLA+ and Lean (T3, or on request)

Formal methods check the **design** of the risky part, not the whole program. Use them
where tests are weakest: interleavings, retries, partial failures, state machines whose
bad states are rare. Templates: `templates/verification/formal/` (tested with TLC 1.8).

## When to use (decide at Workflow Planning; list in the execution plan)

Use **TLA+** when any of these is true:
- two or more workers, requests, or devices can act on the same record concurrently
- a "check, then act" flow (read balance → write; find unmatched → match; claim job → run)
- retries, at-least-once delivery, idempotency, or out-of-order messages
- a multi-step state machine (order lifecycle, payment, sync, notification fan-out)
- an invariant whose violation costs money or data (double payment, lost update)

Use **Lean** only when the user asks, or a small pure algorithm is critical and its
property is mathematical (e.g. allocation never exceeds total). It costs far more than
TLA+ or tests; for pure functions, start with regression tests from the spec.

## TLA+ workflow

1. **Name the invariants in plain words** in `environment-summary.md`
   ("a payment is matched to at most one order").
2. **Model the steps the code really takes.** The classic mistake is to model the whole
   operation as one atomic step — then the model cannot show the race. If the code
   reads and later writes, the model has a `Check` step and a separate `Save` step.
3. **Add a switch for the fix** (e.g. `CONSTANT AtomicSave`) that models the enforcing
   mechanism (a database `UNIQUE` constraint re-checked at insert time, a row lock, an
   idempotency key).
4. **Two checks in `checks.json`:**
   - the real model (`AtomicSave = TRUE`) → must pass
   - a **negative control** (`AtomicSave = FALSE`) with `"expect_fail": true` → must
     FAIL. This proves the model is able to find the bug. A model that cannot fail
     proves nothing.
5. **Keep the model small**: 2 workers, 1–2 payments, 2 orders finds almost all
   interleaving bugs in seconds. Note the bounds in the summary.
6. **Map every invariant to code and a test** (the model checks the design, not the
   Python/TS):

   | Invariant | Enforcing mechanism in code | Integration test |
   |---|---|---|
   | PaymentUnique | `UNIQUE(payment_id)` on `payment_matches`; insert inside a transaction; on conflict treat as already matched | two concurrent workers match the same payment; exactly one row exists |
   | OrderUnique | `UNIQUE(order_id)` on `payment_matches` | same, swapping roles |

   An invariant with no enforcing mechanism, or no test, is a gap — list it.

### Tested example (`templates/verification/formal/ReconcileWorkers.tla`)

With `AtomicSave = FALSE`, TLC finds the double match in 5 states:
`Check(w1,p1,o1) → Check(w2,p1,o2) → Save(w1) → Save(w2)` → `matched = {<<p1,o1>>, <<p1,o2>>}`
(exit code 12). With `AtomicSave = TRUE`: "No error has been found" (exit 0).
A single-step `Match` action (both checks and the write in one step) passes even
without any fix, which is why step 2 above matters.

### Running TLC

```bash
# once: download tla2tools.jar (https://github.com/tlaplus/tlaplus/releases) to tools/
java -XX:+UseParallelGC -cp tools/tla2tools.jar tlc2.TLC -noGenerateSpecTE \
     -workers auto -metadir /tmp/aidlc-tlc -config specs/Model.cfg specs/Model.tla
```

- `-noGenerateSpecTE` is required: without it TLC writes `*_TTrace_*.tla/.bin` files
  next to the spec on every violation, which pollutes guarded paths (found in testing).
- `-metadir` (use `{tmp}/aidlc-tlc` in `checks.json`) keeps the `states/` folder out of the repo.
- Exit 0 = no error; non-zero = violation, deadlock, or parse error. Set
  `CHECK_DEADLOCK FALSE` in the `.cfg` for models that legitimately stop.
- Add `tools` to `fingerprint_exclude`; add `specs/` to `guarded_paths`.
- CI needs Java 11+ and the jar (download step, pinned version).

## Lean workflow (opt-in)

1. State the property precisely in the summary (sets, functions, the theorem).
2. Formalize the *specification* (not the Python) in Lean 4 under `proofs/`; prove it.
3. Use the Lean definition as a reference model: derive cases from it and, in a
   regression test, compare the implementation's result to the reference.
4. Be explicit in the summary: this proves the specification and tests the
   implementation against it; it does not prove the implementation (that needs a
   refinement proof).
5. Check: `lake build` in `proofs/` (gate: false). Guard `proofs/`.

## What the judge checks

- Every T3 trigger in the design has a model, or a written reason it does not.
- Each model has a passing check and a failing negative control.
- Each invariant has an enforcing mechanism in code and an integration test.
