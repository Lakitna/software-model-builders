# Risks — test-config (`test-config`)

The vitest and Playwright factories every builder app and package composes. The shared suites prove
the app behaviour; this file owns the defaults that decide what those suites collect and what they
run against. The cross-engine comparator itself is `RISK-pkg-e2e-04`; the rows below own the
defaults that decide which specs Firefox runs and whether a spec is collected at all. The package's
unit tier reads the returned configs directly, so a row with no test is a gap even where every
consumer suite is green.

Medium+ totals: 3 tested · 1 partial · 1 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                  | Tier   | Kind           | Status  |
| --------------------- | ------ | -------------- | ------- |
| `RISK-pkg-testcfg-01` | high   | test-integrity | tested  |
| `RISK-pkg-testcfg-02` | medium | test-integrity | tested  |
| `RISK-pkg-testcfg-03` | high   | test-integrity | tested  |
| `RISK-pkg-testcfg-05` | medium | test-integrity | partial |
| `RISK-pkg-testcfg-06` | high   | test-integrity | gap     |

### RISK-pkg-testcfg-01 — Firefox runs only the default visual spec

| Field        | Value                                                                                                                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                               |
| Failure      | The Firefox project runs only `crossEngineSpecs`, which defaults to `**/visual.spec.ts`; an engine-sensitive export spec that reads the captured bytes the way the cross-engine visual suite does is left out of that list, so a Firefox-only defect in the export path passes the GUI gate. |
| Impact       | 4 (Major): the second engine is claimed but not exercised for that behaviour; a user of that engine hits a bug the suite said was absent, and recovery is a code fix and a fresh run.                                                                                                        |
| Likelihood   | 4 (Likely): the list is per app and an engine-sensitive spec is easy to omit; `shift-left-right`'s export spec needed exactly that entry, and a future spec can be added without one.                                                                                                        |
| Tier         | high                                                                                                                                                                                                                                                                                         |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                                                                                         |
| Red if       | `shift-left-right`'s `export.spec.ts` is not collected by that app's Firefox project, or the default list no longer names the visual suite.                                                                                                                                                  |
| Mutation     | Remove `**/export.spec.ts` from `apps/shift-left-right/playwright.config.ts`'s `crossEngineSpecs`.                                                                                                                                                                                           |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                                                                                       |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "RISK-pkg-testcfg-01 /
  RISK-pkg-testcfg-05 the GUI projects collect the specs the tree ships > keeps the visual suite as
  the Firefox default"
- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "RISK-pkg-testcfg-01 /
  RISK-pkg-testcfg-05 the GUI projects collect the specs the tree ships > runs shift-left-right
  export on both engines"

### RISK-pkg-testcfg-02 — The unit tier silently loses its node, explicit-import and isolation shape

| Field        | Value                                                                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                 |
| Failure      | The unit factory's shape is dropped or overridden — `environment` something other than `node`, `globals` true, `restoreMocks` false, or `sequence.shuffle` off — so a DOM-dependent, import-less, leaked-mock or order-coupled test passes and the tier's contract is vacuous. |
| Impact       | 3 (Moderate): a test that belongs in another tier, is coupled, leaks a mock or skips its imports is no longer evidence; the failure is invisible until the run order or the leak exposes it.                                                                                   |
| Likelihood   | 2 (Unlikely): only an edit to the factory or a consumer wrapper; every unit config is a one-line call today.                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                         |
| Requirements | `REQ-pkg-testcfg-01`                                                                                                                                                                                                                                                           |
| Red if       | The config returned by `defineUnitTestConfig()` does not report `environment: 'node'`, `globals: false`, `restoreMocks: true`, and shuffling for both files and tests.                                                                                                         |
| Mutation     | Set `globals: true` in `defineUnitTestConfig`.                                                                                                                                                                                                                                 |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                         |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "RISK-pkg-testcfg-02 the unit
  factory keeps its one shape > runs node with explicit imports, restored mocks and shuffled order"

### RISK-pkg-testcfg-03 — The GUI suite runs against the previous bundle

