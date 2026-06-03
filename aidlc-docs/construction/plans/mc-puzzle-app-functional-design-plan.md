# Functional Design Plan — mc-puzzle-app

## Scope
Detailed, technology-agnostic business logic for the Missionaries & Cannibals puzzle:
the domain model, business rules, core algorithms (move application + BFS solver),
the testable properties for PBT, and the UI component breakdown.

## Clarifying Questions
The classic Missionaries & Cannibals puzzle is fully and unambiguously specified,
and all product-level choices were resolved during Requirements Analysis
(variant = M&C, manual play + solver + hint, text display, one optimal solution,
vanilla JS client-side, PBT full). **No open functional-design questions remain.**
If you disagree with any design decision below, use "Request Changes" at the gate.

## Plan Checklist
- [x] Define domain entities (PuzzleState, Move, Solution) — `functional-design/domain-entities.md`
- [x] Define business rules (capacity, non-empty boat, availability, safety, goal/loss) — `functional-design/business-rules.md`
- [x] Define business-logic model & algorithms (applyMove, isSafe, legalMoves, BFS solve, hint) — `functional-design/business-logic-model.md`
- [x] Identify testable properties for PBT-01 (oracle, invariant, round-trip, stateful) — in `business-logic-model.md`
- [x] Define frontend components (views, controls, state flow) — `functional-design/frontend-components.md`
