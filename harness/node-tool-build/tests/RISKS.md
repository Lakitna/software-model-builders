# Risks - node-tool-build (`harness/node-tool-build`)

The generic tsdown factory that bundles a Node CLI entry: one self-contained ESM config per entry,
runtime dependencies inlined, unhashed names and a shared non-destructive output folder. A wrong
value here is a built entry that cannot be spawned or loaded.

Medium+ totals: 8 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                              | Tier | Kind   | Status |
| --------------------------------- | ---- | ------ | ------ |
| `RISK-harness-node-tool-build-01` | high | export | tested |
| `RISK-harness-node-tool-build-02` | high | export | tested |
| `RISK-harness-node-tool-build-03` | high | export | tested |
| `RISK-harness-node-tool-build-04` | high | export | tested |
| `RISK-harness-node-tool-build-05` | high | export | tested |
| `RISK-harness-node-tool-build-06` | high | export | tested |
| `RISK-harness-node-tool-build-07` | high | export | tested |
| `RISK-harness-node-tool-build-08` | high | export | tested |

### RISK-harness-node-tool-build-01 — A CLI build ships the wrong module format

| Field        | Value                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                  |
| Failure      | `defineNodeToolBuild` emits CommonJS, so the built `.js` entry under a `"type": "module"` package cannot run and every bootstrap fails. |
| Impact       | 4 (Major): the command surface cannot run the CLI; a factory fix and rebuild recover.                                                   |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every CLI shares it.                                                 |
| Tier         | high                                                                                                                                    |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                        |
| Red if       | `defineNodeToolBuild({ entries: … })` returns a config whose `format` is not `esm`.                                                     |
| Mutation     | Change `format: 'esm'` to `'cjs'` in `defineNodeToolBuild`.                                                                             |
| Verified     | read, 2026-12-21                                                                                                                        |
| Status       | tested                                                                                                                                  |

**Tests**

- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > returns one
  self-contained ESM node22 config in the array with no minify, dts or content hash"

### RISK-harness-node-tool-build-02 — A CLI build targets the browser

| Field        | Value                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                          |
| Failure      | `defineNodeToolBuild` emits browser-built configs, so the built `.js` entry cannot run under Node 22 and every bootstrap fails. |
| Impact       | 4 (Major): the command surface cannot run the CLI; a factory fix and rebuild recover.                                           |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every CLI shares it.                                         |
| Tier         | high                                                                                                                            |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                |
| Red if       | `defineNodeToolBuild({ entries: … })` returns a config whose `platform` is not `node`.                                          |
| Mutation     | Change `platform: 'node'` to `'browser'` in `defineNodeToolBuild`.                                                              |
| Verified     | read, 2026-12-21                                                                                                                |
| Status       | tested                                                                                                                          |

**Tests**

- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > returns one
  self-contained ESM node22 config in the array with no minify, dts or content hash"

### RISK-harness-node-tool-build-03 — A CLI build targets the wrong Node version

| Field        | Value                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                        |
| Failure      | `defineNodeToolBuild` emits for a newer target than Node 22, so the built entry uses syntax the spawning Node cannot parse and the CLI fails. |
| Impact       | 4 (Major): the command surface cannot run the CLI; a factory fix and rebuild recover.                                                         |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every CLI shares it.                                                       |
| Tier         | high                                                                                                                                          |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                              |
| Red if       | `defineNodeToolBuild({ entries: … })` returns a config whose `target` is not `node22`.                                                        |
| Mutation     | Change `target: 'node22'` to `'esnext'` in `defineNodeToolBuild`.                                                                             |
| Verified     | read, 2026-12-21                                                                                                                              |
| Status       | tested                                                                                                                                        |

**Tests**

- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > returns one
  self-contained ESM node22 config in the array with no minify, dts or content hash"

### RISK-harness-node-tool-build-04 — A shared module becomes a hashed chunk

| Field        | Value                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                       |
| Failure      | `defineNodeToolBuild` re-enables code splitting, so a module shared by two entries becomes a hashed chunk outside the entry file and a sibling spawn or the entry's `main()` guard misfires. |
| Impact       | 4 (Major): the CLI bootstrap or its entry guard fails; a factory fix and rebuild recover.                                                                                                    |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every CLI shares it.                                                                                                      |
| Tier         | high                                                                                                                                                                                         |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                                                                             |
| Red if       | A returned config's `outputOptions.codeSplitting` is not `false`.                                                                                                                            |
| Mutation     | Change `outputOptions: { codeSplitting: false }` to `{ codeSplitting: true }` in `defineNodeToolBuild`.                                                                                      |
| Verified     | read, 2026-12-21                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                       |

