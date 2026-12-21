# Risks — typescript-config (`harness/typescript-config`)

The portable compiler presets: `base.json`, `browser-app.json` and `node-tooling.json`. A broken
preset is usually a compile error, so this file records the silent ones: a preset that undoes the
base, adds Node types to browser code, weakens a strict flag or stops dropping the DOM libs in Node
tooling. Product-shape config-contract risks live in the root `RISKS.md`.

Medium+ totals: 6 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                    | Tier   | Kind           | Status |
| ----------------------- | ------ | -------------- | ------ |
| `RISK-harness-tscfg-01` | high   | test-integrity | tested |
| `RISK-harness-tscfg-02` | high   | test-integrity | tested |
| `RISK-harness-tscfg-03` | high   | test-integrity | tested |
| `RISK-harness-tscfg-04` | high   | test-integrity | tested |
| `RISK-harness-tscfg-05` | medium | test-integrity | tested |
| `RISK-harness-tscfg-06` | medium | test-integrity | tested |

### RISK-harness-tscfg-01 — The base preset stops excluding Node types

| Field        | Value                                                                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                      |
| Failure      | `base.json` stops declaring `types: []`, so every app's `src/` resolves the hoisted `@types/node`; a `process` or `Buffer` reference compiles and then fails in the browser instead of at the type gate. Otherwise a consumer of the preset compiles under the wrong type surface while the type gate still passes. |
| Impact       | 4 (Major): a core flow can throw in the browser where the type gate said the code was valid; recovery is a code fix and a fresh build or export.                                                                                                                                                                    |
| Likelihood   | 3 (Possible): the flag is one line in the shared preset every app inherits, and all three apps already carry `@types/node` for their test configs.                                                                                                                                                                  |
| Tier         | high                                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-harness-tscfg-02`                                                                                                                                                                                                                                                                                              |
| Red if       | `base.json` does not declare `types: []`, so a `process` or `Buffer` reference in `src/` compiles.                                                                                                                                                                                                                  |
| Mutation     | Delete `"types": []` from `base.json`.                                                                                                                                                                                                                                                                              |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                                                                                              |

**Tests**

- unit — `harness/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  base.json is the strict default: RISK-harness-tscfg-01 / RISK-harness-tscfg-02"

### RISK-harness-tscfg-02 — The base preset drops a strict-family flag

| Field        | Value                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                |
| Failure      | `base.json` drops or weakens a strict-family option, so every consumer inherits the weakened option and type errors pass the gate.                            |
| Impact       | 4 (Major): strictness is silently off for the whole workspace; the gate still passes and type errors ship.                                                    |
| Likelihood   | 2 (Unlikely): the presets are five-line files and the base test pins the four flags; a one-line edit is the reachable state.                                  |
| Tier         | high                                                                                                                                                          |
| Requirements | `REQ-harness-tscfg-01`                                                                                                                                        |
| Red if       | The resolved `base.json` no longer carries `strict: true` and the base flags, so a consumer compiles with a weakened option while the type gate still passes. |
| Mutation     | Delete `"strict": true` from `base.json`.                                                                                                                     |
| Verified     | read, 2026-12-19                                                                                                                                              |
| Status       | tested                                                                                                                                                        |

**Tests**

- unit — `harness/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  base.json is the strict default: RISK-harness-tscfg-01 / RISK-harness-tscfg-02"

### RISK-harness-tscfg-03 — The browser preset adds Node types

| Field        | Value                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                  |
| Failure      | `browser-app.json` gains Node types, so every app's `src/` resolves them; a `process` or `Buffer` reference compiles and then fails in the browser instead of at the type gate. |
| Impact       | 4 (Major): a core flow can throw in the browser where the type gate said the code was valid; recovery is a code fix and a fresh build or export.                                |
| Likelihood   | 2 (Unlikely): the browser preset is a one-line file today; adding types there is a deliberate edit with no ordinary path.                                                       |
| Tier         | high                                                                                                                                                                            |
| Requirements | `REQ-harness-tscfg-02`                                                                                                                                                          |
| Red if       | The resolved `browser-app.json` options include Node types, so a `process` or `Buffer` reference in `src/` compiles.                                                            |
| Mutation     | Add `"types": ["node"]` to the `compilerOptions` of `browser-app.json`.                                                                                                         |
| Verified     | read, 2026-12-19                                                                                                                                                                |
| Status       | tested                                                                                                                                                                          |

**Tests**

- unit — `harness/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  browser-app.json adds the DOM libs and no Node types: RISK-harness-tscfg-03 /
  RISK-harness-tscfg-04"

