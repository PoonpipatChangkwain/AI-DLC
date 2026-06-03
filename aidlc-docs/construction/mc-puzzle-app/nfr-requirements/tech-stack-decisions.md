# Tech Stack Decisions — mc-puzzle-app

## Runtime / Application
| Decision | Choice | Rationale |
|---|---|---|
| Language | **JavaScript (ES2020+)** | Q5=A vanilla JS; runs natively in browser and Node. |
| UI | **Vanilla DOM + HTML + CSS**, no framework | Q5=A, NFR-2: no build step, simplest path to a demo. |
| Module system | **Native ES modules** (`import`/`export`) | Works in the browser via `<script type="module">` AND in Node for headless tests — no bundler required (NFR-M1, NFR-M3). |
| Build step | **None** | NFR-2. Open `index.html` directly or serve the folder statically. |
| Runtime deps | **None** | App ships only its own HTML/CSS/JS. |
| Deployment | **Client-side only / local** | NFR-1 (Q6). No backend. |

## Project Structure (planned)
```
<workspace-root>/
├── index.html              # entry point; loads ES modules
├── src/
│   ├── rules.js            # pure puzzle rules (no DOM)
│   ├── solver.js           # BFS solver + hint (no DOM)
│   └── ui.js               # DOM controller (imports rules + solver)
├── styles/
│   └── styles.css
├── tests/
│   ├── rules.test.js       # example-based + PBT
│   ├── solver.test.js      # example-based + PBT (oracle, optimum=11)
│   └── generators.js       # reusable domain generators (PBT-07)
├── package.json            # dev-only: test script + fast-check
└── README.md
```

## Testing Stack
| Decision | Choice | Rationale |
|---|---|---|
| Test runner | **Node.js built-in test runner** (`node --test`) | Zero-config, no bundler, runs ES modules headlessly. Keeps the "no build" promise — npm is used only for the dev test dependency. |
| **PBT framework (PBT-09)** | **fast-check** | The standard, mature property-based testing library for JS/TS. Supports custom generators/arbitraries, automatic shrinking, and seed-based reproducibility — satisfies PBT-09's required capabilities. Added as a **devDependency** in `package.json`. |
| Example-based tests | `node:assert` with `node --test` | Complements PBT per PBT-10 (pins known scenarios incl. the 11-crossing optimum). |
| Seed/reproducibility | fast-check prints the failing seed + shrunk counterexample on failure (PBT-08). | CI logs the seed on every run. |

### PBT-09 Compliance Statement
- **Framework selected**: fast-check (JavaScript). ✅
- **Documented as dependency**: yes — `package.json` `devDependencies.fast-check`. ✅
- **Capabilities**: custom arbitraries ✅, automatic shrinking ✅, seed-based reproducibility ✅, integrates with the chosen test runner (`node --test`) ✅.
- **Single language** (JS) → one framework suffices. ✅

> Note: Although the *application* has no build step and no runtime dependencies,
> the *test suite* uses npm to pull in fast-check as a dev-only dependency. This
> does not affect how the app itself is run (open `index.html`).