**Tests**

- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > returns one
  self-contained ESM node22 config in the array with no minify, dts or content hash"

### RISK-harness-node-tool-build-05 — An entry name loses its fixed `.js` extension

| Field        | Value                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                          |
| Failure      | `outExtensions` stops returning `{ js: '.js' }`, so a built CLI cannot spawn its sibling `<outDir>/<entry>.js` by name and the bootstrap fails. |
| Impact       | 4 (Major): the command surface cannot run a CLI that spawns another; a factory fix and rebuild recover.                                         |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every CLI shares it.                                                         |
| Tier         | high                                                                                                                                            |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                                |
| Red if       | `outExtensions()` does not return `{ js: '.js' }`.                                                                                              |
| Mutation     | Change `outExtensions: () => ({ js: '.js' })` to `({ js: '.mjs' })` in `defineNodeToolBuild`.                                                   |
| Verified     | read, 2026-12-21                                                                                                                                |
| Status       | tested                                                                                                                                          |

**Tests**

- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > returns one
  self-contained ESM node22 config in the array with no minify, dts or content hash"

### RISK-harness-node-tool-build-06 — A CLI build drops an entry

| Field        | Value                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                    |
| Failure      | `defineNodeToolBuild` returns fewer configs than entries, so a built CLI's sibling bundle is never emitted and spawning it by name fails. |
| Impact       | 4 (Major): the command surface cannot run a CLI that spawns another; a factory fix and rebuild recover.                                   |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every CLI shares it.                                                   |
| Tier         | high                                                                                                                                      |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                          |
| Red if       | For two entries the returned array has fewer than one config per entry.                                                                   |
| Mutation     | Return only the first config in `defineNodeToolBuild` (`Object.entries(…).map(…)` → `Object.entries(…).slice(0, 1).map(…)`).              |
| Verified     | read, 2026-12-21                                                                                                                          |
| Status       | tested                                                                                                                                    |

**Tests**

- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > never cleans a
  shared output"

### RISK-harness-node-tool-build-07 — An entry config points at the wrong source

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                         |
| Failure      | An entry config points at another entry's source, so the built CLI runs the wrong `main()` or fails to spawn the sibling it needs.                             |
| Impact       | 4 (Major): the command surface runs the wrong code; a factory fix and rebuild recover.                                                                         |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every CLI shares it.                                                                        |
| Tier         | high                                                                                                                                                           |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                                               |
| Red if       | A returned config's `entry` is not exactly its own key.                                                                                                        |
| Mutation     | Map every key onto the first entry's source in `defineNodeToolBuild` (`entry: { [key]: sourceFile }` → `entry: { [key]: Object.values(options.entries)[0] }`). |
| Verified     | read, 2026-12-21                                                                                                                                               |
| Status       | tested                                                                                                                                                         |

**Tests**

- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > never cleans a
  shared output"

### RISK-harness-node-tool-build-08 — A runtime dependency is externalised in the shared output folder

| Field        | Value                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                                                                         |
| Failure      | `defineNodeToolBuild` leaves tsdown's default dependency handling, so a runtime dependency in the member's `dependencies` is externalised and the built entry fails with `ERR_MODULE_NOT_FOUND` from the shared output folder. |
| Impact       | 4 (Major): the CLI cannot run from `harness/dist/` or `tools/dist/` with no member `node_modules` beside it; a factory fix and rebuild recover.                                                                                |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every CLI shares it.                                                                                                                                        |
| Tier         | high                                                                                                                                                                                                                           |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                                                                                                               |
| Red if       | A built entry importing a runtime dependency cannot load from a shared output folder with no member `node_modules` beside it.                                                                                                  |
| Mutation     | Remove `deps: { alwaysBundle: isRuntimePackage, onlyBundle: false }` from `defineNodeToolBuild`.                                                                                                                               |
| Verified     | read, 2026-12-21                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                         |

**Tests**

- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-08 runtime dependencies are bundled into the shared output > returns
  configs whose deps.alwaysBundle bundles bare packages and excludes builtins, paths and virtual
  ids"
- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-08 runtime dependencies are bundled into the shared output > loads a
  built entry with a runtime dependency from a shared output folder with no member node_modules
  beside it"
