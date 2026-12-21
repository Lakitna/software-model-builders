# Risks - node-tool-build (`harness/node-tool-build`)

The generic tsdown factory that bundles a Node CLI entry: one self-contained ESM config per entry,
unhashed names and a shared non-destructive output folder. A wrong value here is a built entry that
cannot be spawned or loaded.

Medium+ totals: 11 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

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
| `RISK-harness-node-tool-build-09` | high | export | tested |
| `RISK-harness-node-tool-build-10` | high | export | tested |
| `RISK-harness-node-tool-build-11` | high | export | tested |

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

### RISK-harness-node-tool-build-08 — A build config emits outside the shared output folder

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | A Node build config omits the shared output folder or the shared constant moves, so that build emits into its own `dist/` instead of the shared folder and root scripts or sibling spawns cannot find `<entry>.js`.                                                                                                                                                                                                                                                                                      |
| Impact       | 4 (Major): the command surface cannot run that CLI and a sibling spawn fails; a config fix and rebuild recover.                                                                                                                                                                                                                                                                                                                                                                                          |
| Likelihood   | 2 (Unlikely): only a new build config or an edit to the shared constant reaches it; every config passes its output folder once.                                                                                                                                                                                                                                                                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Red if       | A returned config's resolved `outDir` is not the passed `outDir`, a `tools/*` config resolves outside `<root>/tools/dist`, or `HARNESS_OUT_DIR` is not `../../harness/dist`.                                                                                                                                                                                                                                                                                                                             |
| Mutation     | Change `outDir: '../../tools/dist'` to `'../../tools/out'` in a `tools/*/tsdown.config.ts` (`tests/workspace/tool-dist.test.ts` "the shared tools/dist folder > every tool emits into tools/dist" reds), or change `HARNESS_OUT_DIR = '../../harness/dist'` to `'../../harness/out'` in `harness/node-tool-build/src/index.ts` (`node-tool-build.test.ts` "passes the shared harness/dist output folder to every config" reds, and `harness/serve/tsdown.config.ts` then writes outside `harness/dist`). |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

**Tests**

- unit — `tests/workspace/tool-dist.test.ts` — "the shared tools/dist folder > every tool emits into
  tools/dist"
- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > passes the shared
  harness/dist output folder to every config"

### RISK-harness-node-tool-build-09 — A build config cleans the shared folder

| Field        | Value                                                                                                                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                                        |
| Failure      | `defineNodeToolBuild` sets `clean: true` or a build config overrides it, so building one entry deletes every other emitted entry (or one a live process is loading) from the shared folder.                                                                                                   |
| Impact       | 4 (Major): the command surface cannot run another CLI until it is rebuilt, and a live process can lose the entry it is loading; a factory fix and rebuild recover.                                                                                                                            |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory or a build config reaches it; every config shares the folder.                                                                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                                                                                                                                                                              |
| Red if       | A returned config's `clean` is not `false`.                                                                                                                                                                                                                                                   |
| Mutation     | Change `clean: false` to `clean: true` in `defineNodeToolBuild` (`harness/node-tool-build/src/index.ts`); `tests/workspace/tool-dist.test.ts` "the shared tools/dist folder > no tool config cleans the shared folder" and `node-tool-build.test.ts` "never cleans a shared output" then red. |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                                        |

**Tests**

- unit — `tests/workspace/tool-dist.test.ts` — "the shared tools/dist folder > no tool config cleans
  the shared folder"
- unit — `harness/node-tool-build/tests/unit/node-tool-build.test.ts` —
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > never cleans a
  shared output"

### RISK-harness-node-tool-build-10 — Two configs declare the same entry key

| Field        | Value                                                                                                                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                                                                |
| Failure      | Two `tools/*/tsdown.config.ts` entry tables declare the same key, so both build into `tools/dist/<key>.js` and one overwrites the other's entry, so a script or sibling spawn runs the wrong CLI.                                                                                                                     |
| Impact       | 4 (Major): a root script or sibling spawn loads the wrong bundle; removing the duplicate entry and rebuilding recover.                                                                                                                                                                                                |
| Likelihood   | 2 (Unlikely): only a new entry in any build config can collide; the current entry names are unique.                                                                                                                                                                                                                   |
| Tier         | high                                                                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                                                                                                                                                                                                      |
| Red if       | The same entry key appears in more than one build config.                                                                                                                                                                                                                                                             |
| Mutation     | Add a duplicate entry key to one `tools/*/tsdown.config.ts` (e.g. add `gate: 'src/create-builder.ts'` to `tools/scaffold/tsdown.config.ts` while `tools/gate` declares `gate`); `tests/workspace/tool-dist.test.ts` "the shared tools/dist folder > entry names are unique across tools" then reds naming both tools. |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `tests/workspace/tool-dist.test.ts` — "the shared tools/dist folder > entry names are
  unique across tools"

### RISK-harness-node-tool-build-11 — A root script or test cites an undeclared entry

| Field        | Value                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                              |
| Failure      | A root `package.json` script or a tool test names `tools/dist/<entry>.js` for an entry no `tools/*/tsdown.config.ts` declares, so the command fails at module lookup or the test asserts a stale entry path.        |
| Impact       | 4 (Major): a root command surface or gate step fails to start; correcting the citation or declaring the entry recovers.                                                                                             |
| Likelihood   | 2 (Unlikely): only a renamed or removed entry key leaves a citation behind; every built path is named once.                                                                                                         |
| Tier         | high                                                                                                                                                                                                                |
| Requirements | `REQ-harness-node-tool-build-01`                                                                                                                                                                                    |
| Red if       | Any `tools/dist/<entry>.js` citation names an entry no build config declares, or no citation is found.                                                                                                              |
| Mutation     | Add `"missing": "node tools/dist/missing.js"` to the root `package.json` scripts; `tests/workspace/tool-dist.test.ts` "the shared tools/dist folder > root scripts and tool tests name a declared entry" then reds. |
| Verified     | read, 2026-12-21                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                              |

**Tests**

- unit — `tests/workspace/tool-dist.test.ts` — "the shared tools/dist folder > root scripts and tool
  tests name a declared entry"
