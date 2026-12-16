# Risks — eslint-config (`eslint-config`)

The one strict flat-config factory every package, app and tool composes. A broken preset is usually
a compile error or a red lint run, so this file records the silent failures: a wrapper that weakens
a rule, a severity that stops the gate failing, an inline disable without a reason, a rule option
that narrows a shared rule, a member no config reaches at all, and a factory edit that drops a
preset layer. `tests/unit/config-contract.test.ts` pins the wrapper and severity failures by reading
every consumer wrapper, including `tools/`, and resolving ESLint's config for a package and a tool
source file; `the root appends no rules block` covers the root consumer (`RISK-pkg-eslintcfg-09`),
`no-console still gates an app source file` covers the factory's console exemption
(`RISK-pkg-eslintcfg-10`), and the fail-closed
`every app and package carries a wrapper and a lint script` case pins the missing-wrapper failure
(`RISK-pkg-eslintcfg-11`). The tools tier is read the same way: the four tool wrappers may carry
only the documented `src/**/*.ts` console block (`RISK-pkg-eslintcfg-08`), a tool directory must
carry a wrapper and a `lint` script (`RISK-pkg-eslintcfg-12`), and a tool's resolved rules stay
off-or-error (`RISK-pkg-eslintcfg-13`). The inline-disable reason (`RISK-pkg-eslintcfg-06`) is read
under `apps/`, `packages/` and `tools/`. The app source file's type-checked rule is pinned
(`RISK-pkg-eslintcfg-14`), and the root tool config's typed-preset opt-in (`RISK-pkg-eslintcfg-03`)
is a recorded low risk with no guard.

Medium+ totals: 13 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                    | Tier   | Kind           | Status   |
| ----------------------- | ------ | -------------- | -------- |
| `RISK-pkg-eslintcfg-01` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-02` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-03` | low    | test-integrity | low_risk |
| `RISK-pkg-eslintcfg-04` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-05` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-06` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-07` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-08` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-09` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-10` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-11` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-12` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-13` | medium | test-integrity | tested   |
| `RISK-pkg-eslintcfg-14` | medium | test-integrity | tested   |

### RISK-pkg-eslintcfg-01 — A wrapper overrides a shared rule and the gate stays green

| Field        | Value                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                             |
| Failure      | A package or app wrapper spreads the shared factory and appends a rule override, so a rule the factory enables is off or downgraded for that member; the factory cannot see the wrapper and the member lints with a weaker ruleset until the defect the rule guards ships.                                 |
| Impact       | 3 (Moderate): the member's lint gate passes while a rule no longer guards it; the defect needs a code fix after review or a shipped regression.                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): every app and package wrapper is a one-line call today; the four `tools/` wrappers add a documented console block the scan allows by name (`RISK-pkg-eslintcfg-08`), and the root appends no rules block (`RISK-pkg-eslintcfg-09`). A developer adding a rule override is a deliberate edit. |
| Tier         | medium                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-pkg-eslintcfg-01`, `REQ-pkg-eslintcfg-03`                                                                                                                                                                                                                                                             |
| Red if       | A package or app wrapper's ESLint config declares a `rules` block that does not come from the shared factory, apart from the four tool wrappers' documented `src/**/*.ts` console exception.                                                                                                               |
| Mutation     | Spread the factory in `apps/test-pyramid/eslint.config.js` and append `{ rules: { 'no-console': 'off' } }`.                                                                                                                                                                                                |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > apps/shift-left-right spreads the factory without appending
  rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > apps/test-automation-mindsets spreads the factory without
  appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > apps/test-pyramid spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/build-config spreads the factory without appending
  rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/builder spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/e2e-support spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/eslint-config spreads the factory without appending
  rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/fonts spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/styles spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/svg spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/test-config spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/theme spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/ui spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > packages/workspace-state spreads the factory without appending
  rules"

### RISK-pkg-eslintcfg-02 — A rule drops from error to warn and `eslint .` exits 0

