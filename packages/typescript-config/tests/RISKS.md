# Risks — typescript-config (`typescript-config`)

The shared compiler presets and the config-contract tier that proves the builder apps consume them.
A broken preset is usually a compile error, so this file records the silent ones: a preset that
undoes the base, a member that re-declares an option, and an identity field no gate reads. The
config-contract tier is the package's own test tier; every medium row below is proven by it, and the
low app-meta field row is the exception. The 2026-12-11 pass split the bundled rows: one `Mutation`
and one `Red if` clause per entry, per `agent_memory/tests.md` ("A `tested` row proves one claim").

Medium+ totals: 37 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                | Tier   | Kind           | Status   |
| ------------------- | ------ | -------------- | -------- |
| `RISK-pkg-tscfg-01` | high   | test-integrity | tested   |
| `RISK-pkg-tscfg-02` | high   | test-integrity | tested   |
| `RISK-pkg-tscfg-03` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-04` | low    | model          | low_risk |
| `RISK-pkg-tscfg-05` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-06` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-07` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-08` | medium | model          | tested   |
| `RISK-pkg-tscfg-09` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-10` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-11` | high   | test-integrity | tested   |
| `RISK-pkg-tscfg-12` | high   | test-integrity | tested   |
| `RISK-pkg-tscfg-13` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-14` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-15` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-16` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-17` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-18` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-19` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-20` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-21` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-22` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-23` | medium | model          | tested   |
| `RISK-pkg-tscfg-24` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-25` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-26` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-27` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-28` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-29` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-30` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-31` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-32` | medium | model          | tested   |
| `RISK-pkg-tscfg-33` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-34` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-35` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-36` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-37` | medium | test-integrity | tested   |
| `RISK-pkg-tscfg-38` | medium | test-integrity | tested   |

### RISK-pkg-tscfg-01 — The base preset stops excluding Node types

| Field        | Value                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                           |
| Failure      | `base.json` stops declaring `types: []`, so every app's `src/` resolves the hoisted `@types/node`; a `process` or `Buffer` reference compiles and then fails in the browser instead of at the type gate. |
| Impact       | 4 (Major): a core flow can throw in the browser where the type gate said the code was valid; recovery is a code fix and a fresh build or export.                                                         |
| Likelihood   | 3 (Possible): the flag is one line in the shared preset every app inherits, and all three apps already carry `@types/node` for their test configs.                                                       |
| Tier         | high                                                                                                                                                                                                     |
| Requirements | `REQ-pkg-tscfg-02`                                                                                                                                                                                       |
| Red if       | `base.json` does not declare `types: []`, so a `process` or `Buffer` reference in `src/` compiles.                                                                                                       |
| Mutation     | Delete `"types": []` from `base.json`.                                                                                                                                                                   |
| Verified     | read, 2026-12-19                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                   |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  base.json is the strict default: RISK-pkg-tscfg-01 / RISK-pkg-tscfg-02"

### RISK-pkg-tscfg-02 — The base preset drops a strict-family flag

| Field        | Value                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                |
| Failure      | `base.json` drops or weakens a strict-family option, so every consumer inherits the weakened option and type errors pass the gate.                            |
| Impact       | 4 (Major): strictness is silently off for the whole workspace; the gate still passes and type errors ship.                                                    |
| Likelihood   | 2 (Unlikely): the presets are five-line files and the base test pins the four flags; a one-line edit is the reachable state.                                  |
| Tier         | high                                                                                                                                                          |
| Requirements | `REQ-pkg-tscfg-01`                                                                                                                                            |
| Red if       | The resolved `base.json` no longer carries `strict: true` and the base flags, so a consumer compiles with a weakened option while the type gate still passes. |
| Mutation     | Delete `"strict": true` from `base.json`.                                                                                                                     |
| Verified     | read, 2026-12-19                                                                                                                                              |
| Status       | tested                                                                                                                                                        |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  base.json is the strict default: RISK-pkg-tscfg-01 / RISK-pkg-tscfg-02"

### RISK-pkg-tscfg-03 — A package re-declares a compiler option and drifts

| Field        | Value                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                      |
| Failure      | A package `tsconfig.json` re-declares a compiler option outside its pinned exemption alongside the preset, so that member's source is checked under a weaker option and a type error slips through. |
| Impact       | 3 (Moderate): one member's source tier is checked with a weaker option; a type error slips through and the editor and gate disagree.                                                                |
| Likelihood   | 2 (Unlikely): every package extends a preset today, and the only intentional re-declarations are the pinned maps.                                                                                   |
| Tier         | medium                                                                                                                                                                                              |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                                                                                                  |
| Red if       | A package `tsconfig.json` declares a `compilerOptions` key other than its pinned map (`e2e-support`'s `types: ["node"]`, `workspace-state`'s `allowImportingTsExtensions`).                         |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `packages/theme/tsconfig.json`.                                                                                                                   |
| Verified     | read, 2026-12-19                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                              |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > theme
  extends a shared preset with only its pinned compilerOptions: RISK-pkg-tscfg-03"

