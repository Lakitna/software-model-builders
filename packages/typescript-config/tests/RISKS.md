# Risks — typescript-config (`typescript-config`)

The shared compiler presets and the config-contract tier that proves the builder apps consume them.
A broken preset is usually a compile error, so this file records the silent ones: a preset that
undoes the base, a member that re-declares an option, and an identity field no gate reads. The
config-contract tier is the package's own test tier; every medium row below is proven by it, and the
low app-meta field row is the exception.

Medium+ totals: 9 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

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
| Verified     | read, 2026-12-09                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                         |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  base.json is the strict default: RISK-pkg-tscfg-01 / RISK-pkg-tscfg-02"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  browser-app.json adds the DOM libs and no Node types: RISK-pkg-tscfg-01 / RISK-pkg-tscfg-02"

### RISK-pkg-tscfg-02 — A preset undoes a base strict flag

| Field        | Value                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                        |
| Failure      | `base.json`, `browser-app.json` or `node-tooling.json` drops or re-declares a strict-family option (for example `"strict": false`); every consumer inherits the weakened option and type errors pass the gate.        |
| Impact       | 4 (Major): strictness is silently off for a whole tier; the gate still passes and type errors ship.                                                                                                                   |
| Likelihood   | 2 (Unlikely): the presets are five-line files and the base test pins the four flags; a one-line edit is the reachable state.                                                                                          |
| Tier         | high                                                                                                                                                                                                                  |
| Requirements | `REQ-pkg-tscfg-01`, `REQ-pkg-tscfg-02`, `REQ-pkg-tscfg-03`                                                                                                                                                            |
| Red if       | The resolved `base.json`, `browser-app.json` or `node-tooling.json` no longer carries `strict: true` and the base flags, so a consumer of that file compiles with a weakened option while the type gate still passes. |
| Mutation     | Delete `"strict": true` from `base.json`; or add `"strict": false` to the `compilerOptions` of `browser-app.json`; or add it to `node-tooling.json`.                                                                  |
| Verified     | read, 2026-12-09                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  base.json is the strict default: RISK-pkg-tscfg-01 / RISK-pkg-tscfg-02"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  browser-app.json adds the DOM libs and no Node types: RISK-pkg-tscfg-01 / RISK-pkg-tscfg-02"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "the presets themselves >
  node-tooling.json opts into Node and drops the DOM libs: RISK-pkg-tscfg-02"

### RISK-pkg-tscfg-03 — A package, tool or tests tsconfig re-declares a compiler option and drifts

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | A package or tool `tsconfig.json`, or any app, package or tool `tests/tsconfig.json`, re-declares a compiler option outside the pinned exemption (`PACKAGE_COMPILER_OPTIONS`/`TOOL_COMPILER_OPTIONS`) alongside the preset; the contract tier pins every such file's preset and its exact `compilerOptions`, so a member or tool that adds `"strict": false` is caught before the gate goes green. |
| Impact       | 3 (Moderate): one member's source or test tier is checked with a weaker option; a type error slips through and the editor and gate disagree.                                                                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): every package and tool extends a preset today, and the only intentional re-declarations are the pinned maps (`e2e-support`'s `types: ["node"]`, and `allowImportingTsExtensions` for `workspace-state`, `board` and `gate`).                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-tscfg-04`                                                                                                                                                                                                                                                                                                                                                                                 |
| Red if       | A package `tsconfig.json` declares a `compilerOptions` key other than its pinned map (`e2e-support`'s `types: ["node"]` or `workspace-state`'s `allowImportingTsExtensions`), a tool `tsconfig.json` declares a key other than its pinned map (`board`/`gate` `allowImportingTsExtensions`), or any app, package or tool `tests/tsconfig.json` declares a key other than `types: ["node"]`.        |
| Mutation     | Add `"strict": false` to the `compilerOptions` of `packages/theme/tests/tsconfig.json` (reds the theme test case); the same add to `packages/theme/tsconfig.json`, `apps/test-pyramid/tests/tsconfig.json` or `tools/build/tsconfig.json` reds that member's own case.                                                                                                                             |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > theme
  extends a shared preset with only its pinned compilerOptions: RISK-pkg-tscfg-03"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > theme
  test config extends the package root with Node globals only: RISK-pkg-tscfg-03"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "app tsconfigs >
  test-pyramid test config extends the preset with Node globals"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "tool tsconfigs > build
  extends the node preset with only its pinned compilerOptions: RISK-pkg-tscfg-03"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "tool tsconfigs > board test
  config extends the tool root with Node globals only: RISK-pkg-tscfg-03"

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
| Verified     | read, 2026-12-09                                                                                                                      |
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
| Verified     | read, 2026-12-09                                                                                                                                                            |
| Status       | tested                                                                                                                                                                      |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-e2e-shell.test.ts` — "RISK-pkg-tscfg-06 every
  builder registers the shared shell suite > test-pyramid has a shell spec calling
  describeShellFrame"
- unit — `packages/typescript-config/tests/unit/app-e2e-shell.test.ts` — "RISK-pkg-tscfg-06 every
  builder registers the shared shell suite > shift-left-right has a shell spec calling
  describeShellFrame"
- unit — `packages/typescript-config/tests/unit/app-e2e-shell.test.ts` — "RISK-pkg-tscfg-06 every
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
| Mutation     | Remove `describeShellFrame(` from `tools/scaffold/template-builder/tests/e2e/shell.spec.ts.tmpl`.                                                                                                              |
| Verified     | read, 2026-12-09                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                         |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-07 the
  scaffold follows the current app pattern > registers the shared shell suite"