| Field        | Value                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                     |
| Failure      | The GUI factory's web-server command loses its build step (or a consumer replaces it), so the suite serves `dist/web` from an earlier build and a green run is not evidence of the current source. |
| Impact       | 4 (Major): the whole GUI suite's result describes a stale bundle; a regression can ship green, and recovery is a rebuild plus a re-run.                                                            |
| Likelihood   | 2 (Unlikely): a factory edit; the command is one string, and a missing build is silent only while a stale `dist` exists.                                                                           |
| Tier         | high                                                                                                                                                                                               |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                               |
| Red if       | The `webServer.command` of `defineBrowserTestConfig` or `defineComponentTestConfig` does not run the app's build before `tools/build/dist/serve.js`.                                               |
| Mutation     | Pass `''` instead of `'npm run build'` as `createServeCommand`'s first argument in `defineBrowserTestConfig`'s `webServer.command`, dropping the build step.                                       |
| Verified     | read, 2026-12-10                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                             |

**Tests**

- unit — `packages/test-config/tests/unit/web-server.test.ts` — "RISK-pkg-testcfg-03 the web server
  builds before it serves > defineBrowserTestConfig runs the app build before the serve helper"
- unit — `packages/test-config/tests/unit/web-server.test.ts` — "RISK-pkg-testcfg-03 the web server
  builds before it serves > defineComponentTestConfig runs build:e2e before the serve helper"

### RISK-pkg-testcfg-05 — `testDir` and `testMatch` silently stop collecting a spec

| Field        | Value                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                        |
| Failure      | `testDir` and `testMatch` silently stop collecting a spec placed outside `tests/e2e` or named without `.spec.ts`; the spec never runs and the suite claims coverage it does not have. |
| Impact       | 3 (Moderate): a whole spec is dead; its behaviour is unproven and the green suite does not name the loss.                                                                             |
| Likelihood   | 2 (Unlikely): every spec lives under `tests/e2e` and ends in `.spec.ts` today; the scaffold writes it there.                                                                          |
| Tier         | medium                                                                                                                                                                                |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                  |
| Red if       | A file under an app's `tests/e2e` that contains a Playwright `test(` is not collected by the Chromium project, or a spec placed outside `tests/e2e` is not reported.                  |
| Mutation     | Change the factory's `testMatch` to `['**/visual.spec.ts']`; or move a `.spec.ts` from `tests/e2e` to `tests/unit`, where neither project collects it.                                |
| Verified     | read, 2026-12-10                                                                                                                                                                      |
| Status       | partial                                                                                                                                                                               |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "RISK-pkg-testcfg-01 /
  RISK-pkg-testcfg-05 the GUI projects collect the specs the tree ships > %s has no dead spec:
  Chromium collects every file" (generated for each app)
- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "RISK-pkg-testcfg-01 /
  RISK-pkg-testcfg-05 the GUI projects collect the specs the tree ships > %s keeps every spec under
  tests/e2e" (generated for each app)

### RISK-pkg-testcfg-06 — The Firefox project silently ignores `crossEngineSpecs`

| Field        | Value                                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                     |
| Failure      | The Firefox project stops following an app's cross-engine list: the project is wired to a fixed visual matcher, so export and download specs the app declared engine-sensitive run on Chromium only, and a Firefox-only defect in those paths passes the GUI gate. |
| Impact       | 4 (Major): the second engine is claimed but not exercised for those behaviours; a user of that engine hits a bug the suite said was absent, and recovery is a code fix and a fresh run.                                                                            |
| Likelihood   | 2 (Unlikely): a factory refactor, not an ordinary path; the wiring is one spread, and every app's list is correct today.                                                                                                                                           |
| Tier         | high                                                                                                                                                                                                                                                               |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                                                               |
| Red if       | An app whose `crossEngineSpecs` names `**/export.spec.ts` gets a Firefox project whose matcher does not collect `export.spec.ts`.                                                                                                                                  |
| Mutation     | Replace the Firefox project's `testMatch: [...crossEngineSpecs]` with `testMatch: ['**/visual.spec.ts']`.                                                                                                                                                          |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                   |
| Status       | gap                                                                                                                                                                                                                                                                |

**Tests**
