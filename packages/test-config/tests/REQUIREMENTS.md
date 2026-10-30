# Requirements → test traceability

What `@repo/test-config` promises: the two config factories every workspace member composes, so the
tiers mean the same thing everywhere.

**Tiers.**

| Tier | Tool                                   | Location | Encodes                                                 |
| ---- | -------------------------------------- | -------- | ------------------------------------------------------- |
| —    | none                                   | —        | A config factory is proven by the suites it configures. |
| —    | every `vitest run` / `playwright test` | —        | Both factories are in the load path of every test run.  |

**Why no tests here.** The only behaviour worth asserting is _how the tools load these configs_,
which cannot be tested from inside a run those configs started. If a factory were wrong, every suite
in the repo would fail on its first attempt — the feedback is immediate and total, which is cheaper
than a unit test that re-implements it.

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — The unit tier has one shape

- `defineUnitTestConfig` runs vitest in the `node` environment over `tests/unit/**/*.test.ts`, with
  explicit imports (`globals: false`), restored mocks, and shuffled file _and_ test order so a test
  that only passes after another one is caught.
- A setup file is included by default (`tests/unit/setup.ts`) and can be replaced or emptied; the
  setup file is the only place a DOM stub is allowed.

### REQ-02 — The browser tier has one shape

- `defineBrowserTestConfig` runs both engines (Chromium + Firefox) from `tests/e2e/`, fully
  parallel, with baselines kept beside the spec and folded by browser (`snapshotPathTemplate`).
- The raster is pinned at 1×: `deviceScaleFactor: 1` plus each engine's own scale pref, so a scaled
  monitor fails at the assertion instead of silently rescaling every screenshot.
- `reuseContext` keeps one context per worker rather than one per test: per-test teardown is what
  reds a Firefox run on Windows.
- The web server builds and serves the app before the suite starts, so a suite never tests a stale
  bundle.
- Both factories must be loadable by their tools' own config loaders, which resolve the package
  entry with plain Node ESM — the entry stays a single self-contained file for that reason.

## Traceability

| REQ | Proven by                                                                  |
| --- | -------------------------------------------------------------------------- |
| 01  | every `pnpm -r test` run: a broken factory leaves no suite runnable        |
| 02  | every app's `pnpm test:e2e` run: both engines, baselines, build-then-serve |
