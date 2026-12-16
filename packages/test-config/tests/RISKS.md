# Risks — test-config (`test-config`)

The vitest and Playwright factories every builder app and package composes. The shared suites prove
the app behaviour; this file owns the defaults that decide what those suites collect and what they
run against. The cross-engine comparator itself is `RISK-pkg-e2e-04`; the rows below own the
defaults that decide which specs Firefox runs and whether a spec is collected at all. The package's
unit tier reads the returned configs directly, so a row with no test is a gap even where every
consumer suite is green.

Medium+ totals: 18 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                  | Tier   | Kind           | Status |
| --------------------- | ------ | -------------- | ------ |
| `RISK-pkg-testcfg-01` | high   | test-integrity | tested |
| `RISK-pkg-testcfg-02` | medium | test-integrity | tested |
| `RISK-pkg-testcfg-03` | high   | test-integrity | tested |
| `RISK-pkg-testcfg-05` | medium | test-integrity | tested |
| `RISK-pkg-testcfg-06` | high   | test-integrity | tested |
| `RISK-pkg-testcfg-07` | high   | test-integrity | tested |
| `RISK-pkg-testcfg-08` | high   | test-integrity | tested |
| `RISK-pkg-testcfg-09` | high   | test-integrity | tested |
| `RISK-pkg-testcfg-10` | medium | test-integrity | tested |
| `RISK-pkg-testcfg-11` | medium | test-integrity | tested |
| `RISK-pkg-testcfg-12` | medium | test-integrity | tested |
| `RISK-pkg-testcfg-13` | medium | test-integrity | tested |
| `RISK-pkg-testcfg-14` | medium | test-integrity | tested |
| `RISK-pkg-testcfg-15` | high   | test-integrity | tested |
| `RISK-pkg-testcfg-16` | medium | test-integrity | tested |
| `RISK-pkg-testcfg-17` | medium | test-integrity | tested |
| `RISK-pkg-testcfg-18` | medium | test-integrity | tested |
| `RISK-pkg-testcfg-19` | medium | test-integrity | tested |

### RISK-pkg-testcfg-01 — The shift-left-right export spec runs on both engines

| Field        | Value                                                                                                                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                 |
| Failure      | `shift-left-right`'s `export.spec.ts`, which reads the exported bytes through `captureDownloads` and never waits on Playwright's `download` event, is left out of that app's `crossEngineSpecs`, so it runs on Chromium only and a Firefox-only defect in the export path passes the GUI gate. |
| Impact       | 4 (Major): the second engine is claimed but not exercised for the export path; a user of that engine hits a bug the suite said was absent, and recovery is a code fix and a fresh run.                                                                                                         |
| Likelihood   | 3 (Possible): a new engine-sensitive spec is added without the list entry; `export.spec.ts` itself needed exactly that entry when it arrived, and the list is per app.                                                                                                                         |
| Tier         | high                                                                                                                                                                                                                                                                                           |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                                                                                           |
| Red if       | `shift-left-right`'s `export.spec.ts` is not collected by that app's Firefox project.                                                                                                                                                                                                          |
| Mutation     | Remove `**/export.spec.ts` from `apps/shift-left-right/playwright.config.ts`'s `crossEngineSpecs`.                                                                                                                                                                                             |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                                         |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the GUI projects collect the
  specs the tree ships > runs shift-left-right export on both engines"

### RISK-pkg-testcfg-02 — The unit tier leaves `node` for a DOM-capable environment

