# Risks — eslint-config (`eslint-config`)

The one strict flat-config factory every package and app composes. A broken preset is usually a
compile error or a red lint run, so this file records the silent failures: a wrapper that weakens a
rule, a severity that stops the gate failing, an inline disable without a reason, a rule option that
narrows a shared rule, and a root tool config that loses its typed rules.
`tests/unit/config-contract.test.ts` pins the wrapper and severity failures by reading every
consumer wrapper and resolving ESLint's config; the root tool config's typed-preset opt-in
(`RISK-pkg-eslintcfg-03`), the inline-disable reason (`RISK-pkg-eslintcfg-06`) and the option
exemption (`RISK-pkg-eslintcfg-07`) have no test, so they remain gaps.

Medium+ totals: 4 tested · 0 partial · 2 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                    | Tier   | Kind           | Status |
| ----------------------- | ------ | -------------- | ------ |
| `RISK-pkg-eslintcfg-01` | medium | test-integrity | tested |
| `RISK-pkg-eslintcfg-02` | medium | test-integrity | tested |
| `RISK-pkg-eslintcfg-03` | low    | test-integrity | gap    |
| `RISK-pkg-eslintcfg-04` | medium | test-integrity | tested |
| `RISK-pkg-eslintcfg-05` | medium | test-integrity | tested |
| `RISK-pkg-eslintcfg-06` | medium | test-integrity | gap    |
| `RISK-pkg-eslintcfg-07` | medium | test-integrity | gap    |

### RISK-pkg-eslintcfg-01 — A wrapper overrides a shared rule and the gate stays green

| Field        | Value                                                                                                                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                   |
| Failure      | A package or app wrapper spreads the shared factory and appends a rule override, so a rule the factory enables is off or downgraded for that member; the factory cannot see the wrapper and the member lints with a weaker ruleset until the defect the rule guards ships.       |
| Impact       | 3 (Moderate): the member's lint gate passes while a rule no longer guards it; the defect needs a code fix after review or a shipped regression.                                                                                                                                  |
| Likelihood   | 2 (Unlikely): every wrapper is a one-line call today; only the root config and `e2e-support` append a block, `e2e-support` adds globals only, and the root's `no-console` exception is `.agents`-scoped and sanctioned. A developer adding a rule override is a deliberate edit. |
| Tier         | medium                                                                                                                                                                                                                                                                           |
| Requirements | `REQ-pkg-eslintcfg-01`, `REQ-pkg-eslintcfg-03`                                                                                                                                                                                                                                   |
| Red if       | A consumer's ESLint wrapper declares a `rules` block that does not come from the shared factory, apart from the root's documented `.agents/**/*.mjs` console exception.                                                                                                          |
| Mutation     | Spread the factory in `apps/test-pyramid/eslint.config.js` and append `{ rules: { 'no-console': 'off' } }`.                                                                                                                                                                      |
| Verified     | read, 2026-12-02                                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                           |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "%s spreads the factory
  without appending rules" (generated for each wrapper)
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "no-console still gates an
  app source file"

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

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "every rule resolved for a
  package source file is off or error"
- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "keeps the documented
  off-list off in a package source file"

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
| Status       | gap                                                                                                                                                                                                                                                                                     |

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
| Red if       | `unicorn/no-top-level-side-effects` resolves to anything but off for a root config file.                                                                                                                                     |
| Mutation     | Delete the config-files block that sets `'unicorn/no-top-level-side-effects': 'off'`.                                                                                                                                        |
| Verified     | read, 2026-12-03                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                       |

**Tests**

- unit — `packages/eslint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-eslintcfg-05 tool
  configs are exempt from the side-effect rule > turns the side-effect rule off for a root config"

### RISK-pkg-eslintcfg-06 — An inline disable silences a rule without a reason

| Field        | Value                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                      |
| Failure      | A source or test file carries an `eslint-disable` or `eslint-disable-next-line` with no reason on the line above it, so a rule stops guarding that code and `eslint .` stays green. |
| Impact       | 3 (Moderate): a rule the factory enables no longer guards the line; the defect it would have caught reaches review or a shipped build.                                              |
| Likelihood   | 3 (Possible): disable comments are already used in source and tests, so adding one is an ordinary edit, and no gate reads the reason.                                               |
| Tier         | medium                                                                                                                                                                              |
| Requirements | `REQ-pkg-eslintcfg-02`                                                                                                                                                              |
| Red if       | A source or test file carries an inline ESLint disable with no reason on the line above it, and `eslint .` exits 0.                                                                 |
| Mutation     | Delete the reason comment above `packages/svg/src/noise.ts:15`; the disable remains and the lint gate stays green.                                                                  |
| Verified     | read, 2026-12-04                                                                                                                                                                    |
| Status       | gap                                                                                                                                                                                 |

**Tests**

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
| Verified     | read, 2026-12-04                                                                                                                                                                                                              |
| Status       | gap                                                                                                                                                                                                                           |

**Tests**
