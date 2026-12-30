# Risks — harness-oxlint-config (`oxlint-config`)

The one portable, category-first strict oxlint config factory every consumer composes. A broken
preset is usually a red lint run, so this file records the silent failures: a category, plugin set
or limit drifts from the owner's strict base, the factory ignores a caller option or embeds a
repo-specific exception, and an inline disable silences a rule without a reason.

Medium+ totals: 11 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                        | Tier   | Kind           | Status |
| --------------------------- | ------ | -------------- | ------ |
| `RISK-harness-oxlintcfg-01` | medium | test-integrity | tested |
| `RISK-harness-oxlintcfg-02` | medium | test-integrity | tested |
| `RISK-harness-oxlintcfg-03` | medium | test-integrity | tested |
| `RISK-harness-oxlintcfg-04` | medium | test-integrity | tested |
| `RISK-harness-oxlintcfg-05` | medium | test-integrity | tested |
| `RISK-harness-oxlintcfg-06` | medium | test-integrity | tested |
| `RISK-harness-oxlintcfg-07` | medium | test-integrity | tested |
| `RISK-harness-oxlintcfg-08` | medium | test-integrity | tested |
| `RISK-harness-oxlintcfg-09` | medium | test-integrity | tested |
| `RISK-harness-oxlintcfg-10` | medium | test-integrity | tested |
| `RISK-harness-oxlintcfg-11` | medium | test-integrity | tested |

### RISK-harness-oxlintcfg-01 — An inline disable silences a rule without a reason

| Field        | Value                                                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                   |
| Failure      | A source or test file under `apps/`, `harness/`, `packages/` or `tools/` carries an `oxlint-disable` or `eslint-disable` directive with no reason on the same line or the line above it, so a rule stops guarding that code and the lint run stays green.        |
| Impact       | 3 (Moderate): a rule the factory enables no longer guards the line; the defect it would have caught reaches review or a shipped build.                                                                                                                           |
| Likelihood   | 3 (Possible): disable directives are already used in source and tests, so adding one is an ordinary edit; a test reads the reason under `apps/`, `harness/`, `packages/` and `tools/`.                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                           |
| Requirements | `REQ-harness-oxlintcfg-03`                                                                                                                                                                                                                                       |
| Red if       | A source or test file under `apps/`, `harness/`, `packages/` or `tools/` carries an inline `oxlint-disable` or `eslint-disable` with no reason on the same line or the line above it.                                                                            |
| Mutation     | Remove the `-- a record stores JSON null for an absent path.` suffix from the `oxlint-disable-next-line unicorn/no-null` comment in `fileDigest()` at `harness/workspace-state/src/tree-state.ts:103`; the disable remains and `unexcusedDisables()` reports it. |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                           |

**Tests**

- unit — `harness/oxlint-config/tests/unit/disable-reasons.test.ts` — "RISK-harness-oxlintcfg-01 an
  inline disable carries a reason > every inline disable has a reason on the same line or the line
  above"

### RISK-harness-oxlintcfg-02 — A category drifts from the strict base

| Field        | Value                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                         |
| Failure      | A non-nursery category stops being `error`, or `nursery` turns on, so every consumer's lint pass silently changes strictness with no failing run.      |
| Impact       | 3 (Moderate): a rule stops gating every consumer, or nursery findings start failing every consumer; a preset edit recovers.                            |
| Likelihood   | 2 (Unlikely): the category table is a small constant object; an edit is deliberate.                                                                    |
| Tier         | medium                                                                                                                                                 |
| Requirements | `REQ-harness-oxlintcfg-01`                                                                                                                             |
| Red if       | `strictConfig()` does not return the six non-nursery categories at `error` and `nursery` at `off`.                                                     |
| Mutation     | Change `BASE_CATEGORIES.nursery` to `'error'` in `harness/oxlint-config/src/index.ts`; the category case reds at `toStrictEqual(EXPECTED_CATEGORIES)`. |
| Verified     | read, 2026-12-20                                                                                                                                       |
| Status       | tested                                                                                                                                                 |

**Tests**

