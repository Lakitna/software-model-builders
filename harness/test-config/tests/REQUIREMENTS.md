# Requirements — harness-test-config

### REQ-harness-test-config-01 — The unit tier has one shape

- `defineUnitTestConfig` runs vitest in the `node` environment over `tests/unit/**/*.test.ts`, with
  explicit imports (`globals: false`), restored mocks, and shuffled file _and_ test order so a test
  that only passes after another one is caught.
- A setup file is included by default (`tests/unit/setup.ts`) and can be replaced or emptied; the
  setup file is the only place a DOM stub is allowed.

### REQ-harness-test-config-02 — The component tier has one shape

- `defineComponentTestConfig` runs a package's component GUI suite from `tests/e2e/` on one engine,
  with no baselines, no clipboard permissions and no context reuse, and serves a `build:e2e` bundle
  from `dist/e2e` through the one serve command.
- `webServer: false` is the page-only shape — one Chromium page at `about:blank`, no build, no
  server, no `baseURL`.
- Both generic factories must be loadable by their tools' own config loaders, which resolve the
  package entry with plain Node ESM — the entry stays a single self-contained file for that reason.