### RISK-harness-tscfg-04 — The browser preset weakens a strict-family flag

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                       |
| Failure      | `browser-app.json` re-declares a strict-family option weaker than the base, so every app inherits the weakened option and type errors pass the gate. |
| Impact       | 4 (Major): strictness is silently off for the shipped builders; the gate still passes and type errors ship.                                          |
| Likelihood   | 2 (Unlikely): a one-line edit to a one-line preset is the reachable state.                                                                           |
| Tier         | high                                                                                                                                                 |
| Requirements | `REQ-harness-tscfg-01`                                                                                                                               |
| Red if       | The resolved `browser-app.json` no longer carries `strict: true` and the base flags.                                                                 |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `browser-app.json`.                                                                                |
| Verified     | read, 2026-12-19                                                                                                                                     |
| Status       | tested                                                                                                                                               |

**Tests**

- unit — `harness/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  browser-app.json adds the DOM libs and no Node types: RISK-harness-tscfg-03 /
  RISK-harness-tscfg-04"

### RISK-harness-tscfg-05 — The node preset weakens a strict-family flag

| Field        | Value                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                             |
| Failure      | `node-tooling.json` re-declares a strict-family option weaker than the base, so every tool and tooling package inherits the weakened option and type errors pass the gate. |
| Impact       | 3 (Moderate): tooling is checked under weaker rules; a type error slips into a build tool and the gate disagrees with the editor.                                          |
| Likelihood   | 2 (Unlikely): a one-line edit to a three-line preset is the reachable state.                                                                                               |
| Tier         | medium                                                                                                                                                                     |
| Requirements | `REQ-harness-tscfg-01`                                                                                                                                                     |
| Red if       | The resolved `node-tooling.json` no longer carries `strict: true` and the base flags.                                                                                      |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `node-tooling.json`.                                                                                                     |
| Verified     | read, 2026-12-19                                                                                                                                                           |
| Status       | tested                                                                                                                                                                     |

**Tests**

- unit — `harness/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  node-tooling.json opts into Node and drops the DOM libs: RISK-harness-tscfg-05 /
  RISK-harness-tscfg-06"

### RISK-harness-tscfg-06 — The node preset stops dropping the DOM libs

| Field        | Value                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                               |
| Failure      | `node-tooling.json` stops dropping the DOM libs, so tool code compiles against browser globals; a `document` or `window` reference in a tool type-checks and then throws when the tool runs. |
| Impact       | 3 (Moderate): the type gate passes browser-only code in a Node tool; the tool crashes at build or gate time and the type gate no longer catches it.                                          |
| Likelihood   | 2 (Unlikely): a one-line edit removing the `lib` override is the reachable state.                                                                                                            |
| Tier         | medium                                                                                                                                                                                       |
| Requirements | `REQ-harness-tscfg-03`                                                                                                                                                                       |
| Red if       | The resolved `node-tooling.json` includes the DOM libs.                                                                                                                                      |
| Mutation     | Delete `"lib": ["ESNext"]` from `node-tooling.json`.                                                                                                                                         |
| Verified     | read, 2026-12-19                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                       |

**Tests**

- unit — `harness/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  node-tooling.json opts into Node and drops the DOM libs: RISK-harness-tscfg-05 /
  RISK-harness-tscfg-06"
