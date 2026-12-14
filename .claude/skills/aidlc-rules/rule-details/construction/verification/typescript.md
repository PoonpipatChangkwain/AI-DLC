# TypeScript / JavaScript Verification Environment

Load this during Environment Setup for TS/JS projects. Templates:
`templates/verification/typescript/` (`checks.json`, `dependency-cruiser.cjs`,
`tsconfig.strict.json`) — run end to end on a sample project.

## 1. Codebase shape
- Layers as folders: `src/domain`, `src/application` (ports as `interface`),
  `src/infrastructure` (adapters), `src/presentation` or `src/ui`, `src/main.ts` wiring.
  For UI apps, also split by process/runtime (e.g. Electron `main/` vs `renderer/`,
  server vs client components) — agents cross those lines constantly.
- Make illegal states unrepresentable: discriminated unions for states, branded types
  for ids and money (`bigint` minor units, never `number` for money), `zod`/valibot
  schemas with `.strict()` at every external boundary.
- Constrain risky framework APIs to one wrapper (e.g. allow `useEffect` only inside
  `src/framework/`, ban it elsewhere with a lint rule whose message names the wrapper).

## 2. Static analysis and architecture contracts

| Concern | Tool | Check id | Gate |
|---|---|---|---|
| Types | `tsc --noEmit` with `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes` | types | yes |
| Layer/import boundaries, cycles | dependency-cruiser (`forbidden` rules) | architecture | yes |
| Lint, banned APIs, framework rules | ESLint (`no-restricted-imports`, `no-restricted-syntax`, `eslint-plugin-boundaries`) or Biome | lint | yes |
| Format | Prettier `--check` / Biome | format | yes |
| Dead code / unused exports | knip | deadcode | no |

**Pitfall (caught by a canary): dependency-cruiser silently cruised 0 files** with
TypeScript 7.0.x, which is outside its supported range — and reported success.
Pin a supported TypeScript (the sample uses `typescript@~5.9`), run
`npx depcruise --info` and confirm `typescript` and `.ts` are ticked. The architecture
canary is what exposes this; never lock without it.

From the dependency map: §2 layers and §3 "must not depend on" → `forbidden` rules;
"public interface" → the `feature-public-api-only` rule (`src/features/<name>/api.ts`,
tested with its canary); §6 frozen edges → a `pathNot` entry per edge with a comment.
See the graph: `npx depcruise src --output-type dot`.

Each `forbidden` rule's `comment` is the fix instruction the agent will read.
Use `--no-install` with `npx` in `checks.json` so a missing tool fails instead of
downloading something at check time.

## 3. Tests
- Vitest/Jest for units; integration through the composition root against real
  dependencies (Testcontainers for Node) — avoid mock-everything tests.
- Regression fixtures with expected values from the spec, never from the code.
- Stryker for mutation testing (opt-in, non-gate, time-boxed).

## 4. Runtime
- Playwright for UI flows; keep traces/screenshots as evidence. For apps the agent
  drives, a small deterministic CLI that starts the app, runs a named flow, and saves
  a trace (Playwright/CDP) beats ad-hoc clicking.
- Formal methods as in `formal-methods.md` (TLA+ is language-independent).

## 5. Install

```bash
npm i -D typescript@~5.9 dependency-cruiser vitest   # + eslint/prettier or biome
```
Commit the lockfile so CI resolves the same versions.