| Field        | Value                                                                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                  |
| Failure      | The unit factory returns an `environment` other than `'node'`, so a DOM-dependent test passes in the tier whose contract is pure logic and the tier boundary the GUI suite is there to keep quietly disappears. |
| Impact       | 3 (Moderate): a test that belongs in the GUI tier is no longer evidence in the unit tier's terms; the failure is invisible until a DOM-dependent module passes quietly.                                         |
| Likelihood   | 2 (Unlikely): only an edit to the factory or a consumer wrapper; every unit config is a one-line call today.                                                                                                    |
| Tier         | medium                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-testcfg-01`                                                                                                                                                                                            |
| Red if       | The config returned by `defineUnitTestConfig()` does not report `environment: 'node'`.                                                                                                                          |
| Mutation     | Set `environment: 'jsdom'` in `defineUnitTestConfig`.                                                                                                                                                           |
| Verified     | read, 2026-12-11                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                          |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the unit factory keeps its
  one shape > runs node with explicit imports, restored mocks and shuffled order"

### RISK-pkg-testcfg-03 — The browser GUI suite runs against the previous bundle

| Field        | Value                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                              |
| Failure      | The browser factory's `webServer.command` loses its build step, so the suite serves `dist/web` from an earlier build and a green run is not evidence of the current source. |
| Impact       | 4 (Major): the whole GUI suite's result describes a stale bundle; a regression can ship green, and recovery is a rebuild plus a re-run.                                     |
| Likelihood   | 2 (Unlikely): a factory edit; the command is one string, and a missing build is silent only while a stale `dist` exists.                                                    |
| Tier         | high                                                                                                                                                                        |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                        |
| Red if       | The `webServer.command` of `defineBrowserTestConfig` does not run `npm run build` before `tools/dist/serve.js`.                                                             |
| Mutation     | Pass `''` instead of `'npm run build'` as `createServeCommand`'s first argument in `defineBrowserTestConfig`'s `webServer.command`.                                         |
| Verified     | read, 2026-12-11                                                                                                                                                            |
| Status       | tested                                                                                                                                                                      |

**Tests**

- unit — `packages/test-config/tests/unit/web-server.test.ts` — "the web server builds before it
  serves > defineBrowserTestConfig runs the app build before the serve helper"

### RISK-pkg-testcfg-05 — The GUI factory's `testMatch` stops collecting the suite

| Field        | Value                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                   |
| Failure      | The factory's `testMatch` drops below `**/*.spec.ts`, so `.spec.ts` files under an app's `tests/e2e` stop being collected; those specs never run and the suite claims coverage it does not have. |
| Impact       | 3 (Moderate): the uncollected specs are dead; their behaviour is unproven and the green suite does not name the loss.                                                                            |
| Likelihood   | 2 (Unlikely): every spec lives under `tests/e2e` and ends in `.spec.ts` today, and only a factory edit reaches the matcher.                                                                      |
| Tier         | medium                                                                                                                                                                                           |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                             |
| Red if       | A `.spec.ts` file under an app's `tests/e2e` is not collected by the Chromium project the factory default returns.                                                                               |
| Mutation     | Change `defineBrowserTestConfig`'s `testMatch` from `['**/*.spec.ts']` to `['**/visual.spec.ts']`.                                                                                               |
| Verified     | read, 2026-12-11                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                           |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "%s has no dead spec: Chromium
  collects every file" (generated for each app)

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
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                             |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the GUI projects collect the
  specs the tree ships > RISK-pkg-testcfg-06 the Firefox project follows crossEngineSpecs"

### RISK-pkg-testcfg-07 — The Firefox default list stops naming the visual suite

| Field        | Value                                                                                                                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                            |
| Failure      | The factory's default `crossEngineSpecs` ceases to name the visual suite, so an app that passes no list (`test-automation-mindsets` today) gets a Firefox project that runs none of it — the per-engine rasterised baselines and the cross-engine comparison disappear, and a Firefox-only visual regression ships green. |
| Impact       | 4 (Major): the second engine is claimed but not exercised for the visual suite; recovery is a code fix and a fresh run.                                                                                                                                                                                                   |
| Likelihood   | 2 (Unlikely): only an edit to the factory default; every app that omits the option relies on it today.                                                                                                                                                                                                                    |
| Tier         | high                                                                                                                                                                                                                                                                                                                      |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                                                                                                                      |
| Red if       | `defineBrowserTestConfig()` called without `crossEngineSpecs` returns a Firefox project that does not collect `**/visual.spec.ts`.                                                                                                                                                                                        |
| Mutation     | Change the destructured default `crossEngineSpecs = ['**/visual.spec.ts']` to `crossEngineSpecs = []` in `defineBrowserTestConfig`.                                                                                                                                                                                       |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the GUI projects collect the
  specs the tree ships > keeps the visual suite as the Firefox default"

### RISK-pkg-testcfg-08 — An app's `crossEngineSpecs` override drops the visual suite

