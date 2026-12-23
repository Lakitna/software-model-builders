# Risks - test-config (`harness/test-config`)

The generic vitest test factories and the serve command every workspace member composes: the
unit-tier Vitest factory and the component-tier Playwright factory. The app-shaped GUI factory stays
product-side. The package's unit tier reads the returned configs directly, so a row with no test is
a gap even where every consumer suite is green.

Medium+ totals: 8 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                          | Tier   | Kind           | Status |
| ----------------------------- | ------ | -------------- | ------ |
| `RISK-harness-test-config-01` | medium | test-integrity | tested |
| `RISK-harness-test-config-02` | medium | test-integrity | tested |
| `RISK-harness-test-config-03` | medium | test-integrity | tested |
| `RISK-harness-test-config-04` | medium | test-integrity | tested |
| `RISK-harness-test-config-05` | medium | test-integrity | tested |
| `RISK-harness-test-config-06` | high   | test-integrity | tested |
| `RISK-harness-test-config-07` | medium | test-integrity | tested |
| `RISK-harness-test-config-08` | medium | test-integrity | tested |

### RISK-harness-test-config-01 — The unit tier leaves `node` for a DOM-capable environment

| Field        | Value                                                                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                  |
| Failure      | The unit factory returns an `environment` other than `'node'`, so a DOM-dependent test passes in the tier whose contract is pure logic and the tier boundary the GUI suite is there to keep quietly disappears. |
| Impact       | 3 (Moderate): a test that belongs in the GUI tier is no longer evidence in the unit tier's terms; the failure is invisible until a DOM-dependent module passes quietly.                                         |
| Likelihood   | 2 (Unlikely): only an edit to the factory or a consumer wrapper; every unit config is a one-line call today.                                                                                                    |
| Tier         | medium                                                                                                                                                                                                          |
| Requirements | `REQ-harness-test-config-01`                                                                                                                                                                                    |
| Red if       | The config returned by `defineUnitTestConfig()` does not report `environment: 'node'`.                                                                                                                          |
| Mutation     | Set `environment: 'jsdom'` in `defineUnitTestConfig`.                                                                                                                                                           |
| Verified     | read, 2026-12-21                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                          |

**Tests**

- unit — `harness/test-config/tests/unit/unit-factory.test.ts` — "RISK-harness-test-config-01 the
  unit factory keeps its one shape > runs node with explicit imports, restored mocks and shuffled
  order"

### RISK-harness-test-config-02 — The unit tier stops collecting its tests

| Field        | Value                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                     |
| Failure      | The unit factory's `include` drifts off `tests/unit/**/*.test.ts`, so unit tests stop being collected — silently when some other glob still matches a few, dead when none matches — and the tier's evidence shrinks without a red. |
| Impact       | 3 (Moderate): the uncollected unit tests are dead; their behaviour is unproven and the green suite does not name the loss.                                                                                                         |
| Likelihood   | 2 (Unlikely): a factory edit; every unit config is a one-line call today.                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                             |
| Requirements | `REQ-harness-test-config-01`                                                                                                                                                                                                       |
| Red if       | The config returned by `defineUnitTestConfig()` has an `include` other than `['tests/unit/**/*.test.ts']`.                                                                                                                         |
| Mutation     | Change the factory's `include` to `['tests/unit/config.test.ts']`.                                                                                                                                                                 |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                             |

**Tests**

- unit — `harness/test-config/tests/unit/unit-factory.test.ts` — "RISK-harness-test-config-01 the
  unit factory keeps its one shape > runs node with explicit imports, restored mocks and shuffled
  order"

### RISK-harness-test-config-03 — The unit tier accepts import-less tests

| Field        | Value                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                            |
| Failure      | The factory sets `globals: true`, so a unit test that skips its vitest imports passes and the tier's explicit-import contract is vacuous. |
| Impact       | 3 (Moderate): an import-less test is no longer evidence on the tier's terms; the loss is invisible until a reader catches it.             |
| Likelihood   | 2 (Unlikely): a factory edit; every unit config is a one-line call today.                                                                 |
| Tier         | medium                                                                                                                                    |
| Requirements | `REQ-harness-test-config-01`                                                                                                              |
| Red if       | The config returned by `defineUnitTestConfig()` does not report `globals: false`.                                                         |
| Mutation     | Set `globals: true` in `defineUnitTestConfig`.                                                                                            |
| Verified     | read, 2026-12-21                                                                                                                          |
| Status       | tested                                                                                                                                    |

**Tests**

- unit — `harness/test-config/tests/unit/unit-factory.test.ts` — "RISK-harness-test-config-01 the
  unit factory keeps its one shape > runs node with explicit imports, restored mocks and shuffled
  order"

### RISK-harness-test-config-04 — Leaked mocks pass as restored ones

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                           |
| Failure      | The factory drops `restoreMocks: true`, so a mock leaked into another test passes and the coupling is invisible until the leak happens to expose itself. |
| Impact       | 3 (Moderate): a leaked-mock test is no longer evidence; the failure shows only when the run order or the leak exposes it.                                |
| Likelihood   | 2 (Unlikely): a factory edit; every unit config is a one-line call today.                                                                                |
| Tier         | medium                                                                                                                                                   |
| Requirements | `REQ-harness-test-config-01`                                                                                                                             |
| Red if       | The config returned by `defineUnitTestConfig()` does not report `restoreMocks: true`.                                                                    |
| Mutation     | Set `restoreMocks: false` in `defineUnitTestConfig`.                                                                                                     |
| Verified     | read, 2026-12-21                                                                                                                                         |
| Status       | tested                                                                                                                                                   |