### RISK-pkg-tscfg-04 — An app-meta identity field ships under the wrong name

| Field        | Value                                                                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                           |
| Failure      | An app's `title`, `pageTitle`, `canvasLabel` or `toolbarLabel` is copied from another app or swapped; the identity gate reads only `id`, `fileBase` and `canvasId`, so the page heading, tab title or toolbar label ships under the wrong name. |
| Impact       | 2 (Minor): a visible label or page title is wrong; a code fix and rebuild recover, no core flow is blocked.                                                                                                                                     |
| Likelihood   | 2 (Unlikely): the scaffold copies the fields and the apps are hand-edited; a copy-paste is the usual path.                                                                                                                                      |
| Tier         | low                                                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-tscfg-06`                                                                                                                                                                                                                              |
| Red if       | An app's `title`, `pageTitle`, `canvasLabel` or `toolbarLabel` is another app's or does not match the app's own identity.                                                                                                                       |
| Mutation     | Change `title` in `apps/shift-left-right/src/app-meta.ts` to `'Test Pyramid'`.                                                                                                                                                                  |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                |
| Status       | low_risk                                                                                                                                                                                                                                        |

**Tests**

### RISK-pkg-tscfg-05 — An app re-inlines compilerOptions and strictness drifts

| Field        | Value                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                    |
| Failure      | An app re-declares `compilerOptions` in its root tsconfig, so its strictness drifts from every other builder.     |
| Impact       | 3 (Moderate): one app is checked under different rules; a type error can pass in that app and fail in the others. |
| Likelihood   | 2 (Unlikely): the gate reads every app root and the scaffold emits the chain.                                     |
| Tier         | medium                                                                                                            |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                |
| Red if       | An app's `tsconfig.json` declares `compilerOptions`.                                                              |
| Mutation     | Add `"compilerOptions": { "strict": false }` to `apps/test-pyramid/tsconfig.json`.                                |
| Verified     | read, 2026-12-19                                                                                                  |
| Status       | tested                                                                                                            |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "app tsconfigs >
  test-pyramid extends the shared preset without re-declaring compilerOptions"

### RISK-pkg-tscfg-06 — A builder's shell spec stops calling the shared suite

| Field        | Value                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                |
| Failure      | An app's `tests/e2e/shell.spec.ts` no longer calls `describeShellFrame`, so the builder loses the shared frame check while the rest of its suite stays green. |
| Impact       | 3 (Moderate): the shell chrome can ship bare (the 2026-11-01 mindset failure) and no test names it.                                                           |
| Likelihood   | 2 (Unlikely): the gate runs over every app and the scaffold emits the spec.                                                                                   |
| Tier         | medium                                                                                                                                                        |
| Requirements | `REQ-pkg-tscfg-05`                                                                                                                                            |
| Red if       | Any app's shell spec does not contain `describeShellFrame(`.                                                                                                  |
| Mutation     | Delete the `describeShellFrame(` call from `apps/test-pyramid/tests/e2e/shell.spec.ts`.                                                                       |
| Verified     | read, 2026-12-11                                                                                                                                              |
| Status       | tested                                                                                                                                                        |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-e2e-shell.test.ts` — "RISK-pkg-tscfg-06 every
  builder registers the shared shell suite > test-pyramid has a shell spec calling
  describeShellFrame"

### RISK-pkg-tscfg-07 — The scaffold's shell template stops calling the shared suite

| Field        | Value                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                 |
| Failure      | The scaffold's `tests/e2e/shell.spec.ts` template stops calling `describeShellFrame`, so a freshly scaffolded builder ships without the shared frame check and fails the app gate only after someone edits it. |
| Impact       | 3 (Moderate): the next builder starts broken and the scaffold's promises are false; a manual repair is needed.                                                                                                 |
| Likelihood   | 2 (Unlikely): the template test reads the templates and two prior drifts are recorded.                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                         |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                                                                                             |
| Red if       | The scaffold's shell spec template does not contain `describeShellFrame(`.                                                                                                                                     |
| Mutation     | Remove `describeShellFrame(` from `tools/scaffold/template-builder/tests/e2e/shell.spec.ts.tmpl`.                                                                                                              |
| Verified     | read, 2026-12-19                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                         |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > registers the shared shell suite"

### RISK-pkg-tscfg-08 — An app declares its identity twice

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                    |
| Failure      | An app ships two `app-meta` declarations, so the identity the scaffold and the config-contract gate read is ambiguous and one copy wins by import order. |
| Impact       | 3 (Moderate): the app's identity is unreadable or the wrong copy is used; a code fix and rebuild recover.                                                |
| Likelihood   | 2 (Unlikely): the scaffold writes one declaration; a hand copy or a rename reaches the second.                                                           |
| Tier         | medium                                                                                                                                                   |
| Requirements | `REQ-pkg-tscfg-06`                                                                                                                                       |
| Red if       | Two declarations export the same `APP_META` identity fields.                                                                                             |
| Mutation     | Add a second `apps/test-pyramid/src/app-meta-2.ts` exporting another `APP_META`.                                                                         |
| Verified     | probe (a second `APP_META` export reds the new case), 2026-12-04                                                                                         |
| Status       | tested                                                                                                                                                   |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-meta.test.ts` — "RISK-pkg-tscfg-08 one app-meta
  per builder > test-pyramid declares APP_META exactly once"

### RISK-pkg-tscfg-09 — The rendered scaffold risks ledger goes off-scheme

| Field        | Value                                                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                    |
| Failure      | The scaffold's rendered `tests/RISKS.md` no longer declares six risks mapping one-to-one to `REQ-app-<name>-01..05` plus `REQ-07`, so a freshly scaffolded builder ships a ledger that no longer maps its requirements and the suite stays green. |
| Impact       | 3 (Moderate): the next builder starts with a broken ledger; a manual repair or a re-scaffold is needed.                                                                                                                                           |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the test renders every template on each run.                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                            |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                                                                                                                                |
| Red if       | The rendered `tests/RISKS.md` does not declare `RISK-app-<name>-01..06` with the matching requirements.                                                                                                                                           |
| Mutation     | Drop `RISK-app-__APP_NAME__-04` from `tools/scaffold/template-builder/tests/RISKS.md.tmpl`.                                                                                                                                                       |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                            |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > renders the risks ledger with six risks mapped to the
  generated requirements"

### RISK-pkg-tscfg-10 — The tier discovers fewer builder apps than its floor

| Field        | Value                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                           |
| Failure      | The config-contract tier discovers fewer builder apps than its floor, so the matching `it.each` loop covers fewer members than the tier and a truncation can leave the app half vacuous. |
| Impact       | 3 (Moderate): apps outside the discovered set escape the shared-preset contract; recovery is a classifier fix and a re-run.                                                              |
| Likelihood   | 2 (Unlikely): the classifier is small and pinned today, but a deleted `apps/<name>/package.json` or a moved directory silently shrinks the set.                                          |
| Tier         | medium                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                        |
| Red if       | `APP_NAMES` holds fewer than three members.                                                                                                                                              |
| Mutation     | Return `[]` from `appNames` in `packages/typescript-config/tests/unit/apps.ts`.                                                                                                          |
| Verified     | read, 2026-12-19                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                   |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "app tsconfigs > finds every
  builder app"

### RISK-pkg-tscfg-11 — The browser preset adds Node types

| Field        | Value                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                  |
| Failure      | `browser-app.json` gains Node types, so every app's `src/` resolves them; a `process` or `Buffer` reference compiles and then fails in the browser instead of at the type gate. |
| Impact       | 4 (Major): a core flow can throw in the browser where the type gate said the code was valid; recovery is a code fix and a fresh build or export.                                |
| Likelihood   | 2 (Unlikely): the browser preset is a one-line file today; adding types there is a deliberate edit with no ordinary path.                                                       |
| Tier         | high                                                                                                                                                                            |
| Requirements | `REQ-pkg-tscfg-02`                                                                                                                                                              |
| Red if       | The resolved `browser-app.json` options include Node types, so a `process` or `Buffer` reference in `src/` compiles.                                                            |
| Mutation     | Add `"types": ["node"]` to the `compilerOptions` of `browser-app.json`.                                                                                                         |
| Verified     | read, 2026-12-19                                                                                                                                                                |
| Status       | tested                                                                                                                                                                          |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  browser-app.json adds the DOM libs and no Node types: RISK-pkg-tscfg-01 / RISK-pkg-tscfg-02"

### RISK-pkg-tscfg-12 — The browser preset weakens a strict-family flag

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                       |
| Failure      | `browser-app.json` re-declares a strict-family option weaker than the base, so every app inherits the weakened option and type errors pass the gate. |
| Impact       | 4 (Major): strictness is silently off for the shipped builders; the gate still passes and type errors ship.                                          |
| Likelihood   | 2 (Unlikely): a one-line edit to a one-line preset is the reachable state.                                                                           |
| Tier         | high                                                                                                                                                 |
| Requirements | `REQ-pkg-tscfg-01`                                                                                                                                   |
| Red if       | The resolved `browser-app.json` no longer carries `strict: true` and the base flags.                                                                 |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `browser-app.json`.                                                                                |
| Verified     | read, 2026-12-19                                                                                                                                     |
| Status       | tested                                                                                                                                               |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  browser-app.json adds the DOM libs and no Node types: RISK-pkg-tscfg-01 / RISK-pkg-tscfg-02"

### RISK-pkg-tscfg-13 — The node preset weakens a strict-family flag

| Field        | Value                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                             |
| Failure      | `node-tooling.json` re-declares a strict-family option weaker than the base, so every tool and tooling package inherits the weakened option and type errors pass the gate. |
| Impact       | 3 (Moderate): tooling is checked under weaker rules; a type error slips into a build tool and the gate disagrees with the editor.                                          |
| Likelihood   | 2 (Unlikely): a one-line edit to a three-line preset is the reachable state.                                                                                               |
| Tier         | medium                                                                                                                                                                     |
| Requirements | `REQ-pkg-tscfg-01`                                                                                                                                                         |
| Red if       | The resolved `node-tooling.json` no longer carries `strict: true` and the base flags.                                                                                      |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `node-tooling.json`.                                                                                                     |
| Verified     | read, 2026-12-19                                                                                                                                                           |
| Status       | tested                                                                                                                                                                     |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  node-tooling.json opts into Node and drops the DOM libs: RISK-pkg-tscfg-02"

### RISK-pkg-tscfg-14 — A tool re-declares a compiler option and drifts

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                             |
| Failure      | A tool `tsconfig.json` re-declares a compiler option outside its pinned exemption alongside the node preset, so that tool is checked under a weaker option and a type error slips through. |
| Impact       | 3 (Moderate): one tool's source tier is checked with a weaker option; a type error slips through and the editor and gate disagree.                                                         |
| Likelihood   | 2 (Unlikely): every tool extends the node preset today, and the only intentional re-declarations are the pinned maps.                                                                      |
| Tier         | medium                                                                                                                                                                                     |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                                                                                         |
| Red if       | A tool `tsconfig.json` declares a `compilerOptions` key other than its pinned map (`board`/`gate` `allowImportingTsExtensions`).                                                           |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `tools/build/tsconfig.json`.                                                                                                             |
| Verified     | read, 2026-12-19                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                     |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "tool tsconfigs > build
  extends the node preset with only its pinned compilerOptions: RISK-pkg-tscfg-03"

### RISK-pkg-tscfg-15 — A tests tsconfig re-declares a compiler option

| Field        | Value                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                               |
| Failure      | An app, package or tool `tests/tsconfig.json` re-declares a compiler option beyond the Node opt-in, so that member's test tier is checked under weaker rules and a type error slips through. |
| Impact       | 3 (Moderate): one member's test tier is checked with a weaker option; a type error slips through and the editor and gate disagree.                                                           |
| Likelihood   | 2 (Unlikely): every tests config declares only `types: ["node"]` today; adding a key is a deliberate edit.                                                                                   |
| Tier         | medium                                                                                                                                                                                       |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                                                                                           |
| Red if       | Any app, package or tool `tests/tsconfig.json` declares a `compilerOptions` key other than `types: ["node"]`.                                                                                |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `packages/theme/tests/tsconfig.json`.                                                                                                      |
| Verified     | read, 2026-12-19                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                       |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > theme
  test config extends the package root with Node globals only: RISK-pkg-tscfg-03"

### RISK-pkg-tscfg-16 — A package stops extending a shared preset

| Field        | Value                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                       |
| Failure      | A package `tsconfig.json` stops extending a shared preset, so that member's options drift from the contract and the tier no longer checks it against the same rules. |
| Impact       | 3 (Moderate): one member is checked under different rules; a type error can pass in that member and fail in the others.                                              |
| Likelihood   | 2 (Unlikely): every package extends a preset today; removing the `extends` is a deliberate edit.                                                                     |
| Tier         | medium                                                                                                                                                               |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                                                                   |
| Red if       | A package `tsconfig.json` extends neither `@repo/typescript-config/browser-app.json` nor `node-tooling.json`.                                                        |
| Mutation     | Remove `"extends"` from `packages/theme/tsconfig.json`.                                                                                                              |
| Verified     | read, 2026-12-19                                                                                                                                                     |
| Status       | tested                                                                                                                                                               |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > theme
  extends a shared preset with only its pinned compilerOptions: RISK-pkg-tscfg-03"

### RISK-pkg-tscfg-17 — An app stops extending the browser preset

| Field        | Value                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                    |
| Failure      | An app stops extending the shared browser preset, so its strictness drifts from every other builder.              |
| Impact       | 3 (Moderate): one app is checked under different rules; a type error can pass in that app and fail in the others. |
| Likelihood   | 2 (Unlikely): the gate reads every app root and the scaffold emits the chain.                                     |
| Tier         | medium                                                                                                            |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                |
| Red if       | An app's `tsconfig.json` does not extend `@repo/typescript-config/browser-app.json`.                              |
| Mutation     | Change `"extends"` in `apps/test-pyramid/tsconfig.json` to `@repo/typescript-config/node-tooling.json`.           |
| Verified     | read, 2026-12-19                                                                                                  |
| Status       | tested                                                                                                            |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "app tsconfigs >
  test-pyramid extends the shared preset without re-declaring compilerOptions"

### RISK-pkg-tscfg-18 — A tests tsconfig stops extending its base

| Field        | Value                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                               |
| Failure      | A member's `tests/tsconfig.json` stops extending its required base (the browser preset for apps, the member root for packages and tools), so its test tier is checked under different rules. |
| Impact       | 3 (Moderate): one member's test tier is checked under different rules; a type error can pass there and fail in the others.                                                                   |
| Likelihood   | 2 (Unlikely): every tests config extends its base today; removing the `extends` is a deliberate edit.                                                                                        |
| Tier         | medium                                                                                                                                                                                       |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                                                                                           |
| Red if       | A member's `tests/tsconfig.json` does not extend the base the contract pins (`../tsconfig.json` for a package or tool, the browser preset for an app).                                       |
| Mutation     | Remove `"extends"` from `packages/theme/tests/tsconfig.json`.                                                                                                                                |
| Verified     | read, 2026-12-19                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                       |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > theme
  test config extends the package root with Node globals only: RISK-pkg-tscfg-03"

### RISK-pkg-tscfg-19 — A tool stops extending the node preset

| Field        | Value                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                      |
| Failure      | A tool `tsconfig.json` stops extending the node preset, so that tool's options drift from the contract.             |
| Impact       | 3 (Moderate): one tool is checked under different rules; a type error can pass in that tool and fail in the others. |
| Likelihood   | 2 (Unlikely): every tool extends the node preset today; removing the `extends` is a deliberate edit.                |
| Tier         | medium                                                                                                              |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                  |
| Red if       | A tool `tsconfig.json` does not extend `@repo/typescript-config/node-tooling.json`.                                 |
| Mutation     | Remove `"extends"` from `tools/build/tsconfig.json`.                                                                |
| Verified     | read, 2026-12-19                                                                                                    |
| Status       | tested                                                                                                              |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "tool tsconfigs > build
  extends the node preset with only its pinned compilerOptions: RISK-pkg-tscfg-03"

### RISK-pkg-tscfg-20 — The node preset stops dropping the DOM libs

| Field        | Value                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                               |
| Failure      | `node-tooling.json` stops dropping the DOM libs, so tool code compiles against browser globals; a `document` or `window` reference in a tool type-checks and then throws when the tool runs. |
| Impact       | 3 (Moderate): the type gate passes browser-only code in a Node tool; the tool crashes at build or gate time and the type gate no longer catches it.                                          |
| Likelihood   | 2 (Unlikely): a one-line edit removing the `lib` override is the reachable state.                                                                                                            |
| Tier         | medium                                                                                                                                                                                       |
| Requirements | `REQ-pkg-tscfg-03`                                                                                                                                                                           |
| Red if       | The resolved `node-tooling.json` includes the DOM libs.                                                                                                                                      |
| Mutation     | Delete `"lib": ["ESNext"]` from `node-tooling.json`.                                                                                                                                         |
| Verified     | read, 2026-12-19                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                       |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  node-tooling.json opts into Node and drops the DOM libs: RISK-pkg-tscfg-02"

### RISK-pkg-tscfg-21 — A builder ships without the shell spec file

| Field        | Value                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                  |
| Failure      | An app ships no `tests/e2e/shell.spec.ts`, so the builder loses the shared frame check while the rest of its suite stays green. |
| Impact       | 3 (Moderate): the shell chrome can ship bare and no test names it.                                                              |
| Likelihood   | 2 (Unlikely): the gate runs over every app and the scaffold emits the spec.                                                     |
| Tier         | medium                                                                                                                          |
| Requirements | `REQ-pkg-tscfg-05`                                                                                                              |
| Red if       | Any app has no `tests/e2e/shell.spec.ts`.                                                                                       |
| Mutation     | Delete `apps/test-pyramid/tests/e2e/shell.spec.ts`.                                                                             |
| Verified     | read, 2026-12-11                                                                                                                |
| Status       | tested                                                                                                                          |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-e2e-shell.test.ts` — "RISK-pkg-tscfg-06 every
  builder registers the shared shell suite > test-pyramid has a shell spec calling
  describeShellFrame"

### RISK-pkg-tscfg-22 — The scaffold ships no shell spec template

| Field        | Value                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                              |
| Failure      | The scaffold ships no shell spec template, so a freshly scaffolded builder lacks the shared frame check and fails the app gate only after someone edits it. |
| Impact       | 3 (Moderate): the next builder starts broken and the scaffold's promises are false; a manual repair is needed.                                              |
| Likelihood   | 2 (Unlikely): a template edit or deletion is the only path in; the template test reads the templates.                                                       |
| Tier         | medium                                                                                                                                                      |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                                          |
| Red if       | The scaffold's shell spec template is missing.                                                                                                              |
| Mutation     | Delete `tools/scaffold/template-builder/tests/e2e/shell.spec.ts.tmpl`.                                                                                      |
| Verified     | read, 2026-12-19                                                                                                                                            |
| Status       | tested                                                                                                                                                      |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > registers the shared shell suite"

### RISK-pkg-tscfg-23 — An app declares no identity

| Field        | Value                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                  |
| Failure      | An app ships no `app-meta` declaration, so the identity the scaffold and the config-contract gate read is missing and the build, entry, descriptor and exporter cannot derive from it. |
| Impact       | 3 (Moderate): the app's identity is unreadable; a code fix and rebuild recover.                                                                                                        |
| Likelihood   | 2 (Unlikely): the scaffold writes one declaration; a rename or a removal reaches the zero state.                                                                                       |
| Tier         | medium                                                                                                                                                                                 |
| Requirements | `REQ-pkg-tscfg-06`                                                                                                                                                                     |
| Red if       | An app's `src/app-meta.ts` does not carry its `id`, `fileBase` and a `canvasId`.                                                                                                       |
| Mutation     | Remove the `export const APP_META` declaration from `apps/test-pyramid/src/app-meta.ts`.                                                                                               |
| Verified     | read, 2026-12-11                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                 |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-meta.test.ts` — "RISK-pkg-tscfg-08 one app-meta
  per builder > test-pyramid declares its identity in src/app-meta.ts"

### RISK-pkg-tscfg-24 — A scaffold template renders with a leftover token

| Field        | Value                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                               |
| Failure      | A scaffold template keeps a placeholder after substitution, so a freshly scaffolded builder ships a literal `__TOKEN__` in a file and the suite stays green. |
| Impact       | 3 (Moderate): the next builder starts with a visible placeholder; a manual repair or a re-scaffold is needed.                                                |
| Likelihood   | 2 (Unlikely): only a template or substitution-table edit reaches it; the test renders every template on each run.                                            |
| Tier         | medium                                                                                                                                                       |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                                           |
| Red if       | A rendered template still matches `__[A-Z][A-Z\d_]*__`.                                                                                                      |
| Mutation     | Put a placeholder inside a `SUBSTITUTIONS` value in `app-template.test.ts`.                                                                                  |
| Verified     | read, 2026-12-19                                                                                                                                             |
| Status       | tested                                                                                                                                                       |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > renders every template with no placeholder left"

### RISK-pkg-tscfg-25 — A scaffold template uses a token create-builder does not substitute

| Field        | Value                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                            |
| Failure      | A raw template gains a token `create-builder` does not substitute, so a freshly scaffolded builder ships a literal token. |
| Impact       | 3 (Moderate): the next builder starts with a visible placeholder; a manual repair or a re-scaffold is needed.             |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the test renders every template on each run.                           |
| Tier         | medium                                                                                                                    |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                        |
| Red if       | A raw template uses a token `create-builder` does not substitute.                                                         |
| Mutation     | Add an unknown `__FOO__` token to a template file under `tools/scaffold/template-builder/`.                               |
| Verified     | read, 2026-12-19                                                                                                          |
| Status       | tested                                                                                                                    |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > uses only the placeholders create-builder substitutes"

### RISK-pkg-tscfg-26 — A scaffold test template cites a REQ marker

| Field        | Value                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                   |
| Failure      | A rendered `.ts` test template cites a `REQ` marker, so a freshly scaffolded builder's suite fails the requirements gate until someone edits it. |
| Impact       | 3 (Moderate): the next builder starts with a suite the gate reds; a manual repair is needed.                                                     |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the test renders every test template on each run.                                             |
| Tier         | medium                                                                                                                                           |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                               |
| Red if       | A rendered `.ts` test template cites a `REQ` marker.                                                                                             |
| Mutation     | Add a `REQ` marker to `tests/unit/style.test.ts.tmpl` under `tools/scaffold/template-builder/`.                                                  |
| Verified     | read, 2026-12-19                                                                                                                                 |
| Status       | tested                                                                                                                                           |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > renders the test templates without a requirement marker"

### RISK-pkg-tscfg-27 — The tier discovers fewer packages than the committed list

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                     |
| Failure      | The tier's package classifier discovers fewer packages than the committed list, so the matching `it.each` loop covers fewer members than its tier. |
| Impact       | 3 (Moderate): packages outside the discovered set escape the shared-preset contract; recovery is a classifier fix and a re-run.                    |
| Likelihood   | 2 (Unlikely): a deleted `packages/<name>/package.json` silently shrinks the set.                                                                   |
| Tier         | medium                                                                                                                                             |
| Requirements | —                                                                                                                                                  |
| Red if       | `PACKAGE_NAMES` does not equal the committed `EXPECTED_PACKAGE_NAMES`.                                                                             |
| Mutation     | Delete eight `packages/*/package.json` files so `packageNames()` discovers four.                                                                   |
| Verified     | read, 2026-12-19                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > finds
  every workspace package"

### RISK-pkg-tscfg-28 — The tier's package tree reading shrinks below the committed list

| Field        | Value                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                       |
| Failure      | The tier's package tree reading shrinks below the committed list, so the matching `it.each` loop covers fewer members than its tier. |
| Impact       | 3 (Moderate): packages outside the discovered set escape the shared-preset contract; recovery is a classifier fix and a re-run.      |
| Likelihood   | 2 (Unlikely): a moved `packages/<name>` directory silently shrinks the set.                                                          |
| Tier         | medium                                                                                                                               |
| Requirements | —                                                                                                                                    |
| Red if       | `packageDirectories()` differs from the committed `EXPECTED_PACKAGE_NAMES`.                                                          |
| Mutation     | Move eight `packages/*` directories out of the tree.                                                                                 |
| Verified     | read, 2026-12-19                                                                                                                     |
| Status       | tested                                                                                                                               |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > pins
  the expected package list to the packages/ tree"

### RISK-pkg-tscfg-29 — The tier discovers fewer tools than the committed list

| Field        | Value                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                               |
| Failure      | The tier's tool classifier discovers fewer tools than the committed list, so the matching `it.each` loop covers fewer members than its tier. |
| Impact       | 3 (Moderate): tools outside the discovered set escape the shared-preset contract; recovery is a classifier fix and a re-run.                 |
| Likelihood   | 2 (Unlikely): a deleted `tools/<name>/package.json` silently shrinks the set.                                                                |
| Tier         | medium                                                                                                                                       |
| Requirements | —                                                                                                                                            |
| Red if       | `TOOL_NAMES` does not equal the committed `EXPECTED_TOOL_NAMES`.                                                                             |
| Mutation     | Delete `tools/gate/package.json` so `toolNames()` discovers three.                                                                           |
| Verified     | read, 2026-12-19                                                                                                                             |
| Status       | tested                                                                                                                                       |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "tool tsconfigs > finds
  every tool: RISK-pkg-tscfg-03"

### RISK-pkg-tscfg-30 — The tier's tool tree reading shrinks below the committed list

| Field        | Value                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                    |
| Failure      | The tier's tool tree reading shrinks below the committed list, so the matching `it.each` loop covers fewer members than its tier. |
| Impact       | 3 (Moderate): tools outside the discovered set escape the shared-preset contract; recovery is a classifier fix and a re-run.      |
| Likelihood   | 2 (Unlikely): a moved `tools/<name>` directory silently shrinks the set.                                                          |
| Tier         | medium                                                                                                                            |
| Requirements | —                                                                                                                                 |
| Red if       | `toolDirectories()` differs from the committed `EXPECTED_TOOL_NAMES`.                                                             |
| Mutation     | Move `tools/scaffold` out of the tree.                                                                                            |
| Verified     | read, 2026-12-19                                                                                                                  |
| Status       | tested                                                                                                                            |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "tool tsconfigs > pins the
  expected tool list to the tools/ tree: RISK-pkg-tscfg-03"

### RISK-pkg-tscfg-31 — An app that loses src/ passes the tier unnamed

| Field        | Value                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                              |
| Failure      | An app that has lost `src/` passes the contract tier silently, so the tier claims every app is checked while a broken member walks through. |
| Impact       | 3 (Moderate): the tier's coverage promise is false for that app; recovery is a classifier fix and a re-run.                                 |
| Likelihood   | 2 (Unlikely): a botched move or rename is the path to a member with `package.json` but no `src/`.                                           |
| Tier         | medium                                                                                                                                      |
| Requirements | —                                                                                                                                           |
| Red if       | `appNames()` returns a member with no `src/` instead of naming it.                                                                          |
| Mutation     | Remove the broken-member throw from `appNames` in `packages/typescript-config/tests/unit/apps.ts`.                                          |
| Verified     | read, 2026-12-11                                                                                                                            |
| Status       | tested                                                                                                                                      |

**Tests**

- unit — `packages/typescript-config/tests/unit/apps.test.ts` — "the app-name helper classifies a
  workspace member, not any directory > names a member that has lost src instead of leaving it to a
  reader"

### RISK-pkg-tscfg-32 — An app stops deriving its wiring from APP_META

| Field        | Value                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                               |
| Failure      | An app stops deriving its build, boot or export wiring from `APP_META` and hardcodes a name, so the bundle, canvas or download names drift from the app's identity. |
| Impact       | 3 (Moderate): the built page, export file names or canvas wiring disagree with the declared identity; a code fix and rebuild recover.                               |
| Likelihood   | 2 (Unlikely): the scaffold and the current apps derive everything; a hand edit replacing one reference is the path.                                                 |
| Tier         | medium                                                                                                                                                              |
| Requirements | `REQ-pkg-tscfg-06`                                                                                                                                                  |
| Red if       | An app's `tsdown.config.ts` does not read `APP_META.id`, `APP_META.canvasId` and `APP_META.fileBase`.                                                               |
| Mutation     | Delete `APP_META.canvasId` from `apps/test-pyramid/tsdown.config.ts`.                                                                                               |
| Verified     | read, 2026-12-11                                                                                                                                                    |
| Status       | tested                                                                                                                                                              |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-meta.test.ts` — "RISK-pkg-tscfg-08 one app-meta
  per builder > test-pyramid builds, boots and exports from APP_META"

### RISK-pkg-tscfg-33 — The scaffold's tsconfig templates drift from the chain

| Field        | Value                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                       |
| Failure      | The scaffold's tsconfig templates drift from the chain, so a freshly scaffolded builder fails the app gate before anyone touches it. |
| Impact       | 3 (Moderate): the next builder starts broken; a manual repair or a re-scaffold is needed.                                            |
| Likelihood   | 2 (Unlikely): the template fell behind this gate before; the test reads the templates directly.                                      |
| Tier         | medium                                                                                                                               |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                   |
| Red if       | The scaffold's `tsconfig.json.tmpl` does not extend the browser preset with no re-declared `compilerOptions`.                        |
| Mutation     | Add `"compilerOptions": { "strict": false }` to `tools/scaffold/template-builder/tsconfig.json.tmpl`.                                |
| Verified     | read, 2026-12-19                                                                                                                     |
| Status       | tested                                                                                                                               |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > emits the shared tsconfig chain"

### RISK-pkg-tscfg-34 — The scaffold's identity and boot templates drift

| Field        | Value                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                     |
| Failure      | The scaffold's identity and boot templates drift, so a freshly scaffolded builder boots wrong or ships the removed export wrapper. |
| Impact       | 3 (Moderate): the next builder starts with broken wiring; a manual repair or a re-scaffold is needed.                              |
| Likelihood   | 2 (Unlikely): the template is read by the test on every run; a template edit is the only path in.                                  |
| Tier         | medium                                                                                                                             |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                 |
| Red if       | The scaffold's `src/app-meta.ts.tmpl` is missing.                                                                                  |
| Mutation     | Delete `tools/scaffold/template-builder/src/app-meta.ts.tmpl`.                                                                     |
| Verified     | read, 2026-12-19                                                                                                                   |
| Status       | tested                                                                                                                             |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > declares identity in app-meta and boots through the
  shared entry"

### RISK-pkg-tscfg-35 — The scaffold's style templates bypass the factory

| Field        | Value                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                  |
| Failure      | The scaffold's style templates drift, so a freshly scaffolded builder's style registry diverges from the shared assembly order. |
| Impact       | 3 (Moderate): the next builder seeds its style outside the factory; a manual repair or a re-scaffold is needed.                 |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the test reads the templates.                                                |
| Tier         | medium                                                                                                                          |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                              |
| Red if       | The scaffold's `style.ts.tmpl` calls `assembleStyle` instead of the style factory.                                              |
| Mutation     | Add `assembleStyle(` to `tools/scaffold/template-builder/src/style.ts.tmpl`.                                                    |
| Verified     | read, 2026-12-19                                                                                                                |
| Status       | tested                                                                                                                          |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > states the visual language in a vocabulary and seeds
  through the factory"

### RISK-pkg-tscfg-36 — An obsolete module reappears in the scaffold template

| Field        | Value                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                         |
| Failure      | A module the manifest replaced (`export`, `url-state` or `validate`) reappears in the template, so a freshly scaffolded builder ships a stale module its boot ignores. |
| Impact       | 3 (Moderate): the next builder starts with dead wiring; a manual repair or a re-scaffold is needed.                                                                    |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the test reads the templates.                                                                                       |
| Tier         | medium                                                                                                                                                                 |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                                                     |
| Red if       | The template ships an `src/export.ts.tmpl`.                                                                                                                            |
| Mutation     | Add `src/export.ts.tmpl` to `tools/scaffold/template-builder/`.                                                                                                        |
| Verified     | read, 2026-12-19                                                                                                                                                       |
| Status       | tested                                                                                                                                                                 |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > ships no module the manifest replaced"

### RISK-pkg-tscfg-37 — The scaffold template drops the canvas-pointer kit wiring

| Field        | Value                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                  |
| Failure      | The scaffold template stops importing `createCanvasPointer` from `@repo/ui` or calling it, so a freshly scaffolded builder ships a hand-built press-dispatch skeleton or no wired editor and the template's promises are false. |
| Impact       | 3 (Moderate): the next builder starts without the shared press-dispatch entry point; a manual repair or a re-scaffold is needed.                                                                                                |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the package test reads the template on every run.                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                                                                                                              |
| Red if       | Comment-stripped `src/editor/pointer.ts.tmpl` does not import `createCanvasPointer` from `@repo/ui`, does not call it with an empty candidate list, or hand-builds a `pointerdown` listener.                                    |
| Mutation     | Remove the `createCanvasPointer` import from `tools/scaffold/template-builder/src/editor/pointer.ts.tmpl`.                                                                                                                      |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                          |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > wires the canvas-pointer kit from @repo/ui into the
  generated editor"

### RISK-pkg-tscfg-38 — The scaffold's playwright config template loses the PlaywrightTestConfig annotation

| Field        | Value                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                          |
| Failure      | The scaffold's `playwright.config.ts.tmpl` drops the explicit `PlaywrightTestConfig` annotation on its config export, so a freshly scaffolded builder's declaration-emitting `typecheck:config` fails with TS2883 instead of compiling. |
| Impact       | 3 (Moderate): the next builder fails `typecheck:config` and `build` on its first run; a manual annotation repair or a re-scaffold recovers.                                                                                             |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the package test reads the template on every run.                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                  |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                                                                                                                      |
| Red if       | The scaffold's `playwright.config.ts.tmpl` no longer declares the annotated `const config: PlaywrightTestConfig` binding, so a freshly scaffolded builder's declaration emit fails TS2883.                                              |
| Mutation     | Delete the `: PlaywrightTestConfig` annotation from the `const config` binding in `tools/scaffold/template-builder/playwright.config.ts.tmpl`.                                                                                          |
| Verified     | probe (pnpm exec vitest run --root tmp/probe-tscfg-annot, red), 2026-12-20                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                  |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > annotates the playwright config so declaration emit
  stays local"
