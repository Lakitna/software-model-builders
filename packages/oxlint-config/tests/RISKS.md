# Risks — oxlint-config (`oxlint-config`)

The one portable, category-first strict oxlint config factory every consumer composes. A broken
preset is usually a red lint run, so this file records the silent failures: a category, plugin set
or limit drifts from the owner's strict base, the factory ignores a caller option or embeds a
repo-specific exception, and an inline disable silences a rule without a reason.

The former bundled rows `RISK-pkg-oxlintcfg-01` and `RISK-pkg-oxlintcfg-02` are split per clause
into the rows that follow (`-01` into `-04` to `-07`, `-02` into `-08` to `-13`). They stay
`partial` only while `packages/oxlint-config/tests/unit/config-contract.test.ts` still cites their
ids; they are deleted once those citations move.

Medium+ totals: 10 tested · 2 partial · 1 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                    | Tier   | Kind           | Status  |
| ----------------------- | ------ | -------------- | ------- |
| `RISK-pkg-oxlintcfg-01` | medium | test-integrity | partial |
| `RISK-pkg-oxlintcfg-02` | medium | test-integrity | partial |
| `RISK-pkg-oxlintcfg-03` | medium | test-integrity | tested  |
| `RISK-pkg-oxlintcfg-04` | medium | test-integrity | tested  |
| `RISK-pkg-oxlintcfg-05` | medium | test-integrity | tested  |
| `RISK-pkg-oxlintcfg-06` | medium | test-integrity | tested  |
| `RISK-pkg-oxlintcfg-07` | medium | test-integrity | tested  |
| `RISK-pkg-oxlintcfg-08` | medium | test-integrity | tested  |
| `RISK-pkg-oxlintcfg-09` | medium | test-integrity | tested  |
| `RISK-pkg-oxlintcfg-10` | medium | test-integrity | tested  |
| `RISK-pkg-oxlintcfg-11` | medium | test-integrity | tested  |
| `RISK-pkg-oxlintcfg-12` | medium | test-integrity | tested  |
| `RISK-pkg-oxlintcfg-13` | medium | test-integrity | gap     |

### RISK-pkg-oxlintcfg-01 — A category, plugin or limit drifts from the strict base