| Field        | Value                                                                                                                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                              |
| Failure      | An app's `crossEngineSpecs` replaces the default rather than extending it, so an override that omits `**/visual.spec.ts` silently drops the visual suite from that app's Firefox project — the per-engine baselines and the cross-engine comparison stop, and a Firefox-only visual regression ships green. |
| Impact       | 4 (Major): the second engine is claimed but not exercised for the visual suite of that app; recovery is a list fix and a fresh run.                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): both overriding apps keep `visual.spec.ts` today (read 2026-12-11); the reachable state is a list edit that forgets it.                                                                                                                                                                       |
| Tier         | high                                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                                                                                                        |
| Red if       | An app that passes `crossEngineSpecs` gets a Firefox project that does not collect its own `**/visual.spec.ts`.                                                                                                                                                                                             |
| Mutation     | Remove `**/visual.spec.ts` from `apps/test-pyramid/playwright.config.ts`'s `crossEngineSpecs`.                                                                                                                                                                                                              |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the GUI projects collect the
  specs the tree ships > %s crossEngineSpecs names only specs that exist" (generated for each app
  that declares a crossEngineSpecs list)

### RISK-pkg-testcfg-09 — The pyramid's downloads spec runs on both engines

| Field        | Value                                                                                                                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                      |
| Failure      | `test-pyramid`'s `downloads.spec.ts` — which reads the bytes `captureDownloads` collected, never the download event Firefox drops — is taken out of that app's `crossEngineSpecs`, so Firefox never proves the downloaded files and a Firefox-only defect in the download path passes the GUI gate. |
| Impact       | 4 (Major): the second engine is claimed but not exercised for the download path; recovery is a list fix and a fresh run.                                                                                                                                                                            |
| Likelihood   | 3 (Possible): an edit to the app's list or a spec rewrite; the list is correct today (read 2026-12-11) and the config comment records the engine reason.                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                                                                                                |
| Red if       | `test-pyramid`'s `downloads.spec.ts` is not collected by that app's Firefox project.                                                                                                                                                                                                                |
| Mutation     | Remove `**/downloads.spec.ts` from `apps/test-pyramid/playwright.config.ts`'s `crossEngineSpecs`.                                                                                                                                                                                                   |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                              |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the GUI projects collect the
  specs the tree ships > keeps test-pyramid downloads on both engines"

### RISK-pkg-testcfg-10 — A `crossEngineSpecs` pattern resolves to no spec

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                            |
| Failure      | An app's list names a glob that matches no file under its `tests/e2e` (a typo, or a stale entry left after a spec was renamed or removed), so Firefox silently runs one spec fewer than the app declared. |
| Impact       | 3 (Moderate): the planned second-engine coverage for that spec disappears, and the green suite does not name the loss.                                                                                    |
| Likelihood   | 2 (Unlikely): every pattern resolves today; a typo or a leftover after a rename is the reachable state.                                                                                                   |
| Tier         | medium                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                      |
| Red if       | An app's `crossEngineSpecs` names a pattern that resolves to no spec under that app's `tests/e2e`.                                                                                                        |
| Mutation     | Change `**/visual.spec.ts` to `**/visuals.spec.ts` in `apps/shift-left-right/playwright.config.ts`'s `crossEngineSpecs`.                                                                                  |
| Verified     | read, 2026-12-11                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                    |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "%s crossEngineSpecs names
  only specs that exist" (generated for each app)

### RISK-pkg-testcfg-11 — The unit tier stops collecting its tests

