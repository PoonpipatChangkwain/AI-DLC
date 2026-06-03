// Imperative shell: the ONLY module that touches the DOM. Classic script (no
// ES module imports) so it runs over file:// — reads the global `MC` populated
// by rules.js + solver.js, which MUST be loaded before this script.

"use strict";
(function () {
  const { START, classifyMove, bankCounts, solve, hint } = MC;

  const el = (testid) => document.querySelector(`[data-testid="${testid}"]`);
  const otherBank = (boat) => (boat === "left" ? "right" : "left");

  let state; // current PuzzleState
  let mode; // "playing" | "won" | "lost"

  function describeMove(move, boatFrom) {
    const target = otherBank(boatFrom);
    const parts = [];
    if (move.m) parts.push(`${move.m} missionary${move.m > 1 ? " (x2)" : ""}`);
    if (move.c) parts.push(`${move.c} cannibal${move.c > 1 ? " (x2)" : ""}`);
    return `Move ${parts.join(" + ")} to the ${target} bank`;
  }

  function setStatus(text) {
    el("status-banner").textContent = text;
  }
  function clearLog() {
    el("step-log").innerHTML = "";
  }
  function addLog(text) {
    const li = document.createElement("li");
    li.textContent = text;
    el("step-log").appendChild(li);
  }

  function render() {
    const { leftM, leftC, rightM, rightC } = bankCounts(state);
    el("left-bank").textContent = `Left bank: ${leftM} missionaries, ${leftC} cannibals`;
    el("right-bank").textContent = `Right bank: ${rightM} missionaries, ${rightC} cannibals`;
    el("boat-indicator").textContent = `🛶 Boat is on the ${state.boat.toUpperCase()} bank`;

    const playing = mode === "playing";
    for (const id of ["select-missionaries", "select-cannibals", "cross-button", "hint-button"]) {
      el(id).disabled = !playing;
    }
  }

  function getSelected() {
    return {
      m: Number(el("select-missionaries").value) || 0,
      c: Number(el("select-cannibals").value) || 0,
    };
  }

  function resetSelectors() {
    el("select-missionaries").value = "0";
    el("select-cannibals").value = "0";
  }

  function onCross() {
    if (mode !== "playing") return;
    const move = getSelected();
    const boatFrom = state.boat;
    const outcome = classifyMove(state, move);

    if (outcome.status === "illegal") {
      setStatus(`🚫 Illegal move: ${outcome.reason}.`);
      return;
    }

    state = outcome.state;
    addLog(describeMove(move, boatFrom));
    resetSelectors();
    render();

    if (outcome.status === "win") {
      mode = "won";
      setStatus("🎉 You win! Everyone crossed the river safely.");
      render();
    } else if (outcome.status === "loss") {
      mode = "lost";
      setStatus(`💀 You lost: ${outcome.reason}. Press Reset to try again.`);
      render();
    } else {
      setStatus("✅ Good move. Keep going!");
    }
  }

  function onHint() {
    if (mode !== "playing") return;
    const move = hint(state);
    if (!move) {
      setStatus("🤔 No winning move from here — press Reset to start over.");
      return;
    }
    setStatus(`💡 Hint: ${describeMove(move, state.boat).toLowerCase()}.`);
  }

  function onSolve() {
    const sol = solve(state);
    clearLog();
    if (!sol.solvable) {
      setStatus("No solution exists from the current position.");
      return;
    }
    let from = state.boat;
    sol.moves.forEach((mv, i) => {
      addLog(`${i + 1}. ${describeMove(mv, from)}`);
      from = otherBank(from);
    });
    setStatus(
      `🧠 Optimal solution from here: ${sol.crossings} crossing${sol.crossings === 1 ? "" : "s"}.`,
    );
  }

  function reset() {
    state = { ...START };
    mode = "playing";
    clearLog();
    resetSelectors();
    render();
    setStatus("Your move — get all 3 missionaries and 3 cannibals to the right bank!");
  }

  function init() {
    el("cross-button").addEventListener("click", onCross);
    el("hint-button").addEventListener("click", onHint);
    el("solve-button").addEventListener("click", onSolve);
    el("reset-button").addEventListener("click", reset);
    reset();
  }

  init();
})();