- unit — `harness/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-harness-oxlintcfg-02 the
  base sets the six strict categories to error and nursery to off > sets the six strict categories
  to error and nursery to off"

### RISK-harness-oxlintcfg-03 — The plugin set drifts from the confirmed base

| Field        | Value                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                             |
| Failure      | The factory enables a plugin outside the confirmed set (`eslint`, `typescript`, `unicorn`, `oxc`) or drops one, so every consumer's lint pass silently changes strictness. |
| Impact       | 3 (Moderate): a rule stops gating every consumer, or an unwanted plugin starts reporting; a preset edit recovers.                                                          |
| Likelihood   | 2 (Unlikely): the plugin list is a small constant array; an edit is deliberate.                                                                                            |
| Tier         | medium                                                                                                                                                                     |
| Requirements | `REQ-harness-oxlintcfg-01`                                                                                                                                                 |
| Red if       | `strictConfig().plugins` is not exactly `eslint`, `typescript`, `unicorn`, `oxc`.                                                                                          |
| Mutation     | Add `'import'` to `BASE_PLUGINS` in `harness/oxlint-config/src/index.ts`; the plugin case reds at `toStrictEqual(EXPECTED_PLUGINS)`.                                       |
| Verified     | read, 2026-12-20                                                                                                                                                           |
| Status       | tested                                                                                                                                                                     |

**Tests**

- unit — `harness/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-harness-oxlintcfg-03 the
  base enables the confirmed plugin set > enables exactly the confirmed plugin set and never
  nursery"

### RISK-harness-oxlintcfg-04 — A documented limit drifts or the base gains a rule exception

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                |
| Failure      | `complexity` or `max-params` changes from its documented limit, or the base rules gain another entry or exception, so every consumer lints at a silently different threshold. |
| Impact       | 3 (Moderate): a rule stops gating every consumer or gates at a new threshold; a preset edit recovers.                                                                         |
| Likelihood   | 2 (Unlikely): the base rules object carries two documented entries; an edit is deliberate.                                                                                    |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-harness-oxlintcfg-01`                                                                                                                                                    |
| Red if       | `strictConfig().rules` is not exactly `complexity` at `max` 20 and `max-params` at `max` 5.                                                                                   |
| Mutation     | Change `MAX_PARAMS_LIMIT` from `5` to `4` in `harness/oxlint-config/src/index.ts`; the limits case reds at `toStrictEqual` of the two-entry rules object.                     |
| Verified     | read, 2026-12-20                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |

**Tests**

- unit — `harness/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-harness-oxlintcfg-04 the
  base caps complexity and max-params > caps complexity at 20 and core max-params at 5 with no
  default exceptions"

### RISK-harness-oxlintcfg-05 — The portable factory embeds a repo path or rule exception

| Field        | Value                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                             |
| Failure      | The portable factory embeds a repo path, directory glob or workspace-specific rule exception in its base output or source, so the package stops being reusable outside this workspace.                     |
| Impact       | 3 (Moderate): the portable package stops being reusable outside this workspace; a one-line restore recovers.                                                                                               |
| Likelihood   | 2 (Unlikely): the base is a small repo-agnostic constant object and a token scan reads the source; an embedding edit is deliberate.                                                                        |
| Tier         | medium                                                                                                                                                                                                     |
| Requirements | `REQ-harness-oxlintcfg-01`                                                                                                                                                                                 |
| Red if       | `strictConfig()` output or `src/index.ts` carries a repo token (`apps/`, `harness/`, `packages/`, `tools/`, `tests/`), or `strictConfig()` returns a non-empty `ignorePatterns`, `overrides` or `options`. |
| Mutation     | Set `ignorePatterns: ['apps/**']` in the returned config in `harness/oxlint-config/src/index.ts`; the portability case reds at `expect(config.ignorePatterns).toStrictEqual([])`.                          |
| Verified     | read, 2026-12-20                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                     |

**Tests**