| Field        | Value                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                     |
| Failure      | The unit factory's `include` drifts off `tests/unit/**/*.test.ts`, so unit tests stop being collected — silently when some other glob still matches a few, dead when none matches — and the tier's evidence shrinks without a red. |
| Impact       | 3 (Moderate): the uncollected unit tests are dead; their behaviour is unproven and the green suite does not name the loss.                                                                                                         |
| Likelihood   | 2 (Unlikely): a factory edit; every unit config is a one-line call today.                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-testcfg-01`                                                                                                                                                                                                               |
| Red if       | The config returned by `defineUnitTestConfig()` has an `include` other than `['tests/unit/**/*.test.ts']`.                                                                                                                         |
| Mutation     | Change the factory's `include` to `['tests/unit/config.test.ts']`.                                                                                                                                                                 |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                             |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the unit factory keeps its
  one shape > runs node with explicit imports, restored mocks and shuffled order"

### RISK-pkg-testcfg-12 — The unit tier accepts import-less tests

| Field        | Value                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                            |
| Failure      | The factory sets `globals: true`, so a unit test that skips its vitest imports passes and the tier's explicit-import contract is vacuous. |
| Impact       | 3 (Moderate): an import-less test is no longer evidence on the tier's terms; the loss is invisible until a reader catches it.             |
| Likelihood   | 2 (Unlikely): a factory edit; every unit config is a one-line call today.                                                                 |
| Tier         | medium                                                                                                                                    |
| Requirements | `REQ-pkg-testcfg-01`                                                                                                                      |
| Red if       | The config returned by `defineUnitTestConfig()` does not report `globals: false`.                                                         |
| Mutation     | Set `globals: true` in `defineUnitTestConfig`.                                                                                            |
| Verified     | read, 2026-12-11                                                                                                                          |
| Status       | tested                                                                                                                                    |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the unit factory keeps its
  one shape > runs node with explicit imports, restored mocks and shuffled order"

### RISK-pkg-testcfg-13 — Leaked mocks pass as restored ones

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                           |
| Failure      | The factory drops `restoreMocks: true`, so a mock leaked into another test passes and the coupling is invisible until the leak happens to expose itself. |
| Impact       | 3 (Moderate): a leaked-mock test is no longer evidence; the failure shows only when the run order or the leak exposes it.                                |
| Likelihood   | 2 (Unlikely): a factory edit; every unit config is a one-line call today.                                                                                |
| Tier         | medium                                                                                                                                                   |
| Requirements | `REQ-pkg-testcfg-01`                                                                                                                                     |
| Red if       | The config returned by `defineUnitTestConfig()` does not report `restoreMocks: true`.                                                                    |
| Mutation     | Set `restoreMocks: false` in `defineUnitTestConfig`.                                                                                                     |
| Verified     | read, 2026-12-11                                                                                                                                         |
| Status       | tested                                                                                                                                                   |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the unit factory keeps its
  one shape > runs node with explicit imports, restored mocks and shuffled order"

### RISK-pkg-testcfg-14 — An order-coupled unit test passes

| Field        | Value                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                         |
| Failure      | The factory drops `sequence.shuffle` for files or tests, so a test that only passes because another one ran first is collected-green instead of caught by the shuffle. |
| Impact       | 3 (Moderate): a coupled test is no longer evidence; the failure is invisible until the run order exposes it.                                                           |
| Likelihood   | 2 (Unlikely): a factory edit; every unit config is a one-line call today.                                                                                              |
| Tier         | medium                                                                                                                                                                 |
| Requirements | `REQ-pkg-testcfg-01`                                                                                                                                                   |
| Red if       | The config returned by `defineUnitTestConfig()` does not report `{ files: true, tests: true }` shuffling.                                                              |
| Mutation     | Change the factory's `sequence` to `{ shuffle: { files: true, tests: false } }`.                                                                                       |
| Verified     | read, 2026-12-11                                                                                                                                                       |
| Status       | tested                                                                                                                                                                 |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the unit factory keeps its
  one shape > runs node with explicit imports, restored mocks and shuffled order"

### RISK-pkg-testcfg-15 — The component GUI suite runs against a previous harness

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                 |
| Failure      | The component factory loses its build step, so a package GUI suite serves the earlier `dist/e2e` bundle and a green run does not describe the current harness. |
| Impact       | 4 (Major): the component suite's result describes a stale bundle; a regression can ship green, and recovery is a rebuild plus a re-run.                        |
| Likelihood   | 2 (Unlikely): a factory edit; the command is one string, and a missing build is silent only while a stale `dist/e2e` exists.                                   |
| Tier         | high                                                                                                                                                           |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                           |
| Red if       | The `webServer.command` of `defineComponentTestConfig` does not run `npm run build:e2e` before `tools/dist/serve.js`.                                          |
| Mutation     | Pass `''` instead of `'npm run build:e2e'` as `createServeCommand`'s first argument in `defineComponentTestConfig`'s `webServer.command`.                      |
| Verified     | read, 2026-12-11                                                                                                                                               |
| Status       | tested                                                                                                                                                         |

**Tests**

- unit — `packages/test-config/tests/unit/web-server.test.ts` — "the web server builds before it
  serves > defineComponentTestConfig runs build:e2e before the serve helper"

### RISK-pkg-testcfg-16 — `testDir` drifts off `./tests/e2e`

| Field        | Value                                                                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                     |
| Failure      | The factory's `testDir` stops meaning the app's `tests/e2e`, so the suite collects specs from a different directory — silently a smaller suite when that directory has some specs — and a spec under `tests/e2e` stops existing for both projects. |
| Impact       | 3 (Moderate): whole specs go dead at once, and the green suite does not name the loss; Playwright's no-tests error only fires when the new directory has no specs at all.                                                                          |
| Likelihood   | 2 (Unlikely): a factory edit; `testDir` is one string, correct today.                                                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                                               |
| Red if       | Either GUI factory returns a config whose `testDir` is not `'./tests/e2e'`.                                                                                                                                                                        |
| Mutation     | Change `defineBrowserTestConfig`'s `testDir` from `'./tests/e2e'` to `'./tests'`.                                                                                                                                                                  |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                             |

**Tests**

- unit — `packages/test-config/tests/unit/web-server.test.ts` — "both GUI factories collect from
  tests/e2e > keeps testDir at tests/e2e"

### RISK-pkg-testcfg-17 — A spec renamed off `.spec.ts` dies silently

| Field        | Value                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                       |
| Failure      | A `.ts` file under `tests/e2e` that still declares Playwright `test(` calls, renamed off the `.spec.ts` suffix, is no longer collected by the Chromium project — the spec never runs and the suite claims coverage it does not have. |
| Impact       | 3 (Moderate): the renamed spec is dead; its behaviour is unproven and the green suite does not name the loss.                                                                                                                        |
| Likelihood   | 2 (Unlikely): every spec carries the suffix today; a rename is a deliberate edit.                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                               |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                                 |
| Red if       | A file under an app's `tests/e2e` whose text declares a Playwright `test(` is not collected by the Chromium project.                                                                                                                 |
| Mutation     | Rename `apps/test-pyramid/tests/e2e/export.spec.ts` to `export-testing.ts` under `tests/e2e`, keeping its `test(` calls.                                                                                                             |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                               |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "%s collects every e2e file
  that declares a test" (generated for each app)

### RISK-pkg-testcfg-18 — A spec outside `tests/e2e` dies silently

| Field        | Value                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                          |
| Failure      | A `.spec.ts` placed outside `tests/e2e` is invisible to both projects, so it never runs and the suite claims coverage it does not have. |
| Impact       | 3 (Moderate): the moved spec is dead; its behaviour is unproven and the green suite does not name the loss.                             |
| Likelihood   | 2 (Unlikely): every spec lives under `tests/e2e` today; the scaffold writes it there.                                                   |
| Tier         | medium                                                                                                                                  |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                    |
| Red if       | A `.spec.ts` under an app's `tests/` outside `tests/e2e` is not reported.                                                               |
| Mutation     | Move `apps/test-pyramid/tests/e2e/visual.spec.ts` into `apps/test-pyramid/tests/unit/`, where neither project collects it.              |
| Verified     | read, 2026-12-11                                                                                                                        |
| Status       | tested                                                                                                                                  |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "%s keeps every spec under
  tests/e2e" (generated for each app)

### RISK-pkg-testcfg-19 — The per-app coverage scan stops finding an app

| Field        | Value                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                  |
| Failure      | `appNames()` finds fewer than the shipped apps (an app loses its `package.json` without the scan noticing), so the per-app collection checks run over a truncated set and a whole app's coverage assurance silently disappears. |
| Impact       | 4 (Major): every per-app check for the lost app is gone while the rest of the suite stays green; recovery is restoring the member and re-running.                                                                               |
| Likelihood   | 1 (Remote): a developer error — deleting or moving an app's `package.json`; no ordinary path reaches it, and the shipped set is stable.                                                                                         |
| Tier         | medium                                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                            |
| Red if       | The scan finds fewer than three apps.                                                                                                                                                                                           |
| Mutation     | Delete `apps/test-pyramid/package.json` so `appNames()` returns two.                                                                                                                                                            |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                          |

**Tests**

- unit — `packages/test-config/tests/unit/project-coverage.test.ts` — "the GUI projects collect the
  specs the tree ships > finds every app with a GUI suite"
