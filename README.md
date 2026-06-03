# Missionaries & Cannibals Puzzle

A small, client-side web app to **play** and **solve** the classic Missionaries &
Cannibals river-crossing puzzle. Plain HTML + CSS + JavaScript (classic scripts, no
ES modules) — no build step, no backend.

## The puzzle
Three missionaries and three cannibals must cross a river. The boat carries **1 or
2** people and **cannot cross empty**. On **either** bank, if missionaries are
present they must **not be outnumbered** by cannibals — otherwise you lose.
The fewest-crossings solution takes **11 trips**.

## Run the app
No build, no server needed — **just double-click `index.html`** (it works from the
`file://` scheme because it uses plain classic scripts, not ES modules).

If you prefer, you can also serve it statically:
```bash
python -m http.server 8000   # then visit http://localhost:8000
```

### How to play
- Pick how many missionaries/cannibals board the boat, then **Cross river**.
- Illegal moves are rejected; a losing position ends the game.
- **Hint** suggests the next optimal move. **Solve** lists the full optimal
  solution from the current position. **Reset** starts over.

## Run the tests
Tests use Node's built-in test runner plus [fast-check](https://github.com/dubzzz/fast-check)
for property-based testing.

```bash
npm install
npm test
```

The suite includes both example-based tests and property-based tests:
- round-trip (state serialization), conservation/bounds invariants,
- solution verification (every produced solution is legal, safe, and reaches the goal),
- an oracle check (BFS vs. an independent iterative-deepening solver agree on the
  optimal length), the fixed 11-crossing optimum, and stateful play invariants.

## Project layout
```
index.html            # entry point (loads the 3 classic scripts in order)
src/rules.js          # pure puzzle rules (no DOM) — UMD: browser global + CommonJS
src/solver.js         # BFS optimal solver + hint (+ test-only oracle)
src/ui.js             # DOM controller (classic script)
styles/styles.css
tests/                # node --test + fast-check (CommonJS)
```

> Note: the core files are written in a small UMD style so the **browser** loads
> them as classic scripts (double-click friendly) while **Node** loads them as
> CommonJS for the test suite — one source of truth, no build step.