**Tests**

- unit — `harness/test-config/tests/unit/unit-factory.test.ts` — "RISK-harness-test-config-01 the
  unit factory keeps its one shape > runs node with explicit imports, restored mocks and shuffled
  order"

### RISK-harness-test-config-05 — An order-coupled unit test passes

| Field        | Value                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                         |
| Failure      | The factory drops `sequence.shuffle` for files or tests, so a test that only passes because another one ran first is collected-green instead of caught by the shuffle. |
| Impact       | 3 (Moderate): a coupled test is no longer evidence; the failure is invisible until the run order exposes it.                                                           |
| Likelihood   | 2 (Unlikely): a factory edit; every unit config is a one-line call today.                                                                                              |
| Tier         | medium                                                                                                                                                                 |
| Requirements | `REQ-harness-test-config-01`                                                                                                                                           |
| Red if       | The config returned by `defineUnitTestConfig()` does not report `{ files: true, tests: true }` shuffling.                                                              |
| Mutation     | Change the factory's `sequence` to `{ shuffle: { files: true, tests: false } }`.                                                                                       |
| Verified     | read, 2026-12-21                                                                                                                                                       |
| Status       | tested                                                                                                                                                                 |

**Tests**

- unit — `harness/test-config/tests/unit/unit-factory.test.ts` — "RISK-harness-test-config-01 the
  unit factory keeps its one shape > runs node with explicit imports, restored mocks and shuffled
  order"

### RISK-harness-test-config-06 — The component GUI suite runs against a previous harness

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                 |
| Failure      | The component factory loses its build step, so a package GUI suite serves the earlier `dist/e2e` bundle and a green run does not describe the current harness. |
| Impact       | 4 (Major): the component suite's result describes a stale bundle; a regression can ship green, and recovery is a rebuild plus a re-run.                        |
| Likelihood   | 2 (Unlikely): a factory edit; the command is one string, and a missing build is silent only while a stale `dist/e2e` exists.                                   |
| Tier         | high                                                                                                                                                           |
| Requirements | `REQ-harness-test-config-02`                                                                                                                                   |
| Red if       | The `webServer.command` of `defineComponentTestConfig` does not run `npm run build:e2e` before `harness/dist/serve.js`.                                        |
| Mutation     | Pass `''` instead of `'npm run build:e2e'` as `createServeCommand`'s first argument in `defineComponentTestConfig`'s `webServer.command`.                      |
| Verified     | read, 2026-12-21                                                                                                                                               |
| Status       | tested                                                                                                                                                         |

**Tests**

- unit — `harness/test-config/tests/unit/web-server.test.ts` — "RISK-harness-test-config-06 the
  component web server builds before it serves > defineComponentTestConfig runs build:e2e before the
  serve helper"

### RISK-harness-test-config-07 — The component factory's `testDir` drifts off `./tests/e2e`

| Field        | Value                                                                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                 |
| Failure      | The component factory's `testDir` stops meaning the package's `tests/e2e`, so the suite collects specs from a different directory — silently a smaller suite when that directory has some specs — and a spec under `tests/e2e` stops existing for the project. |
| Impact       | 3 (Moderate): whole specs go dead at once, and the green suite does not name the loss; Playwright's no-tests error only fires when the new directory has no specs at all.                                                                                      |
| Likelihood   | 2 (Unlikely): a factory edit; `testDir` is one string, correct today.                                                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                         |
| Requirements | `REQ-harness-test-config-02`                                                                                                                                                                                                                                   |
| Red if       | `defineComponentTestConfig()` returns a config whose `testDir` is not `'./tests/e2e'`.                                                                                                                                                                         |
| Mutation     | Change `defineComponentTestConfig`'s `testDir` from `'./tests/e2e'` to `'./tests'`.                                                                                                                                                                            |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                         |

**Tests**

- unit — `harness/test-config/tests/unit/web-server.test.ts` — "RISK-harness-test-config-07 the
  component GUI factory collects from tests/e2e > keeps testDir at tests/e2e"

### RISK-harness-test-config-08 — The component GUI factory stops running tests in parallel

| Field        | Value                                                                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                     |
| Failure      | The component factory sets `fullyParallel` to `false`, so tests within one package GUI spec file run serially in a single worker and an order-coupled spec that only passes after a sibling test in the same file passes unseen; every consumer suite stays green. |
| Impact       | 3 (Moderate): a coupled package GUI test is no longer evidence; the loss is invisible until the coupling exposes itself.                                                                                                                                           |
| Likelihood   | 2 (Unlikely): a factory edit; the setting is one boolean correct today.                                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                             |
| Requirements | `REQ-harness-test-config-02`                                                                                                                                                                                                                                       |
| Red if       | The config returned by `defineComponentTestConfig()` does not report `fullyParallel: true`.                                                                                                                                                                        |
| Mutation     | Set `fullyParallel: false` in `defineComponentTestConfig`.                                                                                                                                                                                                         |
| Verified     | read, 2026-12-23                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                             |

**Tests**

- unit — `harness/test-config/tests/unit/web-server.test.ts` — "RISK-harness-test-config-08 the
  component GUI factory runs tests in parallel > reports fullyParallel true"