- unit — `harness/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-harness-oxlintcfg-05 the
  base embeds no repo path or rule exception > embeds no repo path or rule exception in the base
  config or factory source"

### RISK-harness-oxlintcfg-06 — The factory ignores the caller's `ignores` option

| Field        | Value                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                    |
| Failure      | The factory ignores the caller's `ignores` option, so a consumer's ignore patterns never reach the returned config and a path it meant to exclude keeps being linted.                             |
| Impact       | 3 (Moderate): a consumer's documented ignore pattern is lost; a factory edit and rerun recovers.                                                                                                  |
| Likelihood   | 2 (Unlikely): the ignores spread is one line today; a refactor that drops it is deliberate.                                                                                                       |
| Tier         | medium                                                                                                                                                                                            |
| Requirements | `REQ-harness-oxlintcfg-02`                                                                                                                                                                        |
| Red if       | `strictConfig({ ignores: [...] }).ignorePatterns` omits a caller ignore pattern.                                                                                                                  |
| Mutation     | Replace `ignorePatterns: [...(options.ignores ?? [])]` with `ignorePatterns: []` in `harness/oxlint-config/src/index.ts`; the caller-ignores case reds at `toStrictEqual(['apps/**', 'tmp/**'])`. |
| Verified     | read, 2026-12-20                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                            |

**Tests**

- unit — `harness/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-harness-oxlintcfg-06 the
  caller owns ignores > applies caller ignores as ignore patterns"

### RISK-harness-oxlintcfg-07 — The factory ignores the caller's `rules` option

| Field        | Value                                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                            |
| Failure      | The factory ignores the caller's `rules` option, so a consumer's documented rule exception never reaches the returned config and the rule keeps gating the consumer's code.                                                               |
| Impact       | 3 (Moderate): a consumer's documented rule exception is lost; a factory edit and rerun recovers.                                                                                                                                          |
| Likelihood   | 2 (Unlikely): the caller merge is one `Object.assign` call today (`Object.assign(rules, options.rules)`); a refactor that drops it is deliberate.                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                    |
| Requirements | `REQ-harness-oxlintcfg-02`                                                                                                                                                                                                                |
| Red if       | `strictConfig({ rules: { 'oxc/no-async-await': 'off' } }).rules` lacks the caller rule.                                                                                                                                                   |
| Mutation     | Replace `rules: Object.assign(rules, options.rules)` with `rules: Object.assign(rules)` in `strictConfig` (`harness/oxlint-config/src/index.ts`); the caller-rules case reds at `expect(config.rules['oxc/no-async-await']).toBe('off')`. |
| Verified     | read, 2026-12-20                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                    |

**Tests**

- unit — `harness/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-harness-oxlintcfg-07 /
  RISK-harness-oxlintcfg-08 the caller owns rules over the base limits > merges caller rules over
  the base limits without dropping them"

### RISK-harness-oxlintcfg-08 — Merging caller rules drops a base limit

| Field        | Value                                                                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                       |
| Failure      | Merging the caller's `rules` drops the base `complexity` or `max-params` limit, so a consumer that adds one rule exception loses the base threshold and its lint pass silently weakens.                                                                              |
| Impact       | 3 (Moderate): a base rule stops gating every consumer that passes any rule option; a factory edit and rerun recovers.                                                                                                                                                |
| Likelihood   | 2 (Unlikely): the seeded base rules are merged before the caller rules today (`Object.assign(rules, options.rules)`); an edit that drops the base entries is deliberate.                                                                                             |
| Tier         | medium                                                                                                                                                                                                                                                               |
| Requirements | `REQ-harness-oxlintcfg-02`                                                                                                                                                                                                                                           |
| Red if       | `strictConfig({ rules: { 'oxc/no-async-await': 'off' } }).rules` lacks `complexity` at `max` 20 or `max-params` at `max` 5.                                                                                                                                          |
| Mutation     | Replace `rules: Object.assign(rules, options.rules)` with `rules: Object.assign({}, options.rules)` in `strictConfig` (`harness/oxlint-config/src/index.ts`); the caller-rules case reds at `expect(config.rules.complexity).toStrictEqual(['error', { max: 20 }])`. |
| Verified     | read, 2026-12-20                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                               |

**Tests**

- unit — `harness/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-harness-oxlintcfg-07 /
  RISK-harness-oxlintcfg-08 the caller owns rules over the base limits > merges caller rules over
  the base limits without dropping them"

