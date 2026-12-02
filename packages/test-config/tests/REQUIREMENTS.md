# Requirements — pkg-testcfg

### REQ-pkg-testcfg-01 — The unit tier has one shape

- `defineUnitTestConfig` runs vitest in the `node` environment over `tests/unit/**/*.test.ts`, with
  explicit imports (`globals: false`), restored mocks, and shuffled file _and_ test order so a test
  that only passes after another one is caught.
- A setup file is included by default (`tests/unit/setup.ts`) and can be replaced or emptied; the
  setup file is the only place a DOM stub is allowed.

### REQ-pkg-testcfg-02 — The browser tier has one shape

- `defineBrowserTestConfig` runs the suite from `tests/e2e/` fully parallel, with baselines kept
  beside the spec and folded by browser (`snapshotPathTemplate`).
- **Chromium runs every spec; Firefox runs only `crossEngineSpecs`** (default: the visual suite), so
  a second engine is paid for only where the engine is the subject — rasterised baselines and the
  cross-engine comparison. Adding a spec to that list needs a reason about the _engine_ (raster,
  clipboard, download plumbing), never a wish to double-run an ordinary interaction.
- The raster is pinned at 1×: `deviceScaleFactor: 1` plus each engine's own scale pref, so a scaled
  monitor fails at the assertion instead of silently rescaling every screenshot.
- `reuseContext` keeps one context per worker rather than one per test: per-test teardown is what
  reds a Firefox run on Windows.
- The web server builds and serves the app before the suite starts, so a suite never tests a stale
  bundle. The component shape's default serves `build:e2e` from `dist/e2e`; `webServer: false` is
  the page-only shape — one Chromium page at `about:blank`, no build, no server, no `baseURL`.
- Both factories must be loadable by their tools' own config loaders, which resolve the package
  entry with plain Node ESM — the entry stays a single self-contained file for that reason.
