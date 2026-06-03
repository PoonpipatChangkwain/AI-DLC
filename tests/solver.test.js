// Tests for src/solver.js — example-based + property-based (separated per PBT-10).
// CommonJS.

"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fc = require("fast-check");

const { START, applyMove, isGoal, isSafe, isValidMove } = require("../src/rules.js");
const { solve, solveDFS, hint, legalMoves } = require("../src/solver.js");
const { arbReachableState, arbChoiceSequence } = require("./generators.js");

const OPTIMAL_CROSSINGS = 11; // known optimum for the standard 3/3 puzzle

/** Replay a solution from `start` and assert every step is legal, every
 *  intermediate state safe, and the final state is the goal. */
function verifySolution(start, sol) {
  let state = start;
  for (let i = 0; i < sol.moves.length; i++) {
    assert.ok(isValidMove(state, sol.moves[i]), `move ${i} must be legal`);
    state = applyMove(state, sol.moves[i]);
    assert.deepEqual(state, sol.states[i], `states[${i}] must match replay`);
    assert.ok(isSafe(state), `intermediate state ${i} must be safe`);
  }
  assert.ok(isGoal(state), "solution must end at the goal");
}

// --------------------------------------------------------------------------
// Example-based tests
// --------------------------------------------------------------------------

test("[example P5] solve(START) finds the optimal 11-crossing solution", () => {
  const sol = solve(START);
  assert.equal(sol.solvable, true);
  assert.equal(sol.crossings, OPTIMAL_CROSSINGS);
  verifySolution(START, sol);
});

test("[example] hint(START) returns the first move of the optimal solution", () => {
  const sol = solve(START);
  assert.deepEqual(hint(START), sol.moves[0]);
});

test("[example] hint returns null when already at the goal", () => {
  assert.equal(hint({ leftM: 0, leftC: 0, boat: "right" }), null);
});

test("[example] solveDFS oracle also yields 11 crossings", () => {
  const sol = solveDFS(START);
  assert.equal(sol.solvable, true);
  assert.equal(sol.crossings, OPTIMAL_CROSSINGS);
  verifySolution(START, sol);
});

// --------------------------------------------------------------------------
// Property-based tests
// --------------------------------------------------------------------------

test("[property P1] every solution produced by solve is legal, safe, and reaches the goal", () => {
  fc.assert(
    fc.property(arbReachableState, (start) => {
      const sol = solve(start);
      assert.equal(sol.solvable, true, "reachable states are always solvable");
      assert.equal(sol.moves.length, sol.states.length);
      verifySolution(start, sol);
    }),
  );
});

test("[property P4] solve agrees with the independent solveDFS oracle on optimal length", () => {
  fc.assert(
    fc.property(arbReachableState, (start) => {
      const bfs = solve(start);
      const dfs = solveDFS(start);
      assert.equal(bfs.solvable, dfs.solvable);
      assert.equal(bfs.crossings, dfs.crossings, "both must find the shortest length");
    }),
  );
});

test("[property P7] stateful play via legal+safe moves preserves safety and bounds", () => {
  fc.assert(
    fc.property(arbChoiceSequence, (choices) => {
      let state = { ...START };
      for (const choice of choices) {
        const moves = legalMoves(state);
        if (moves.length === 0) break;
        state = applyMove(state, moves[choice % moves.length]);
        assert.ok(isSafe(state), "state must remain safe");
        assert.ok(state.leftM >= 0 && state.leftM <= 3);
        assert.ok(state.leftC >= 0 && state.leftC <= 3);
      }
    }),
  );
});
