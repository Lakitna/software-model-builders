# Risks — typescript-config (`typescript-config`)

The shared compiler presets and the config-contract tier that proves the builder apps consume them.
A broken preset is usually a compile error, so this file records the silent ones: a preset that
undoes the base, a member that re-declares an option, and an identity field no gate reads. The
config-contract tier is the package's own test tier; six of the seven rows below are proven by it,
and the low app-meta row is not.

Medium+ totals: 6 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                | Tier   | Kind           | Status |
| ------------------- | ------ | -------------- | ------ |
| `RISK-pkg-tscfg-01` | high   | test-integrity | tested |
| `RISK-pkg-tscfg-02` | high   | test-integrity | tested |
| `RISK-pkg-tscfg-03` | medium | test-integrity | tested |
| `RISK-pkg-tscfg-04` | low    | model          | gap    |
| `RISK-pkg-tscfg-05` | medium | test-integrity | tested |
| `RISK-pkg-tscfg-06` | medium | test-integrity | tested |
| `RISK-pkg-tscfg-07` | medium | test-integrity | tested |

### RISK-pkg-tscfg-01 — The browser preset stops excluding Node types

| Field        | Value                                                                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                 |
| Failure      | `base.json` stops declaring `types: []` (or a browser preset adds Node types), so every app's `src/` resolves the hoisted `@types/node`; a `process` or `Buffer` reference compiles and then fails in the browser instead of at the type gate. |
| Impact       | 4 (Major): a core flow can throw in the browser where the type gate said the code was valid; recovery is a code fix and a fresh build or export.                                                                                               |
| Likelihood   | 3 (Possible): the flag is one line in the shared preset every app inherits, and all three apps already carry `@types/node` for their test configs.                                                                                             |
| Tier         | high                                                                                                                                                                                                                                           |
| Requirements | `REQ-pkg-tscfg-02`                                                                                                                                                                                                                             |
| Red if       | `base.json` does not declare `types: []`, or a browser preset's resolved options include Node types, so a `process` or `Buffer` reference in `src/` compiles.                                                                                  |
| Mutation     | Delete `"types": []` from `base.json`.                                                                                                                                                                                                         |
| Verified     | read, 2026-12-02                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                         |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  base.json is the strict default: REQ-pkg-tscfg-01"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  browser-app.json adds the DOM libs and no Node types: REQ-pkg-tscfg-02"

### RISK-pkg-tscfg-02 — A preset undoes a base strict flag

| Field        | Value                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                           |
| Failure      | `browser-app.json` or `node-tooling.json` re-declares a strict-family option (for example `"strict": false`); every consumer inherits the weakened option and type errors pass the gate. |
| Impact       | 4 (Major): strictness is silently off for a whole tier; the gate still passes and type errors ship.                                                                                      |
| Likelihood   | 2 (Unlikely): both presets are five-line files today and the base test pins the four flags in `base.json` itself.                                                                        |
| Tier         | high                                                                                                                                                                                     |
| Requirements | `REQ-pkg-tscfg-01`, `REQ-pkg-tscfg-02`, `REQ-pkg-tscfg-03`                                                                                                                               |
| Red if       | The resolved `browser-app.json` or `node-tooling.json` no longer inherits `strict: true` and the base flags, while `base.json` still does.                                               |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `browser-app.json`.                                                                                                                    |
| Verified     | read, 2026-12-02                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                   |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  base.json is the strict default: REQ-pkg-tscfg-01"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  browser-app.json adds the DOM libs and no Node types: REQ-pkg-tscfg-02"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  node-tooling.json opts into Node and drops the DOM libs: REQ-pkg-tscfg-03"

### RISK-pkg-tscfg-03 — A package or tests tsconfig re-declares a compiler option and drifts

| Field        | Value                                                                                                                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                         |
| Failure      | A package `tsconfig.json` or any `tests/tsconfig.json` re-declares a compiler option alongside the preset; the app gate reads only the apps' root configs and the `types` of their test configs, so a member can add `"strict": false` and type-check under weaker rules indefinitely. |
| Impact       | 3 (Moderate): one member's source or test tier is checked with a weaker option; a type error slips through and the editor and gate disagree.                                                                                                                                           |
| Likelihood   | 2 (Unlikely): every package extends a preset today; `e2e-support`'s `types: ["node"]` is the only intentional re-declaration.                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                                                                                                                                                                                     |
| Red if       | A package `tsconfig.json` or any `tests/tsconfig.json` declares a `compilerOptions` key other than the `types: ["node"]` opt-in.                                                                                                                                                       |
| Mutation     | Add `"strict": false` to `packages/theme/tests/tsconfig.json`'s `compilerOptions`.                                                                                                                                                                                                     |
| Verified     | read, 2026-12-02                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > %s
  extends a shared preset without re-declaring compilerOptions: REQ-pkg-tscfg-04" (generated for
  each package)
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > theme
  test config extends the package root with Node globals only: REQ-pkg-tscfg-04" (generated for each
  package; the mutation's failing case)
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "app tsconfigs > %s test
  config extends the preset with Node globals" (generated for each app; exact `compilerOptions`)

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
| Status       | gap                                                                                                                                                                                                                                             |

