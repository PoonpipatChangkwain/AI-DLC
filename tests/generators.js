// Reusable fast-check generators (PBT-07). Domain-aware: they produce valid
// PuzzleState / Move values that respect the puzzle's constraints rather than
// raw primitives. CommonJS (matches the UMD core).

"use strict";
const fc = require("fast-check");
const { CANDIDATE_MOVES, START, applyMove, isValidMove } = require("../src/rules.js");
const { legalMoves } = require("../src/solver.js");

/** Any structurally-valid state (counts 0..3, boat left/right). */
const arbValidState = fc.record({
  leftM: fc.integer({ min: 0, max: 3 }),
  leftC: fc.integer({ min: 0, max: 3 }),
  boat: fc.constantFrom("left", "right"),
});

/** A domain move (1..2 passengers). */
const arbMove = fc.constantFrom(...CANDIDATE_MOVES);

/** A state reachable from START via a sequence of legal+safe moves. Built
 *  deterministically from choice indices so it shrinks well. */
const arbReachableState = fc
  .array(fc.nat({ max: 4 }), { maxLength: 25 })
  .map((choices) => {
    let state = { ...START };
    for (const choice of choices) {
      const moves = legalMoves(state);
      if (moves.length === 0) break;
      state = applyMove(state, moves[choice % moves.length]);
    }
    return state;
  });

/** A reachable state paired with one of its VALID moves (not necessarily safe). */
const arbReachableStateWithValidMove = arbReachableState
  .map((state) => ({
    state,
    moves: CANDIDATE_MOVES.filter((mv) => isValidMove(state, mv)),
  }))
  .filter(({ moves }) => moves.length > 0)
  .chain(({ state, moves }) =>
    fc.constantFrom(...moves).map((move) => ({ state, move })),
  );

/** A sequence of choice indices for stateful walking via legalMoves. */
const arbChoiceSequence = fc.array(fc.nat({ max: 4 }), { maxLength: 30 });

module.exports = {
  arbValidState,
  arbMove,
  arbReachableState,
  arbReachableStateWithValidMove,
  arbChoiceSequence,
};