| Field        | Value                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                     |
| Failure      | A preset bump or a wrapper edit makes an enabled rule a warning instead of an error; `eslint .` prints the warning and exits 0, so a violation passes the lint gate and ships with no failing run. |
| Impact       | 3 (Moderate): a rule stops gating with no failing run; the defect it would have caught reaches review or a shipped build.                                                                          |
| Likelihood   | 2 (Unlikely): the three presets are error/off today and the factory configures severity only for the typed `max-params`; a preset version bump or a new override is needed.                        |
| Tier         | medium                                                                                                                                                                                             |
| Requirements | `REQ-pkg-eslintcfg-01`, `REQ-pkg-eslintcfg-02`                                                                                                                                                     |
| Red if       | Any enabled rule in the config ESLint resolves for a package source file has severity `warn` (1) instead of `error` (2).                                                                           |
| Mutation     | Change `'@typescript-eslint/max-params': ['error', { max: 5 }]` to `['warn', { max: 5 }]` in `src/index.ts`.                                                                                       |
| Verified     | read, 2026-12-02                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                             |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-02 no
  enabled rule resolves to warn > every rule resolved for a package source file is off or error"

### RISK-pkg-eslintcfg-03 — A root tool config in a package without `tsconfigNode` loses the typed preset

| Field        | Value                                                                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                          |
| Failure      | A package that owns a root `*.config.ts` and calls the factory without `tsconfigNode` lints that file with the TypeScript parser but none of the type-checked rules; `theme` and `build-config` are in that state today, so a config mistake the typed preset would reject passes lint. |
| Impact       | 2 (Minor): the config file is one line and a broken one usually fails loudly when the tool loads it; the loss is that file's typed lint coverage.                                                                                                                                       |
| Likelihood   | 3 (Possible): two packages already omit the flag and the factory defaults it off.                                                                                                                                                                                                       |
| Tier         | low                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-pkg-eslintcfg-01`                                                                                                                                                                                                                                                                  |
| Red if       | A package with a root `*.config.ts` resolves fewer type-checked rules for that file than for its `src/**` files.                                                                                                                                                                        |
| Mutation     | Remove `tsconfigNode: true` from `apps/test-pyramid/eslint.config.js`.                                                                                                                                                                                                                  |
| Verified     | run (`pnpm --filter @repo/theme exec eslint --print-config vitest.config.ts`), 2026-12-01 — 11 type-checked rules for the config against 127 for `src/theme.ts`                                                                                                                         |
| Status       | low_risk                                                                                                                                                                                                                                                                                |

**Tests**

### RISK-pkg-eslintcfg-04 — An e2e browser global is missing from the lint scope

| Field        | Value                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                    |
| Failure      | The `tests/e2e/**` block stops declaring a browser global that a serialised `page.evaluate` callback uses, so lint reports the spec as using an undefined name or tells `unicorn/isolated-functions` a falsehood about the scope. |
| Impact       | 3 (Moderate): the lint gate reddens on a correct spec until the config is fixed; no shipped output is wrong, but the gate stops proving the member.                                                                               |
| Likelihood   | 3 (Possible): every new spec that reaches for a different browser API adds a global; the list grows only when one is used.                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                            |
| Requirements | `REQ-pkg-eslintcfg-04`                                                                                                                                                                                                            |
| Red if       | ESLint resolves no `document` global for an app e2e spec.                                                                                                                                                                         |
| Mutation     | Delete `document: 'readonly'` from the `tests/e2e/**` globals in `packages/eslint-config/src/index.ts`.                                                                                                                           |
| Verified     | read, 2026-12-03                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                            |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-04
  browser globals are declared for e2e callbacks > declares document for an app e2e spec"

### RISK-pkg-eslintcfg-05 — A tool config is held to the side-effect rule

| Field        | Value                                                                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                               |
| Failure      | The exemption for `.config.js` and `.config.ts` files is removed, so a Playwright, tsdown or Vitest config that exports a factory call is reported as a top-level side effect and the lint gate reddens on a correct config. |
| Impact       | 3 (Moderate): a correct tool config fails lint; the workaround is to add the exemption back, and no shipped output is wrong.                                                                                                 |
| Likelihood   | 2 (Unlikely): only a preset or factory edit reaches it; the exemption ships today.                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                       |
| Requirements | `REQ-pkg-eslintcfg-05`                                                                                                                                                                                                       |
| Red if       | `unicorn/no-top-level-side-effects` resolves to anything but off for a root or `scripts/` tool config file.                                                                                                                  |
| Mutation     | Delete the config-files block that sets `'unicorn/no-top-level-side-effects': 'off'`.                                                                                                                                        |
| Verified     | read, 2026-12-03                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                       |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-05 tool
  configs are exempt from the side-effect rule > turns the side-effect rule off for a root config"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-05 tool
  configs are exempt from the side-effect rule > turns the side-effect rule off for a nested script
  config and keeps the typed preset"

### RISK-pkg-eslintcfg-06 — An inline disable silences a rule without a reason

| Field        | Value                                                                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                              |
| Failure      | A source or test file under `apps/`, `packages/` or `tools/` carries an `eslint-disable` or `eslint-disable-next-line` with no reason on the same line or the line above it, so a rule stops guarding that code and `eslint .` stays green. |
| Impact       | 3 (Moderate): a rule the factory enables no longer guards the line; the defect it would have caught reaches review or a shipped build.                                                                                                      |
| Likelihood   | 3 (Possible): disable comments are already used in source and tests, so adding one is an ordinary edit; a test reads the reason under `apps/`, `packages/` and `tools/`.                                                                    |
| Tier         | medium                                                                                                                                                                                                                                      |
| Requirements | `REQ-pkg-eslintcfg-02`                                                                                                                                                                                                                      |
| Red if       | A source or test file under `apps/`, `packages/` or `tools/` carries an inline ESLint disable with no reason on the same line or the line above it, and `eslint .` exits 0.                                                                 |
| Mutation     | Remove the `-- a record stores JSON null for an absent path.` suffix from the disable comment at `packages/workspace-state/src/tree-state.ts:71`; the disable remains and `unexcusedDisables()` reports it.                                 |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                      |

**Tests**

- unit — `packages/eslint-config/tests/unit/disable-reasons.test.ts` — "RISK-pkg-eslintcfg-06 an
  inline disable carries a reason > every inline disable has a reason on the same line or the line
  above"

### RISK-pkg-eslintcfg-07 — The factory hand-tunes a rule and narrows the shared preset

| Field        | Value                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                |
| Failure      | The factory gives an enabled rule an options object beyond the documented `max-params` limit, so the rule is narrower for every consumer while its severity stays `error` and the config-contract test stays green.           |
| Impact       | 3 (Moderate): a rule the factory claims to run as published no longer guards the case the option excludes; a defect reaches review or a shipped build.                                                                        |
| Likelihood   | 2 (Unlikely): the factory is edited deliberately, and `max-params` is the one documented exception.                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                        |
| Requirements | `REQ-pkg-eslintcfg-01`                                                                                                                                                                                                        |
| Red if       | The factory's own `rules` blocks give an enabled rule an options object, apart from the `@typescript-eslint/max-params` limit.                                                                                                |
| Mutation     | Add `'@typescript-eslint/no-explicit-any': ['error', { ignoreRestArgs: true }]` to the `@typescript-eslint` rules block in `src/index.ts`; the resolved severity is still `2` and the source carries a second options object. |
| Verified     | read, 2026-12-07                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                        |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-07 the
  factory hand-tunes no rule options > every array-valued rule is the documented max-params limit"

### RISK-pkg-eslintcfg-08 — A tool wrapper appends a rules block the scan does not sanction

| Field        | Value                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                             |
| Failure      | A `tools/<name>` wrapper appends a `rules` block beyond the documented `src/**/*.ts` console exception, so a rule the factory enables is off or downgraded for that tool; the wrapper scan sanctions only the exact console block, and the tool lints weaker while `eslint .` stays green. |
| Impact       | 3 (Moderate): a rule the factory enables stops guarding a tool's source; the defect it would have caught reaches review or a shipped CLI, and the recovery is a code fix.                                                                                                                  |
| Likelihood   | 2 (Unlikely): every tool wrapper is a one-line factory call plus the documented console block today; a new override is a deliberate edit.                                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-pkg-eslintcfg-01`, `REQ-pkg-eslintcfg-03`                                                                                                                                                                                                                                             |
| Red if       | A `tools/<name>/eslint.config.js` declares a `rules` block that is not the exact `files: ['src/**/*.ts']` + `rules: { 'no-console': 'off' }` console exception, and the contract suite is green.                                                                                           |
| Mutation     | Add `{ rules: { 'max-lines': 'off' } }` to `tools/build/eslint.config.js`; `withoutToolConsoleBlocks` removes only the sanctioned console block, so the scan's `remaining` still matches `RULES_PROPERTY` and the `tools/build` case reds.                                                 |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > tools/board spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > tools/build spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > tools/gate spreads the factory without appending rules"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > tools/scaffold spreads the factory without appending rules"