Split per clause into `RISK-pkg-oxlintcfg-04` to `RISK-pkg-oxlintcfg-07`; every cited case reds its
own clause mutation. The row stays only because
`packages/oxlint-config/tests/unit/config-contract.test.ts` still cites this id; it is deleted once
the citations move.

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                      |
| Failure      | A category, the plugin set or a documented limit drifts from the owner's base (for example `nursery` turns on, `import`/`node`/`vitest`/`promise` enter the plugin list, or `complexity`/`max-params` changes or gains an exception), so every consumer lints weaker or stricter with no failing run; the portable factory also embeds a repo path or model-builders rule exception that breaks its reuse contract. |
| Impact       | 3 (Moderate): a rule stops gating every consumer, or the portable package stops being reusable outside this workspace; a preset edit or one-line restore recovers.                                                                                                                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the base is a small constant object and the confirmed owner decisions are pinned here; an edit is deliberate.                                                                                                                                                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-pkg-oxlintcfg-01`                                                                                                                                                                                                                                                                                                                                                                                              |
| Red if       | (a) `strictConfig()` sets a non-nursery category off or turns `nursery` on; (b) enables a plugin outside `eslint`, `typescript`, `unicorn` or `oxc`; (c) changes `complexity` or `max-params` or adds a rule exception to the base; or (d) carries a repo path, glob or model-builders rule exception in its output or source.                                                                                      |
| Mutation     | One per clause in `packages/oxlint-config/src/index.ts`: (a) change `BASE_CATEGORIES.nursery` to `'error'`; (b) add `'import'` to `BASE_PLUGINS`; (c) change `MAX_PARAMS_LIMIT` to `4`; (d) set `ignorePatterns: ['apps/**']` in the returned config.                                                                                                                                                               |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                                                                                                                                                    |
| Status       | partial                                                                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-01 the
  base keeps every non-nursery category at error > sets the six strict categories to error and
  nursery to off"
- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-01 the
  base keeps every non-nursery category at error > enables exactly the confirmed plugin set and
  never nursery"
- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-01 the
  base keeps every non-nursery category at error > caps complexity at 20 and core max-params at 5
  with no default exceptions"
- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-01 the
  base keeps every non-nursery category at error > embeds no repo path or rule exception in the base
  config or factory source"

### RISK-pkg-oxlintcfg-02 — The factory ignores a caller option and the caller's exception is lost

Split per clause into `RISK-pkg-oxlintcfg-08` to `RISK-pkg-oxlintcfg-13`; the caller-option cases
red their own mutations and clause (f) is the `RISK-pkg-oxlintcfg-13` gap. The row stays only
because `packages/oxlint-config/tests/unit/config-contract.test.ts` still cites this id; it is
deleted once the citations move.

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Failure      | The factory ignores a caller `ignores`, `rules`, `overrides` or linter `options` entry, or overwrites the caller's documented rule exception with the base object, so a consumer's override silently disables a rule or loses type-aware linting while the config-contract suite stays green.                                                                                                                                                                                                                                       |
| Impact       | 3 (Moderate): a consumer's documented exception or ignore pattern is lost or silently replaced; a factory edit and rerun recovers.                                                                                                                                                                                                                                                                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the merge is four small expressions today (array spreads for ignores, `Object.assign` and `structuredClone` for rules, options and overrides); a refactor that drops one is deliberate.                                                                                                                                                                                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-pkg-oxlintcfg-01`, `REQ-pkg-oxlintcfg-02`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Red if       | (a) caller `ignores` is missing from `ignorePatterns`; (b) caller `rules` is missing from `rules`; (c) merging caller `rules` drops the `complexity` or `max-params` limit; (d) caller `overrides` is missing from `overrides`; (e) caller `options` is missing from `options`; or (f) a caller rule on a base rule is overwritten by the base object.                                                                                                                                                                              |
| Mutation     | One per clause in `packages/oxlint-config/src/index.ts`: (a) return `ignorePatterns: []`; (b) drop `options.rules` from the merge (`rules: Object.assign(rules)`); (c) return `rules: Object.assign({}, options.rules)` so the seeded base limits are dropped; (d) return `overrides: []`; (e) return `options: {}`; (f) reverse the merge to `rules: Object.assign({}, options.rules, rules)`, which the cited caller-rules case stays green under because it passes only `'oxc/no-async-await': 'off'` (`RISK-pkg-oxlintcfg-13`). |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Status       | partial                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-02 the
  caller owns ignores, rules, overrides and options > applies caller ignores as ignore patterns"
- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-02 the
  caller owns ignores, rules, overrides and options > merges caller rules over the base limits
  without dropping them"
- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-02 the
  caller owns ignores, rules, overrides and options > appends caller overrides and copies their
  arrays and rule tables"
- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-02 the
  caller owns ignores, rules, overrides and options > passes the type-aware linter option through to
  the config"

### RISK-pkg-oxlintcfg-03 — An inline disable silences a rule without a reason

| Field        | Value                                                                                                                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                    |
| Failure      | A source or test file under `apps/`, `packages/` or `tools/` carries an `oxlint-disable` or `eslint-disable` directive with no reason on the same line or the line above it, so a rule stops guarding that code and the lint run stays green.                     |
| Impact       | 3 (Moderate): a rule the factory enables no longer guards the line; the defect it would have caught reaches review or a shipped build.                                                                                                                            |
| Likelihood   | 3 (Possible): disable directives are already used in source and tests, so adding one is an ordinary edit; a test reads the reason under `apps/`, `packages/` and `tools/`.                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                            |
| Requirements | `REQ-pkg-oxlintcfg-03`                                                                                                                                                                                                                                            |
| Red if       | A source or test file under `apps/`, `packages/` or `tools/` carries an inline `oxlint-disable` or `eslint-disable` with no reason on the same line or the line above it.                                                                                         |
| Mutation     | Remove the `-- a record stores JSON null for an absent path.` suffix from the `oxlint-disable-next-line unicorn/no-null` comment in `fileDigest()` at `packages/workspace-state/src/tree-state.ts:103`; the disable remains and `unexcusedDisables()` reports it. |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                            |