**Tests**

### RISK-pkg-tscfg-05 — An app re-inlines compilerOptions and strictness drifts

| Field        | Value                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                        |
| Failure      | An app stops extending the shared browser preset or re-declares `compilerOptions`, so its strictness drifts from every other builder. |
| Impact       | 3 (Moderate): one app is checked under different rules; a type error can pass in that app and fail in the others.                     |
| Likelihood   | 2 (Unlikely): the gate reads every app root and the scaffold emits the chain.                                                         |
| Tier         | medium                                                                                                                                |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                                    |
| Red if       | An app's `tsconfig.json` does not extend `@repo/typescript-config/browser-app.json`, or declares `compilerOptions`.                   |
| Mutation     | Add `"compilerOptions": { "strict": false }` to `apps/test-pyramid/tsconfig.json`.                                                    |
| Verified     | read, 2026-12-01                                                                                                                      |
| Status       | tested                                                                                                                                |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "app tsconfigs >
  test-pyramid extends the shared preset without re-declaring compilerOptions"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "app tsconfigs >
  shift-left-right extends the shared preset without re-declaring compilerOptions"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "app tsconfigs >
  test-automation-mindsets extends the shared preset without re-declaring compilerOptions"

### RISK-pkg-tscfg-06 — A builder ships without the shared shell suite

| Field        | Value                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                              |
| Failure      | An app's `tests/e2e/shell.spec.ts` is missing or no longer calls `describeShellFrame`, so the builder loses the shared frame check while the rest of its suite stays green. |
| Impact       | 3 (Moderate): the shell chrome can ship bare (the 2026-11-01 mindset failure) and no test names it.                                                                         |
| Likelihood   | 2 (Unlikely): the gate runs over every app and the scaffold emits the spec.                                                                                                 |
| Tier         | medium                                                                                                                                                                      |
| Requirements | `REQ-pkg-tscfg-05`                                                                                                                                                          |
| Red if       | Any app has no `tests/e2e/shell.spec.ts`, or the file does not contain `describeShellFrame(`.                                                                               |
| Mutation     | Delete the `describeShellFrame(` call from `apps/test-pyramid/tests/e2e/shell.spec.ts`.                                                                                     |
| Verified     | read, 2026-12-01                                                                                                                                                            |
| Status       | tested                                                                                                                                                                      |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-e2e-shell.test.ts` — "REQ-pkg-tscfg-05 every
  builder registers the shared shell suite > test-pyramid has a shell spec calling
  describeShellFrame"
- unit — `packages/typescript-config/tests/unit/app-e2e-shell.test.ts` — "REQ-pkg-tscfg-05 every
  builder registers the shared shell suite > shift-left-right has a shell spec calling
  describeShellFrame"
- unit — `packages/typescript-config/tests/unit/app-e2e-shell.test.ts` — "REQ-pkg-tscfg-05 every
  builder registers the shared shell suite > test-automation-mindsets has a shell spec calling
  describeShellFrame"

### RISK-pkg-tscfg-07 — The scaffold drops the shared shell registration

| Field        | Value                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                 |
| Failure      | The scaffold's `tests/e2e/shell.spec.ts` template stops calling `describeShellFrame`, so a freshly scaffolded builder ships without the shared frame check and fails the app gate only after someone edits it. |
| Impact       | 3 (Moderate): the next builder starts broken and the scaffold's promises are false; a manual repair is needed.                                                                                                 |
| Likelihood   | 2 (Unlikely): the template test reads the templates and two prior drifts are recorded.                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                         |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                                                                                             |
| Red if       | The scaffold's shell spec template is missing or does not contain `describeShellFrame(`.                                                                                                                       |
| Mutation     | Remove `describeShellFrame(` from `scripts/template-builder/tests/e2e/shell.spec.ts.tmpl`.                                                                                                                     |
| Verified     | read, 2026-12-01                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                         |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "REQ-pkg-tscfg-07 the
  scaffold follows the current app pattern > registers the shared shell suite"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "REQ-pkg-tscfg-07 the
  scaffold follows the current app pattern > emits the shared tsconfig chain"
