# Requirements — tool-app-test-config

### REQ-tool-app-test-config-01 — The app GUI tier has one shape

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
- The web server builds and serves the app before the suite starts (`npm run build` on `dist/web`),
  so a suite never tests a stale bundle.
- The factory must be loadable by Playwright's config loader, which resolves the package entry with
  plain Node ESM — the entry stays a single self-contained file for that reason.