**Tests**

- unit — `packages/oxlint-config/tests/unit/disable-reasons.test.ts` — "RISK-pkg-oxlintcfg-03 an
  inline disable carries a reason > every inline disable has a reason on the same line or the line
  above"

### RISK-pkg-oxlintcfg-04 — A category drifts from the strict base

| Field        | Value                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                          |
| Failure      | A non-nursery category stops being `error`, or `nursery` turns on, so every consumer's lint pass silently changes strictness with no failing run.       |
| Impact       | 3 (Moderate): a rule stops gating every consumer, or nursery findings start failing every consumer; a preset edit recovers.                             |
| Likelihood   | 2 (Unlikely): the category table is a small constant object; an edit is deliberate.                                                                     |
| Tier         | medium                                                                                                                                                  |
| Requirements | `REQ-pkg-oxlintcfg-01`                                                                                                                                  |
| Red if       | `strictConfig()` does not return the six non-nursery categories at `error` and `nursery` at `off`.                                                      |
| Mutation     | Change `BASE_CATEGORIES.nursery` to `'error'` in `packages/oxlint-config/src/index.ts`; the category case reds at `toStrictEqual(EXPECTED_CATEGORIES)`. |
| Verified     | read, 2026-12-19                                                                                                                                        |
| Status       | tested                                                                                                                                                  |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-01 the
  base keeps every non-nursery category at error > sets the six strict categories to error and
  nursery to off"

### RISK-pkg-oxlintcfg-05 — The plugin set drifts from the confirmed base

| Field        | Value                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                             |
| Failure      | The factory enables a plugin outside the confirmed set (`eslint`, `typescript`, `unicorn`, `oxc`) or drops one, so every consumer's lint pass silently changes strictness. |
| Impact       | 3 (Moderate): a rule stops gating every consumer, or an unwanted plugin starts reporting; a preset edit recovers.                                                          |
| Likelihood   | 2 (Unlikely): the plugin list is a small constant array; an edit is deliberate.                                                                                            |
| Tier         | medium                                                                                                                                                                     |
| Requirements | `REQ-pkg-oxlintcfg-01`                                                                                                                                                     |
| Red if       | `strictConfig().plugins` is not exactly `eslint`, `typescript`, `unicorn`, `oxc`.                                                                                          |
| Mutation     | Add `'import'` to `BASE_PLUGINS` in `packages/oxlint-config/src/index.ts`; the plugin case reds at `toStrictEqual(EXPECTED_PLUGINS)`.                                      |
| Verified     | read, 2026-12-19                                                                                                                                                           |
| Status       | tested                                                                                                                                                                     |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-01 the
  base keeps every non-nursery category at error > enables exactly the confirmed plugin set and
  never nursery"