### RISK-pkg-eslintcfg-09 — The root config appends a rules block and the shell's own suites lint weaker

| Field        | Value                                                                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                       |
| Failure      | The root `eslint.config.js` spreads the factory and appends a `rules` block; the root `eslint .` is the lint owner for the root config files and for `tests/workspace` and `tests/site`, so a rule stops guarding the shell's own gates and build configs while the run stays green. |
| Impact       | 3 (Moderate): a rule the factory enables stops guarding the shell's own gate suites and config files; recovery is a one-line revert after review or a shipped regression.                                                                                                            |
| Likelihood   | 2 (Unlikely): the root config is a one-line factory spread today; an appended block is a deliberate edit.                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                               |
| Requirements | `REQ-pkg-eslintcfg-01`, `REQ-pkg-eslintcfg-03`                                                                                                                                                                                                                                       |
| Red if       | The root `eslint.config.js` declares a `rules` block that does not come from the factory, and `eslint .` is green.                                                                                                                                                                   |
| Mutation     | Append `{ rules: { 'no-console': 'off' } }` to `eslint.config.js`.                                                                                                                                                                                                                   |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-01 the
  wrapper appends no rules block > the root appends no rules block"

### RISK-pkg-eslintcfg-10 — The factory's no-console exemption widens to every source file

