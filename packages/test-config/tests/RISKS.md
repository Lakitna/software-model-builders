# Risks — test-config (`test-config`)

The vitest and Playwright factories every builder app and package composes. The shared suites prove
the app behaviour; this file owns the defaults that decide what those suites collect and what they
run against. The cross-engine comparator itself is `RISK-pkg-e2e-04`; the rows below own the
defaults that decide which specs Firefox runs and whether a spec is collected at all. The package
has no unit tier today, so a row with no test is a gap even where every consumer suite is green.

Medium+ totals: 0 tested · 0 partial · 4 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                  | Tier   | Kind           | Status |
| --------------------- | ------ | -------------- | ------ |
| `RISK-pkg-testcfg-01` | high   | test-integrity | gap    |
| `RISK-pkg-testcfg-02` | medium | test-integrity | gap    |
| `RISK-pkg-testcfg-03` | high   | test-integrity | gap    |
| `RISK-pkg-testcfg-04` | low    | visual         | gap    |
| `RISK-pkg-testcfg-05` | medium | test-integrity | gap    |

### RISK-pkg-testcfg-01 — Firefox runs only the default visual spec

| Field        | Value                                                                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                       |
| Failure      | The Firefox project runs only `crossEngineSpecs`, which defaults to `**/visual.spec.ts`; `shift-left-right`'s export spec already reads the captured bytes the way the cross-engine visual suite does and still runs Chromium-only, so a Firefox-only defect in the export path passes the GUI gate. |
| Impact       | 4 (Major): the second engine is claimed but not exercised for that behaviour; a user of that engine hits a bug the suite said was absent, and recovery is a code fix and a fresh run.                                                                                                                |
| Likelihood   | 4 (Likely): `shift-left-right`'s `export.spec.ts` is in that state today; it uses `captureDownloads`, the helper that made `test-pyramid`'s exports safe on both engines, and the app's `playwright.config.ts` does not list it.                                                                     |
| Tier         | high                                                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                                                                                                 |
| Red if       | `shift-left-right`'s `export.spec.ts` is not collected by that app's Firefox project, or the default list no longer names the visual suite.                                                                                                                                                          |
| Mutation     | The current `apps/shift-left-right/playwright.config.ts` omits `crossEngineSpecs`, so its export spec runs on Chromium alone; the factory default `crossEngineSpecs = []` is the regression the same test must also catch.                                                                           |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                                                                     |
| Status       | gap                                                                                                                                                                                                                                                                                                  |

**Tests**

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
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                                               |
| Status       | gap                                                                                                                                                                                                                                                                            |

**Tests**

### RISK-pkg-testcfg-03 — The GUI suite runs against the previous bundle

| Field        | Value                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                     |
| Failure      | The GUI factory's web-server command loses its build step (or a consumer replaces it), so the suite serves `dist/web` from an earlier build and a green run is not evidence of the current source. |
| Impact       | 4 (Major): the whole GUI suite's result describes a stale bundle; a regression can ship green, and recovery is a rebuild plus a re-run.                                                            |
| Likelihood   | 2 (Unlikely): a factory edit; the command is one string, and a missing build is silent only while a stale `dist` exists.                                                                           |
| Tier         | high                                                                                                                                                                                               |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                               |
| Red if       | The `webServer.command` of `defineBrowserTestConfig` or `defineComponentTestConfig` does not run the app's build before `serve.mjs`.                                                               |
| Mutation     | Change the app factory's command to `node ../../scripts/serve.mjs dist/web ${portText}`.                                                                                                           |
| Verified     | read, 2026-12-01                                                                                                                                                                                   |
| Status       | gap                                                                                                                                                                                                |

**Tests**

### RISK-pkg-testcfg-04 — The 1× raster pin is dropped and baselines are reseeded at the monitor's scale

| Field        | Value                                                                                                                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | visual                                                                                                                                                                                                                                                            |
| Failure      | The 1× raster pin is dropped — `deviceScaleFactor: 1` or Firefox's `layout.css.devPixelsPerPx` — so a scaled monitor captures at 2×; the first run reds, but a developer can reseed the baselines and commit a matrix that no longer matches the pinned contract. |
| Impact       | 2 (Minor): the app still renders; the baselines are at the wrong scale and the visual suite no longer proves the 1× surface.                                                                                                                                      |
| Likelihood   | 2 (Unlikely): needs a factory edit on a scaled machine.                                                                                                                                                                                                           |
| Tier         | low                                                                                                                                                                                                                                                               |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                                                                              |
| Red if       | The resolved config's `use.deviceScaleFactor` is not 1, or the Firefox project's `layout.css.devPixelsPerPx` is not `1`.                                                                                                                                          |
| Mutation     | Delete `deviceScaleFactor: 1` from the factory's `use`.                                                                                                                                                                                                           |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                                  |
| Status       | gap                                                                                                                                                                                                                                                               |

**Tests**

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
| Mutation     | Change the factory's `testMatch` to `['**/visual.spec.ts']`.                                                                                                                          |
| Verified     | read, 2026-12-01                                                                                                                                                                      |
| Status       | gap                                                                                                                                                                                   |

**Tests**