### RISK-pkg-oxlintcfg-06 — A documented limit drifts or the base gains a rule exception

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                |
| Failure      | `complexity` or `max-params` changes from its documented limit, or the base rules gain another entry or exception, so every consumer lints at a silently different threshold. |
| Impact       | 3 (Moderate): a rule stops gating every consumer or gates at a new threshold; a preset edit recovers.                                                                         |
| Likelihood   | 2 (Unlikely): the base rules object carries two documented entries; an edit is deliberate.                                                                                    |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-pkg-oxlintcfg-01`                                                                                                                                                        |
| Red if       | `strictConfig().rules` is not exactly `complexity` at `max` 20 and `max-params` at `max` 5.                                                                                   |
| Mutation     | Change `MAX_PARAMS_LIMIT` from `5` to `4` in `packages/oxlint-config/src/index.ts`; the limits case reds at `toStrictEqual` of the two-entry rules object.                    |
| Verified     | read, 2026-12-19                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-01 the
  base keeps every non-nursery category at error > caps complexity at 20 and core max-params at 5
  with no default exceptions"

### RISK-pkg-oxlintcfg-07 — The portable factory embeds a repo path or rule exception

| Field        | Value                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                     |
| Failure      | The portable factory embeds a repo path, directory glob or model-builders rule exception in its base output or source, so the package stops being reusable outside this workspace. |
| Impact       | 3 (Moderate): the portable package stops being reusable outside this workspace; a one-line restore recovers.                                                                       |
| Likelihood   | 2 (Unlikely): the base is a small repo-agnostic constant object and a token scan reads the source; an embedding edit is deliberate.                                                |
| Tier         | medium                                                                                                                                                                             |
| Requirements | `REQ-pkg-oxlintcfg-01`                                                                                                                                                             |
| Red if       | `strictConfig()` output or `src/index.ts` carries a repo token (`apps/`, `packages/`, `tools/`, `tests/`, `model-builders`) or the base config disables a rule.                    |
| Mutation     | Set `ignorePatterns: ['apps/**']` in the returned config in `packages/oxlint-config/src/index.ts`; the portability case reds at `expect(config.ignorePatterns).toStrictEqual([])`. |
| Verified     | read, 2026-12-19                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                             |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-01 the
  base keeps every non-nursery category at error > embeds no repo path or rule exception in the base
  config or factory source"

### RISK-pkg-oxlintcfg-08 — The factory ignores the caller's `ignores` option

| Field        | Value                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                     |
| Failure      | The factory ignores the caller's `ignores` option, so a consumer's ignore patterns never reach the returned config and a path it meant to exclude keeps being linted.                              |
| Impact       | 3 (Moderate): a consumer's documented ignore pattern is lost; a factory edit and rerun recovers.                                                                                                   |
| Likelihood   | 2 (Unlikely): the ignores spread is one line today; a refactor that drops it is deliberate.                                                                                                        |
| Tier         | medium                                                                                                                                                                                             |
| Requirements | `REQ-pkg-oxlintcfg-02`                                                                                                                                                                             |
| Red if       | `strictConfig({ ignores: [...] }).ignorePatterns` omits a caller ignore pattern.                                                                                                                   |
| Mutation     | Replace `ignorePatterns: [...(options.ignores ?? [])]` with `ignorePatterns: []` in `packages/oxlint-config/src/index.ts`; the caller-ignores case reds at `toStrictEqual(['apps/**', 'tmp/**'])`. |
| Verified     | read, 2026-12-19                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                             |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-02 the
  caller owns ignores, rules, overrides and options > applies caller ignores as ignore patterns"

### RISK-pkg-oxlintcfg-09 — The factory ignores the caller's `rules` option

| Field        | Value                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                             |
| Failure      | The factory ignores the caller's `rules` option, so a consumer's documented rule exception never reaches the returned config and the rule keeps gating the consumer's code.                                                                |
| Impact       | 3 (Moderate): a consumer's documented rule exception is lost; a factory edit and rerun recovers.                                                                                                                                           |
| Likelihood   | 2 (Unlikely): the caller merge is one `Object.assign` call today (`Object.assign(rules, options.rules)`); a refactor that drops it is deliberate.                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                     |
| Requirements | `REQ-pkg-oxlintcfg-02`                                                                                                                                                                                                                     |
| Red if       | `strictConfig({ rules: { 'oxc/no-async-await': 'off' } }).rules` lacks the caller rule.                                                                                                                                                    |
| Mutation     | Replace `rules: Object.assign(rules, options.rules)` with `rules: Object.assign(rules)` in `strictConfig` (`packages/oxlint-config/src/index.ts`); the caller-rules case reds at `expect(config.rules['oxc/no-async-await']).toBe('off')`. |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                     |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-02 the
  caller owns ignores, rules, overrides and options > merges caller rules over the base limits
  without dropping them"

### RISK-pkg-oxlintcfg-10 — Merging caller rules drops a base limit

| Field        | Value                                                                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                        |
| Failure      | Merging the caller's `rules` drops the base `complexity` or `max-params` limit, so a consumer that adds one rule exception loses the base threshold and its lint pass silently weakens.                                                                               |
| Impact       | 3 (Moderate): a base rule stops gating every consumer that passes any rule option; a factory edit and rerun recovers.                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): the seeded base rules are merged before the caller rules today (`Object.assign(rules, options.rules)`); an edit that drops the base entries is deliberate.                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                |
| Requirements | `REQ-pkg-oxlintcfg-02`                                                                                                                                                                                                                                                |
| Red if       | `strictConfig({ rules: { 'oxc/no-async-await': 'off' } }).rules` lacks `complexity` at `max` 20 or `max-params` at `max` 5.                                                                                                                                           |
| Mutation     | Replace `rules: Object.assign(rules, options.rules)` with `rules: Object.assign({}, options.rules)` in `strictConfig` (`packages/oxlint-config/src/index.ts`); the caller-rules case reds at `expect(config.rules.complexity).toStrictEqual(['error', { max: 20 }])`. |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-02 the
  caller owns ignores, rules, overrides and options > merges caller rules over the base limits
  without dropping them"

### RISK-pkg-oxlintcfg-11 — The factory ignores the caller's `overrides` option

| Field        | Value                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                      |
| Failure      | The factory ignores the caller's `overrides` option, so a consumer's documented override block never reaches the returned config and its rule exception does not apply.             |
| Impact       | 3 (Moderate): a consumer's documented override is lost; a factory edit and rerun recovers.                                                                                          |
| Likelihood   | 2 (Unlikely): the overrides map is one expression today; a refactor that drops it is deliberate.                                                                                    |
| Tier         | medium                                                                                                                                                                              |
| Requirements | `REQ-pkg-oxlintcfg-02`                                                                                                                                                              |
| Red if       | `strictConfig({ overrides: [...] }).overrides` omits a caller override.                                                                                                             |
| Mutation     | Return `overrides: []` instead of mapping `options.overrides` in `packages/oxlint-config/src/index.ts`; the caller-overrides case reds at `toStrictEqual` of the expected override. |
| Verified     | read, 2026-12-19                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                              |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-02 the
  caller owns ignores, rules, overrides and options > appends caller overrides and copies their
  arrays and rule tables"

### RISK-pkg-oxlintcfg-12 — The factory ignores the caller's linter `options`

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                            |
| Failure      | The factory ignores the caller's linter `options`, so a consumer that requests `typeAware` lints without type-aware rules while the run stays green.                                                      |
| Impact       | 3 (Moderate): a consumer loses type-aware linting; a factory edit and rerun recovers.                                                                                                                     |
| Likelihood   | 2 (Unlikely): the options clone is one `structuredClone` expression today; a refactor that drops it is deliberate.                                                                                        |
| Tier         | medium                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-oxlintcfg-02`                                                                                                                                                                                    |
| Red if       | `strictConfig({ options: { typeAware: true } }).options` is not `{ typeAware: true }`.                                                                                                                    |
| Mutation     | Return `options: {}` instead of `structuredClone(options.options ?? {})` in `strictConfig` (`packages/oxlint-config/src/index.ts`); the linter-options case reds at `toStrictEqual({ typeAware: true })`. |
| Verified     | read, 2026-12-19                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                    |

