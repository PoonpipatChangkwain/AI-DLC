# Build Instructions

## Prerequisites
- **Build Tool**: None for the app itself (no bundler/transpiler — vanilla ES modules).
- **Runtime**: A modern web browser (to run the app); Node.js ≥ 18 (to run the test suite).
- **Dependencies**: `fast-check` (dev-only, for property-based tests).
- **Environment Variables**: None.
- **System Requirements**: Any OS; negligible memory/disk.

## Build Steps

### 1. Install Dependencies (test tooling only)
```bash
npm install
```

### 2. Configure Environment
No configuration required. The application has no environment variables and no secrets.

### 3. "Build" All Units
There is **no build step**. The application ships as static files (`index.html`,
`src/*.js`, `styles/styles.css`) that run directly in the browser.

### 4. Verify Build Success
- **Expected Output**: `npm install` completes with `fast-check` added under `node_modules/`.
- **Build Artifacts**: none generated — source files are the deliverable.
- **Common Warnings**: npm may print a "new version available" notice; harmless.

## Troubleshooting

### `npm install` fails
- **Cause**: No network access or outdated npm.
- **Solution**: Ensure internet access; optionally `npm install -g npm` to update.

### Buttons do nothing / app seems inert
- **Cause (historical)**: an earlier version loaded `src/ui.js` as an ES module
  (`type="module"`), which browsers block over the `file://` scheme — so the script
  never ran. **Fixed**: the app now uses plain classic scripts (`rules.js` →
  `solver.js` → `ui.js`) and works by double-clicking `index.html`.
- **If you still see issues**: ensure all three `<script>` tags load in that order,
  or serve statically via `python -m http.server 8000`.
