// Missionaries & Cannibals — pure domain rules.
// Functional core: no DOM, no I/O, no mutation of inputs. Deterministic.
//
// UMD-style: works as a classic browser <script> (populates a global `MC`
// object, so it loads over file:// with no build step) AND as a CommonJS
// module for the Node test suite.

"use strict";
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api; // Node (CommonJS, for tests)
  } else {
    root.MC = Object.assign(root.MC || {}, api); // Browser global
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  const TOTAL_MISSIONARIES = 3;
  const TOTAL_CANNIBALS = 3;
  const BOAT_CAPACITY = 2;

  /** Starting state: everyone + boat on the left bank. */
  const START = Object.freeze({ leftM: 3, leftC: 3, boat: "left" });

  /** Goal state: everyone on the right bank, boat on the right. */
  const GOAL = Object.freeze({ leftM: 0, leftC: 0, boat: "right" });

  /** All candidate passenger combinations carrying 1..2 people. */
  const CANDIDATE_MOVES = Object.freeze([
    Object.freeze({ m: 1, c: 0 }),
    Object.freeze({ m: 2, c: 0 }),
    Object.freeze({ m: 0, c: 1 }),
    Object.freeze({ m: 0, c: 2 }),
    Object.freeze({ m: 1, c: 1 }),
  ]);

  /** Derive both banks' counts from a state (right bank is implied). */
  function bankCounts(state) {
    return {
      leftM: state.leftM,
      leftC: state.leftC,
      rightM: TOTAL_MISSIONARIES - state.leftM,
      rightC: TOTAL_CANNIBALS - state.leftC,
    };
  }

  /** BR-4: on each bank, missionaries must not be outnumbered by cannibals. */
  function isSafe(state) {
    const { leftM, leftC, rightM, rightC } = bankCounts(state);
    const safeBank = (m, c) => m === 0 || m >= c;
    return safeBank(leftM, leftC) && safeBank(rightM, rightC);
  }

  /** BR-6: win condition. */
  function isGoal(state) {
    return state.leftM === 0 && state.leftC === 0 && state.boat === "right";
  }

  /** BR-1..BR-3: is this move even attemptable from this state? */
  function isValidMove(state, move) {
    const { m, c } = move;
    if (!Number.isInteger(m) || !Number.isInteger(c)) return false;
    if (m < 0 || c < 0) return false;
    const total = m + c;
    if (total < 1 || total > BOAT_CAPACITY) return false; // BR-1 + BR-2

    // BR-3: passengers must come from the bank the boat is currently on.
    const { leftM, leftC, rightM, rightC } = bankCounts(state);
    const availM = state.boat === "left" ? leftM : rightM;
    const availC = state.boat === "left" ? leftC : rightC;
    return m <= availM && c <= availC;
  }

  /**
   * Apply a move, returning a NEW state. Never mutates the input.
   * Precondition: isValidMove(state, move) === true.
   */
  function applyMove(state, move) {
    if (!isValidMove(state, move)) {
      throw new Error(
        `applyMove called with invalid move ${JSON.stringify(move)} from ${serialize(state)}`,
      );
    }
    const { m, c } = move;
    if (state.boat === "left") {
      return { leftM: state.leftM - m, leftC: state.leftC - c, boat: "right" };
    }
    return { leftM: state.leftM + m, leftC: state.leftC + c, boat: "left" };
  }

  /**
   * Classify the outcome of attempting a move (manual-play decision table).
   * Returns a MoveOutcome: { ok, state, status, reason }.
   * status: "illegal" | "win" | "loss" | "ok".
   */
  function classifyMove(state, move) {
    if (!isValidMove(state, move)) {
      return {
        ok: false,
        state: null,
        status: "illegal",
        reason: "the boat must carry 1 or 2 people available on its current bank",
      };
    }
    const next = applyMove(state, move);
    if (isGoal(next)) {
      return { ok: true, state: next, status: "win", reason: null };
    }
    if (!isSafe(next)) {
      return {
        ok: true,
        state: next,
        status: "loss",
        reason: "missionaries were outnumbered by cannibals on a bank",
      };
    }
    return { ok: true, state: next, status: "ok", reason: null };
  }

  /** Canonical lossless key, e.g. START -> "33l". */
  function serialize(state) {
    return `${state.leftM}${state.leftC}${state.boat === "left" ? "l" : "r"}`;
  }

  /** Inverse of serialize: deserialize(serialize(s)) deep-equals s. */
  function deserialize(key) {
    return {
      leftM: Number(key[0]),
      leftC: Number(key[1]),
      boat: key[2] === "l" ? "left" : "right",
    };
  }

  return {
    TOTAL_MISSIONARIES,
    TOTAL_CANNIBALS,
    BOAT_CAPACITY,
    START,
    GOAL,
    CANDIDATE_MOVES,
    bankCounts,
    isSafe,
    isGoal,
    isValidMove,
    applyMove,
    classifyMove,
    serialize,
    deserialize,
  };
});