### RISK-pkg-tscfg-08 — An app declares its identity twice or not at all

| Field        | Value                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                       |
| Failure      | An app ships zero or two `app-meta` declarations, so the identity the scaffold and the config-contract gate read is missing or ambiguous and one copy wins by import order. |
| Impact       | 3 (Moderate): The app's identity is unreadable or the wrong copy is used; a code fix and rebuild recover.                                                                   |
| Likelihood   | 2 (Unlikely): The scaffold writes one declaration; a hand copy or a rename reaches the second.                                                                              |
| Tier         | medium                                                                                                                                                                      |
| Requirements | `REQ-pkg-tscfg-06`                                                                                                                                                          |
| Red if       | An app has no `app-meta` declaration, or two declarations export the same `APP_META` identity fields.                                                                       |
| Mutation     | Add a second `apps/test-pyramid/src/app-meta-2.ts` exporting another `APP_META`.                                                                                            |
| Verified     | probe (a second `APP_META` export reds the new case), 2026-12-04                                                                                                            |
| Status       | tested                                                                                                                                                                      |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-meta.test.ts` — "RISK-pkg-tscfg-08 one app-meta
  per builder > test-pyramid declares APP_META exactly once"

### RISK-pkg-tscfg-09 — A scaffold template renders with a leftover token or an off-scheme ledger

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | A template gains an unknown `__TOKEN__`, keeps a placeholder after substitution, a rendered `.ts` test template cites a `REQ` marker, or its rendered `tests/RISKS.md` no longer declares six risks mapping one-to-one to `REQ-app-<name>-01..05` plus `REQ-07`, so a freshly scaffolded builder ships a literal token, a REQ citation or a broken ledger and the suite stays green.                                                                      |
| Impact       | 3 (Moderate): the next builder starts with a visible placeholder or a ledger that no longer maps its requirements; a manual repair or a re-scaffold is needed.                                                                                                                                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): a template edit is the only path in; the test renders every template on each run.                                                                                                                                                                                                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-tscfg-07`                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Red if       | A rendered template still matches `__[A-Z][A-Z\d_]*__`, a raw template uses a token `create-builder` does not substitute, the rendered `tests/RISKS.md` does not declare `RISK-app-<name>-01..06` with the matching requirements, or a rendered `.ts` test template cites a `REQ` marker.                                                                                                                                                                 |
| Mutation     | Drop `RISK-app-__APP_NAME__-04` from `tools/scaffold/template-builder/tests/RISKS.md.tmpl` (renders fewer than six risks, reds the ledger case); add a `REQ` marker to a `.test.ts.tmpl`/`.spec.ts.tmpl` template (reds the requirement-marker case); add an unknown `__FOO__` token to a template (reds the placeholder-allowlist case); put a placeholder inside a `SUBSTITUTIONS` value in `app-template.test.ts` (reds the no-placeholder-left case). |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > renders the risks ledger with six risks mapped to the
  generated requirements"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > renders the test templates without a requirement marker"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > uses only the placeholders create-builder substitutes"
- unit — `packages/typescript-config/tests/unit/app-template.test.ts` — "RISK-pkg-tscfg-09 the
  scaffold templates render cleanly > renders every template with no placeholder left"

### RISK-pkg-tscfg-10 — The config-contract tier discovers fewer apps, packages or tools than its floor

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Failure      | The config-contract tier discovers fewer apps, packages or tools than the workspace holds — a deleted `package.json` or `tools/<name>/package.json`, a moved directory or an emptied set — so the matching `it.each` loop covers fewer members than its tier, and `APP_NAMES` shrinking below three is the app half. Only a three-member floor stood between the tier and a vacuous green.                                                                    |
| Impact       | 3 (Moderate): members outside the discovered set escape the shared-preset contract; recovery is a classifier fix and a re-run.                                                                                                                                                                                                                                                                                                                                |
| Likelihood   | 2 (Unlikely): the classifier is small and pinned today, but a deleted `package.json` or `tools/<name>/package.json`, or a moved directory, silently shrinks the set.                                                                                                                                                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Requirements | —                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Red if       | `APP_NAMES` holds fewer than three members, or `PACKAGE_NAMES` does not equal the committed `EXPECTED_PACKAGE_NAMES`, `packageDirectories()` differs from it, `TOOL_NAMES` does not equal the committed `EXPECTED_TOOL_NAMES`, or `toolDirectories()` differs from it; a truncation that leaves four packages reds `finds every workspace package` or its pin case, and a deleted tool reds `finds every tool` or its pin case.                               |
| Mutation     | Delete eight `packages/*/package.json` files so `packageNames()` discovers four (reds `finds every workspace package`), move eight `packages/*` directories out (reds both package cases), return `[]` from `appNames` in `packages/typescript-config/tests/unit/apps.ts` (reds `finds every builder app`), delete `tools/gate/package.json` so `toolNames()` discovers three (reds `finds every tool`), or move `tools/scaffold` out (reds both tool cases). |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

**Tests**

- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > finds
  every workspace package"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "package tsconfigs > pins
  the expected package list to the packages/ tree"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "app tsconfigs > finds every
  builder app"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "tool tsconfigs > finds
  every tool: RISK-pkg-tscfg-03"
- unit — `packages/typescript-config/tests/unit/app-tsconfig.test.ts` — "tool tsconfigs > pins the
  expected tool list to the tools/ tree: RISK-pkg-tscfg-03"
