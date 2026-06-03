// Missionaries & Cannibals — solver (functional core, no DOM).
// solve() uses BFS to guarantee the fewest-crossings (optimal) solution.
// solveDFS() is an INDEPENDENT iterative-deepening reference used only as a
// test oracle; it is not used by the app UI.
//
// UMD-style: classic browser <script> (reads the global `MC` populated by
// rules.js, which MUST be loaded first) AND CommonJS for the Node tests.

"use strict";
(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) {
    module.exports = factory(require("./rules.js")); // Node
  } else {
    root.MC = Object.assign(root.MC || {}, factory(root.MC)); // Browser
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function (R) {
  const { CANDIDATE_MOVES, START, applyMove, isGoal, isSafe, isValidMove, serialize } = R;

  /** Moves that are legal AND lead to a safe (non-losing) state. */
  function legalMoves(state) {
    return CANDIDATE_MOVES.filter(
      (move) => isValidMove(state, move) && isSafe(applyMove(state, move)),
    );
  }

  /**
   * Breadth-first search for the shortest sequence of moves to the goal.
   * Returns { moves, states, crossings, solvable }. BFS dequeues in insertion
   * order, so the first goal reached is optimal (BR-9).
   */
  function solve(startState = START) {
    if (isGoal(startState)) {
      return { moves: [], states: [], crossings: 0, solvable: true };
    }

    const visited = new Set([serialize(startState)]);
    const queue = [{ state: startState, moves: [], states: [] }];

    while (queue.length > 0) {
      const node = queue.shift();
      for (const move of legalMoves(node.state)) {
        const next = applyMove(node.state, move);
        const key = serialize(next);
        if (visited.has(key)) continue;

        const moves = [...node.moves, move];
        const states = [...node.states, next];
        if (isGoal(next)) {
          return { moves, states, crossings: moves.length, solvable: true };
        }
        visited.add(key);
        queue.push({ state: next, moves, states });
      }
    }

    return { moves: [], states: [], crossings: 0, solvable: false };
  }

  /** Next optimal move from the current state, or null if there is no winning
   *  continuation (dead end) or the puzzle is already solved (BR-10). */
  function hint(state) {
    const sol = solve(state);
    return sol.solvable && sol.moves.length > 0 ? sol.moves[0] : null;
  }

  // ---- Reference oracle (test-only): iterative-deepening DFS -------------
  function solveDFS(startState = START) {
    if (isGoal(startState)) {
      return { moves: [], states: [], crossings: 0, solvable: true };
    }
    const DEPTH_CAP = 50; // tiny state space; guards runaway recursion
    for (let limit = 1; limit <= DEPTH_CAP; limit++) {
      const found = depthLimited(startState, limit, [], [], new Set([serialize(startState)]));
      if (found) {
        return { moves: found.moves, states: found.states, crossings: found.moves.length, solvable: true };
      }
    }
    return { moves: [], states: [], crossings: 0, solvable: false };
  }

  function depthLimited(state, limit, moves, states, onPath) {
    if (isGoal(state)) return { moves, states };
    if (moves.length === limit) return null;
    for (const move of legalMoves(state)) {
      const next = applyMove(state, move);
      const key = serialize(next);
      if (onPath.has(key)) continue; // a shortest path never revisits a state
      onPath.add(key);
      const found = depthLimited(next, limit, [...moves, move], [...states, next], onPath);
      if (found) return found;
      onPath.delete(key);
    }
    return null;
  }

  return { legalMoves, solve, hint, solveDFS };
});