**Tests**

- unit — `packages/oxlint-config/tests/unit/config-contract.test.ts` — "RISK-pkg-oxlintcfg-02 the
  caller owns ignores, rules, overrides and options > passes the type-aware linter option through to
  the config"

### RISK-pkg-oxlintcfg-13 — The base rules overwrite a caller rule on a base rule

| Field        | Value                                                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                   |
| Failure      | The factory merges the base rules over the caller's `rules`, so a consumer's exception on a base rule (`complexity` or `max-params`) is overwritten by the base limit and the rule keeps gating the consumer's code while the config-contract suite stays green. |
| Impact       | 3 (Moderate): a consumer's documented rule exception is lost; a factory edit and rerun recovers.                                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): the caller rules are merged after the base rules today (`Object.assign(rules, options.rules)`); an order swap is deliberate.                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                                                           |
| Requirements | `REQ-pkg-oxlintcfg-02`                                                                                                                                                                                                                                           |
| Red if       | `strictConfig({ rules: { complexity: 'off' } }).rules.complexity` is not `off`.                                                                                                                                                                                  |
| Mutation     | Reverse the merge to `rules: Object.assign({}, options.rules, rules)` in `strictConfig` (`packages/oxlint-config/src/index.ts`); the cited caller-rules case stays green because it passes only `'oxc/no-async-await': 'off'`, which the base does not define.   |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                 |
| Status       | gap                                                                                                                                                                                                                                                              |

**Tests**
