// Tests for src/rules.js — example-based + property-based (clearly separated
// per PBT-10). CommonJS.

"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fc = require("fast-check");

const {
  START,
  GOAL,
  TOTAL_MISSIONARIES,
  TOTAL_CANNIBALS,
  bankCounts,
  isSafe,
  isGoal,
  isValidMove,
  applyMove,
  classifyMove,
  serialize,
  deserialize,
} = require("../src/rules.js");

const { arbValidState, arbReachableStateWithValidMove } = require("./generators.js");

// --------------------------------------------------------------------------
// Example-based tests (known concrete scenarios)
// --------------------------------------------------------------------------

test("[example] START is safe and not the goal", () => {
  assert.equal(isSafe(START), true);
  assert.equal(isGoal(START), false);
});

test("[example] GOAL is recognised as the goal", () => {
  assert.equal(isGoal(GOAL), true);
});

test("[example] move legality: capacity and emptiness", () => {
  assert.equal(isValidMove(START, { m: 0, c: 0 }), false, "empty boat illegal");
  assert.equal(isValidMove(START, { m: 2, c: 1 }), false, "3 passengers illegal");
  assert.equal(isValidMove(START, { m: 1, c: 1 }), true);
  assert.equal(isValidMove(START, { m: 0, c: 2 }), true);
});

test("[example] move availability: cannot move people not on the boat's bank", () => {
  const boatRightEmpty = { leftM: 3, leftC: 3, boat: "right" };
  assert.equal(isValidMove(boatRightEmpty, { m: 1, c: 0 }), false);
});

test("[example] classifyMove detects a losing move from START", () => {
  const outcome = classifyMove(START, { m: 1, c: 0 });
  assert.equal(outcome.status, "loss");
  assert.deepEqual(outcome.state, { leftM: 2, leftC: 3, boat: "right" });
});

test("[example] classifyMove returns ok for a safe move", () => {
  const outcome = classifyMove(START, { m: 0, c: 2 });
  assert.equal(outcome.status, "ok");
  assert.deepEqual(outcome.state, { leftM: 3, leftC: 1, boat: "right" });
});

test("[example] classifyMove rejects an illegal move without mutating state", () => {
  const outcome = classifyMove(START, { m: 0, c: 0 });
  assert.equal(outcome.status, "illegal");
  assert.equal(outcome.ok, false);
  assert.equal(outcome.state, null);
});

test("[example] serialize/deserialize known values", () => {
  assert.equal(serialize(START), "33l");
  assert.equal(serialize(GOAL), "00r");
  assert.deepEqual(deserialize("33l"), { leftM: 3, leftC: 3, boat: "left" });
});

// --------------------------------------------------------------------------
// Property-based tests
// --------------------------------------------------------------------------

test("[property P6] deserialize(serialize(s)) === s (round-trip)", () => {
  fc.assert(
    fc.property(arbValidState, (s) => {
      assert.deepEqual(deserialize(serialize(s)), s);
    }),
  );
});

test("[property P2] applyMove conserves people and keeps counts in bounds", () => {
  fc.assert(
    fc.property(arbReachableStateWithValidMove, ({ state, move }) => {
      const next = applyMove(state, move);
      const { leftM, leftC, rightM, rightC } = bankCounts(next);
      assert.equal(leftM + rightM, TOTAL_MISSIONARIES);
      assert.equal(leftC + rightC, TOTAL_CANNIBALS);
      for (const n of [leftM, leftC, rightM, rightC]) {
        assert.ok(n >= 0 && n <= 3, `count out of range: ${n}`);
      }
      assert.notEqual(next.boat, state.boat);
    }),
  );
});

test("[property] applyMove never mutates its input state", () => {
  fc.assert(
    fc.property(arbReachableStateWithValidMove, ({ state, move }) => {
      const snapshot = { ...state };
      applyMove(state, move);
      assert.deepEqual(state, snapshot);
    }),
  );
});