| Field        | Value                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                     |
| Failure      | The factory's `{ files: ['src/index.ts'], rules: { 'no-console': 'off' } }` exemption widens to `src/**` (or otherwise covers a non-entry source), so `no-console` stops gating app and package source and `eslint .` stays green. |
| Impact       | 3 (Moderate): console calls in app and package source pass the lint gate; the defect reaches review or a shipped build and recovery is a code fix.                                                                                 |
| Likelihood   | 2 (Unlikely): the exemption is one line at its documented `src/index.ts` scope; only a factory edit reaches it.                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-eslintcfg-01`, `REQ-pkg-eslintcfg-03`                                                                                                                                                                                     |
| Red if       | `no-console` resolves to `off` for an app or package `src/**` file other than its `src/index.ts` entry.                                                                                                                            |
| Mutation     | Change `files: ['src/index.ts']` to `files: ['src/**']` in the `no-console` exemption in `packages/eslint-config/src/index.ts`.                                                                                                    |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                             |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-02 no
  enabled rule resolves to warn > no-console still gates an app source file"

### RISK-pkg-eslintcfg-11 — An app or package with no wrapper or lint script lints under no ruleset

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                          |
| Failure      | A workspace app or package carries no `eslint.config.js`, or a member's manifest carries no `lint` script; the root `eslint .` ignores `apps/**` and `packages/**`, and `pnpm -r lint` skips a member with no script, so that member's source and tests are linted by no ruleset. `packages/typescript-config` is the one documented exception, and a new package joins it by omission. |
| Impact       | 3 (Moderate): the member's source and tests run under no rules at all; the defect needs a code fix after review or a shipped regression.                                                                                                                                                                                                                                                |
| Likelihood   | 3 (Possible): one member is already in that state as the documented exception, and a new package needs only to omit the wrapper.                                                                                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-pkg-eslintcfg-03`                                                                                                                                                                                                                                                                                                                                                                  |
| Red if       | An `apps/<name>` or `packages/<name>` directory outside the documented exception carries no `eslint.config.js` (or no `lint` script) and the contract suite is green.                                                                                                                                                                                                                   |
| Mutation     | Add `packages/foo/` with no `eslint.config.js`; the fail-closed case lists it and reds.                                                                                                                                                                                                                                                                                                 |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-11 every
  app and package carries a wrapper > every app and package carries a wrapper and a lint script"

### RISK-pkg-eslintcfg-12 — A tool member escapes the lint run

| Field        | Value                                                                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                       |
| Failure      | A `tools/<name>` directory carries no `eslint.config.js`, or a tool with a wrapper carries no `lint` script; the root `eslint .` ignores `tools/**`, and `pnpm -r lint` skips a member with no script, so the tool's source and tests are linted by no ruleset while the contract suite stays green. |
| Impact       | 3 (Moderate): the tool's source runs under no rules while the gate stays green; the defect it would have caught reaches review or a shipped CLI, and the recovery is a code fix.                                                                                                                     |
| Likelihood   | 2 (Unlikely): all four tools carry a wrapper and a `lint` script today; a new tool needs a deliberate omission.                                                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                                                               |
| Requirements | `REQ-pkg-eslintcfg-01`, `REQ-pkg-eslintcfg-03`                                                                                                                                                                                                                                                       |
| Red if       | A `tools/<name>` directory carries no `eslint.config.js`, or a tool with a wrapper declares no `lint` script, and the contract suite is green.                                                                                                                                                       |
| Mutation     | Add `tools/foo/` with no `eslint.config.js` — `every tool directory carries a wrapper` lists it and reds; or add `tools/foo/eslint.config.js` whose `tools/foo/package.json` declares no `lint` script - the same case lists it and reds at `expect(missing).toStrictEqual([])`.                     |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-08 the
  tools tier is read by the contract tier > every tool directory carries a wrapper"

### RISK-pkg-eslintcfg-13 — A tool's resolved config downgrades an enabled rule to warn

| Field        | Value                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                     |
| Failure      | A preset bump or a tool wrapper edit makes an enabled rule a warning instead of an error for a tool's source; `eslint .` prints the warning and exits 0, so a violation passes the tool's lint gate and ships with no failing run. |
| Impact       | 3 (Moderate): a rule stops gating a tool's source with no failing run; the defect it would have caught reaches review or a shipped CLI.                                                                                            |
| Likelihood   | 2 (Unlikely): the tool configs resolve error/off today, and a wrapper override or a preset version bump is a deliberate edit.                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-eslintcfg-01`, `REQ-pkg-eslintcfg-02`                                                                                                                                                                                     |
| Red if       | A rule resolved for a `tools/<name>/src/**/*.ts` file has severity `warn` (1) instead of `off` (0) or `error` (2).                                                                                                                 |
| Mutation     | Change the sanctioned console block in `tools/gate/eslint.config.js` to `rules: { 'no-console': ['warn'] }`; the severity loop resolves `1` for `tools/gate/src/index.ts` and reds at the `[0, 2]` assertion.                      |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                             |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-08 the
  tools tier is read by the contract tier > every rule resolved for a tool source file is off or
  error"

### RISK-pkg-eslintcfg-14 — The factory drops the typed preset for source and tests

| Field        | Value                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                             |
| Failure      | The factory's `src/**/*.ts` and `tests/**/*.ts` block stops extending `tseslint.configs.all`, so every type-checked rule is off or absent for every member's source and tests; the severity loop checks only off-or-error and names no typed rule, so `eslint .` stays green while the whole typed layer stops guarding.                   |
| Impact       | 3 (Moderate): every type-checked rule stops gating every member with no failing run; the defects they would have caught reach review or a shipped build, and the recovery is a code fix.                                                                                                                                                   |
| Likelihood   | 2 (Unlikely): the block extends the preset today; removing the `extends` is a deliberate factory edit.                                                                                                                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-pkg-eslintcfg-01`                                                                                                                                                                                                                                                                                                                     |
| Red if       | A type-checked rule (`@typescript-eslint/no-floating-promises`, or any other rule that needs project information) resolves to `off` or absent for a member's `src/**` file, and the contract suite is green.                                                                                                                               |
| Mutation     | Delete `extends: [tseslint.configs.all],` from the `src/**/*.ts` block in `packages/eslint-config/src/index.ts`; `keeps a type-checked rule for an app source file` reds at `@typescript-eslint/no-floating-promises` resolving to `undefined`, while the severity loop stays green because it iterates only the rules that still resolve. |
| Verified     | read, 2026-12-16                                                                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-02 no
  enabled rule resolves to warn > keeps a type-checked rule for an app source file"