### RISK-harness-oxlintcfg-09 — The factory ignores the caller's `overrides` option

| Field        | Value                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                     |
| Failure      | The factory ignores the caller's `overrides` option, so a consumer's documented override block never reaches the returned config and its rule exception does not apply.            |
| Impact       | 3 (Moderate): a consumer's documented override is lost; a factory edit and rerun recovers.                                                                                         |
| Likelihood   | 2 (Unlikely): the overrides map is one expression today; a refactor that drops it is deliberate.                                                                                   |
| Tier         | medium                                                                                                                                                                             |
| Requirements | `REQ-harness-oxlintcfg-02`                                                                                                                                                         |
| Red if       | `strictConfig({ overrides: [...] }).overrides` omits a caller override.                                                                                                            |
| Mutation     | Return `overrides: []` instead of mapping `options.overrides` in `harness/oxlint-config/src/index.ts`; the caller-overrides case reds at `toStrictEqual` of the expected override. |
| Verified     | read, 2026-12-20                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                             |

**Tests**

- unit — `harness/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-harness-oxlintcfg-09 the
  caller owns overrides > appends caller overrides and copies their arrays and rule tables"

### RISK-harness-oxlintcfg-10 — The factory ignores the caller's linter `options`

| Field        | Value                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                           |
| Failure      | The factory ignores the caller's linter `options`, so a consumer that requests `typeAware` lints without type-aware rules while the run stays green.                                                     |
| Impact       | 3 (Moderate): a consumer loses type-aware linting; a factory edit and rerun recovers.                                                                                                                    |
| Likelihood   | 2 (Unlikely): the options clone is one `structuredClone` expression today; a refactor that drops it is deliberate.                                                                                       |
| Tier         | medium                                                                                                                                                                                                   |
| Requirements | `REQ-harness-oxlintcfg-02`                                                                                                                                                                               |
| Red if       | `strictConfig({ options: { typeAware: true } }).options` is not `{ typeAware: true }`.                                                                                                                   |
| Mutation     | Return `options: {}` instead of `structuredClone(options.options ?? {})` in `strictConfig` (`harness/oxlint-config/src/index.ts`); the linter-options case reds at `toStrictEqual({ typeAware: true })`. |
| Verified     | read, 2026-12-20                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                   |

**Tests**

- unit — `harness/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-harness-oxlintcfg-10 the
  caller owns linter options > passes the type-aware linter option through to the config"

### RISK-harness-oxlintcfg-11 — The base rules overwrite a caller rule on a base rule

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                           |
| Failure      | The factory merges the base rules over the caller's `rules`, so a consumer's exception on a base rule (`complexity` or `max-params`) is overwritten by the base limit and the rule keeps gating the consumer's code while the config-contract suite stays green.                                                                                                                         |
| Impact       | 3 (Moderate): a consumer's documented rule exception is lost; a factory edit and rerun recovers.                                                                                                                                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): the caller rules are merged after the base rules today (`Object.assign(rules, options.rules)`); an order swap is deliberate.                                                                                                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                   |
| Requirements | `REQ-harness-oxlintcfg-02`                                                                                                                                                                                                                                                                                                                                                               |
| Red if       | `strictConfig({ rules: { complexity: 'off' } }).rules.complexity` is not `off`.                                                                                                                                                                                                                                                                                                          |
| Mutation     | Reverse the merge to `rules: Object.assign({}, options.rules, rules)` in `strictConfig` (`harness/oxlint-config/src/index.ts`); the `RISK-harness-oxlintcfg-07`/`-08` caller-rules case stays green because it passes only `'oxc/no-async-await': 'off'`, which the base does not define, while this entry's caller-override case reds at `expect(config.rules.complexity).toBe('off')`. |
| Verified     | read, 2026-12-20                                                                                                                                                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                   |

**Tests**

- unit — `harness/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-harness-oxlintcfg-11 the
  caller overrides a base rule > a caller rule override on a base rule wins over the base limit"
