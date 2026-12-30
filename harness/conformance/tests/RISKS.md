# Risks - harness-conformance (`harness/conformance`)

The repo-wide checks of harness conventions that run against the checkout root from
`verify:workspace`: the source size budget across the four tiers, the shared build output folders
and their entry citations, the typecheck compiler pairing, the verify secret scan and the generic
tier readers the product-shape gates import.

Medium+ totals: 12 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                          | Tier   | Kind           | Status   |
| ----------------------------- | ------ | -------------- | -------- |
| `RISK-harness-conformance-01` | high   | test-integrity | tested   |
| `RISK-harness-conformance-02` | high   | test-integrity | tested   |
| `RISK-harness-conformance-03` | low    | test-integrity | low_risk |
| `RISK-harness-conformance-04` | medium | test-integrity | tested   |
| `RISK-harness-conformance-05` | high   | test-integrity | tested   |
| `RISK-harness-conformance-06` | high   | test-integrity | tested   |
| `RISK-harness-conformance-07` | medium | test-integrity | tested   |
| `RISK-harness-conformance-08` | high   | export         | tested   |
| `RISK-harness-conformance-09` | high   | export         | tested   |
| `RISK-harness-conformance-10` | high   | export         | tested   |
| `RISK-harness-conformance-11` | high   | export         | tested   |
| `RISK-harness-conformance-12` | high   | test-integrity | tested   |
| `RISK-harness-conformance-13` | high   | test-integrity | tested   |

### RISK-harness-conformance-01 — A source file over the 400-line budget ships

| Field        | Value                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                               |
| Failure      | The per-file comparison does not red a source file over 400 lines, so a file that crosses the budget passes the gate and the monolith returns one edit at a time.            |
| Impact       | 4 (Major): the size rule is the only thing keeping the editor split; a file that passes at 900 lines is not noticed until the next reader, and splitting it later is rework. |
| Likelihood   | 3 (Possible): every edit grows a file; the gate is the only thing that stops one crossing.                                                                                   |
| Tier         | high                                                                                                                                                                         |
| Requirements | `REQ-harness-conformance-01`                                                                                                                                                 |
| Red if       | A `src/**/*.ts` file is 401 lines and the suite is green.                                                                                                                    |
| Mutation     | Append 401 lines to `packages/styles/src/core/fills.ts`.                                                                                                                     |
| Verified     | read, 2026-12-01                                                                                                                                                             |
| Status       | tested                                                                                                                                                                       |

**Tests**

- unit — `harness/conformance/tests/file-size.test.ts` — "packages/styles/src/core/fills.ts is
  within the 400-line source budget"

### RISK-harness-conformance-02 — The size gate stops weighing app sources

| Field        | Value                                                                                                                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                         |
| Failure      | The size gate stops weighing app sources: the app half's filter is lost, so the combined list is still non-empty through packages and every case passes while the 400-line rule covers no app source.                                                                                  |
| Impact       | 4 (Major): the editor split's only gate silently measures the wrong half; app files can grow unchecked and the failure is invisible in the gate's output.                                                                                                                              |
| Likelihood   | 2 (Unlikely): the app half is populated today; it takes a filter or discovery edit (a `.tsx`/`src` rename) to empty it.                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                                                   |
| Requirements | `REQ-harness-conformance-01`                                                                                                                                                                                                                                                           |
| Red if       | `SOURCE_FILES` contains no `apps/` path and the suite is green.                                                                                                                                                                                                                        |
| Mutation     | Empty the app half's source list (change the filter to a suffix no app file has, e.g. `.endsWith('.tsx')`) and remove the `nonEmpty` wrapper around `APP_SOURCE_FILES`, so the emptiness reaches the `SOURCE_FILES.some(startsWith('apps/'))` assertion instead of throwing at import. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                 |

**Tests**

- unit - `harness/conformance/tests/file-size.test.ts` - "the 400-line budget covers app, package,
  harness and tool sources"

### RISK-harness-conformance-03 — A file at the stated line limit is counted one line over

| Field        | Value                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                           |
| Failure      | `lineCount()` returns `read(path).split('\n').length`, so a file with 400 content lines and a trailing newline counts as 401 and fails the 400-line budget (and a 120-line entry counts as 121); the gate's real limit is one line under the stated one. |
| Impact       | 2 (Minor): a compliant file is rejected at the boundary; deleting one line or splitting the module is an obvious workaround and no output is wrong.                                                                                                      |
| Likelihood   | 3 (Possible): the largest source file counts 392 lines by `lineCount` today, so a file reaching exactly the stated limit is a plausible growth path.                                                                                                     |
| Tier         | low                                                                                                                                                                                                                                                      |
| Requirements | `REQ-harness-conformance-01`                                                                                                                                                                                                                             |
| Red if       | A fixture with 400 content lines and a trailing newline is reported over the 400-line budget, or the entry case reports a 120-content-line `editor.ts` as 121.                                                                                           |
| Mutation     | Keep `lineCount` as `read(path).split('\n').length` while the budget is stated as 400; the off-by-one is the current shape.                                                                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                         |
| Status       | low_risk                                                                                                                                                                                                                                                 |

**Tests**

### RISK-harness-conformance-04 — The 120-line entry budget stops weighing or enforcing the shipped entries

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                |
| Failure      | `ENTRY_APPS` stops equalling the shipped builders or `ENTRY_BUDGET` stops being applied, so the 120-line `editor.ts` budget weighs no shipped entry (or an unshipped one) and an over-budget entry passes.    |
| Impact       | 3 (Moderate): the editor split's tighter budget silently covers nothing; an entry grows past 120 lines and the gate stays green until a reader notices, at which point splitting it is rework.                |
| Likelihood   | 2 (Unlikely): the entry set is derived from a manifest import and the comparison is one line; both are pinned today.                                                                                          |
| Tier         | medium                                                                                                                                                                                                        |
| Requirements | `REQ-harness-conformance-01`                                                                                                                                                                                  |
| Red if       | `ENTRY_APPS` names no shipped builder or differs from `SHIPPED_APPS`, or an `apps/<app>/src/editor.ts` over 120 lines passes the budget.                                                                      |
| Mutation     | Remove `from './editor'` from one app's `src/builder.ts` (an app stops importing its entry, drops out of `ENTRY_APPS`, and reds `toEqual(SHIPPED_APPS)`), or set `ENTRY_BUDGET` to 1 (the per-app case reds). |
| Verified     | read, 2026-12-06                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                        |

**Tests**

- unit — `harness/conformance/tests/file-size.test.ts` — "the entry budget measures every shipped
  builder, and nothing else"
- unit — `harness/conformance/tests/file-size.test.ts` — "test-pyramid/src/editor.ts is within the
  120-line entry budget"

### RISK-harness-conformance-05 — The `apps/` classifier misclassifies a workspace member

| Field        | Value                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                               |
| Failure      | `appNames()` in `harness/conformance/helpers.ts` returns a stray directory as an app, or returns a member that lost `src/` instead of naming it, so every workspace and config gate measures the wrong set or crashes with a bare `ENOENT`.                  |
| Impact       | 4 (Major): the gates that read `apps/` are the conformance tier; a wrong set is silent, so the file-size, style-menu and suite gates assert the wrong tree.                                                                                                  |
| Likelihood   | 2 (Unlikely): the classifier is small and pinned today.                                                                                                                                                                                                      |
| Tier         | high                                                                                                                                                                                                                                                         |
| Requirements | `REQ-harness-conformance-02`                                                                                                                                                                                                                                 |
| Red if       | A directory under `apps/` with no `package.json` is returned as an app, or a member with `package.json` and no `src/` is returned instead of throwing the named error.                                                                                       |
| Mutation     | Drop the `package.json` membership check from `appNames` in `harness/conformance/helpers.ts`, so every directory is an app (the stray-directory and empty-set cases red), or remove the missing-`src/` throw from `appNames` (the two lost-`src` cases red). |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                                                       |

**Tests**

- unit — `harness/conformance/tests/helpers.test.ts` — "keeps the member with package.json and src,
  and skips a stray directory"
- unit — `harness/conformance/tests/helpers.test.ts` — "names a member that has lost src instead of
  leaving it to a source walk"
- unit — `harness/conformance/tests/helpers.test.ts` — "leaves the empty-set floor to report a root
  with no app at all"
- unit — `tests/workspace/contract/apps.test.ts` — "names a member that has lost src instead of
  leaving it to a reader"

### RISK-harness-conformance-06 — `nonEmpty` lets a gate pass with zero cases

| Field        | Value                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                         |
| Failure      | `nonEmpty` returns its input unchanged instead of throwing on an empty collection (or throws without naming the collection), so a gate built with `it.each(nonEmpty(...))` registers zero cases and passes vacuously, or the failure names no subject. |
| Impact       | 4 (Major): a whole workspace gate silently measures nothing; the emptiness that should red the gate is invisible, and the gap is only found by reading the spec.                                                                                       |
| Likelihood   | 2 (Unlikely): the helper is three lines and pinned on both paths today.                                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                   |
| Requirements | `REQ-harness-conformance-02`                                                                                                                                                                                                                           |
| Red if       | `nonEmpty` returns `[]` for an empty input instead of throwing, drops or reorders a non-empty input, or throws without naming the collection it was given.                                                                                             |
| Mutation     | Return `items` unchanged without the emptiness check (the throws case reds), throw a message that omits the collection name (the throws case reds at the regex), or reorder/trim the items (the order case reds).                                      |
| Verified     | read, 2026-12-06                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                 |

**Tests**

- unit — `harness/conformance/tests/helpers.test.ts` — "returns the items unchanged, in order"
- unit — `harness/conformance/tests/helpers.test.ts` — "throws an error naming the collection it was
  given"

### RISK-harness-conformance-07 — The tier discovers fewer harness members than the committed list

| Field        | Value                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                             |
| Failure      | The tier's harness classifier discovers fewer harness members than the committed list, so the matching `it.each` loop covers fewer members than its tier and their tsconfig contract and source-size budget go unenforced. |
| Impact       | 3 (Moderate): harness members outside the discovered set escape the shared-preset contract and the 400-line budget; recovery is a classifier fix and a re-run.                                                             |
| Likelihood   | 2 (Unlikely): a deleted `harness/<name>/package.json` or a filter edit across the small helper silently shrinks the set.                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                     |
| Requirements | `REQ-harness-conformance-02`                                                                                                                                                                                               |
| Red if       | The harness member list holds fewer members than the committed list (a member is dropped), so the harness tsconfig contract and size walk skip it.                                                                         |
| Mutation     | Filter `board` out of `harnessNames()` in `harness/conformance/helpers.ts`; the harness list case and `harness tsconfigs > finds every harness member: RISK-78` red.                                                       |
| Verified     | read, 2026-12-30                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                     |

**Tests**

- unit — `harness/conformance/tests/helpers.test.ts` — "the harness-name helper reads the harness
  tier > lists every harness member from the harness/ tree"
- unit — `tests/workspace/contract/app-tsconfig.test.ts` — "harness tsconfigs > finds every harness
  member: RISK-78"

### RISK-harness-conformance-08 — A build config emits outside the shared output folder

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | A Node build config omits the shared output folder or the shared constant moves, so that build emits into its own `dist/` instead of the shared folder and root scripts or sibling spawns cannot find `<entry>.js`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Impact       | 4 (Major): the command surface cannot run that CLI and a sibling spawn fails; a config fix and rebuild recover.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): only a new build config or an edit to the shared constant reaches it; every config passes its output folder once.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-harness-conformance-03`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Red if       | A returned config's resolved `outDir` is not the passed `outDir`, a harness CLI config resolves outside `<root>/harness/dist`, a product tool config resolves outside `<root>/tools/dist`, or `HARNESS_OUT_DIR` is not `../../harness/dist`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Mutation     | Change `outDir: '../../tools/dist'` to `'out'` in a `tools/<tool>/tsdown.config.ts` (`harness/conformance/tests/tool-dist.test.ts` "the product tools build tier > every product tool config emits into tools/dist" reds), or change `HARNESS_OUT_DIR = '../../harness/dist'` to `'../../harness/out'` in `harness/node-tool-build/src/index.ts` (`node-tool-build.test.ts` "passes the shared harness/dist output folder to every config" reds, and `harness/serve/tsdown.config.ts` then writes outside `harness/dist`; the harness tool-dist folder case also reds). Or replace `options.outDir ?? 'dist'` with `'dist'` at `harness/node-tool-build/src/index.ts:74` (the two `config.outDir` cases in `node-tool-build.test.ts` red). |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

**Tests**

- unit - `harness/conformance/tests/tool-dist.test.ts` - "the product tools build tier > every
  product tool config emits into tools/dist"
- unit - `harness/conformance/tests/tool-dist.test.ts` - "the shared harness/dist folder > every
  harness CLI config emits into harness/dist"
- unit - `harness/node-tool-build/tests/unit/node-tool-build.test.ts` -
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > passes the shared
  harness/dist output folder to every config"

### RISK-harness-conformance-09 — A build config cleans the shared folder

| Field        | Value                                                                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                                                   |
| Failure      | `defineNodeToolBuild` sets `clean: true` or a build config overrides it, so building one entry deletes every other emitted entry (or one a live process is loading) from the shared folder.                                                                                                              |
| Impact       | 4 (Major): the command surface cannot run another CLI until it is rebuilt, and a live process can lose the entry it is loading; a factory fix and rebuild recover.                                                                                                                                       |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory or a build config reaches it; every config shares the folder.                                                                                                                                                                                     |
| Tier         | high                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-harness-conformance-03`                                                                                                                                                                                                                                                                             |
| Red if       | A returned config's `clean` is not `false`.                                                                                                                                                                                                                                                              |
| Mutation     | Change `clean: false` to `clean: true` in `defineNodeToolBuild` (`harness/node-tool-build/src/index.ts`); `harness/conformance/tests/tool-dist.test.ts` "the product tools build tier > no product tool config cleans its output" and `node-tool-build.test.ts` "never cleans a shared output" then red. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                   |

**Tests**

- unit - `harness/conformance/tests/tool-dist.test.ts` - "the product tools build tier > no product
  tool config cleans its output"
- unit - `harness/conformance/tests/tool-dist.test.ts` - "the shared harness/dist folder > no
  harness config cleans the shared folder"
- unit - `harness/node-tool-build/tests/unit/node-tool-build.test.ts` -
  "RISK-harness-node-tool-build-01 a tool build emits stable Node ESM bundles > never cleans a
  shared output"

### RISK-harness-conformance-10 — Two configs declare the same entry key

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Failure      | Two `tsdown.config.ts` entry tables in one shared output folder declare the same key, so both build into `<folder>/<key>.js` and one overwrites the other's entry, so a script or sibling spawn runs the wrong CLI.                                                                                                                                                                                                             |
| Impact       | 4 (Major): a root script or sibling spawn loads the wrong bundle; removing the duplicate entry and rebuilding recover.                                                                                                                                                                                                                                                                                                          |
| Likelihood   | 2 (Unlikely): only a new entry in any build config can collide; the current entry names are unique.                                                                                                                                                                                                                                                                                                                             |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Requirements | `REQ-harness-conformance-03`                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | The same entry key appears in more than one build config in the same shared output folder.                                                                                                                                                                                                                                                                                                                                      |
| Mutation     | Add a duplicate entry key to one config in either shared folder (e.g. add `cli: 'src/serve.ts'` to `harness/gate/tsdown.config.ts` beside `harness/board`'s `cli`, or add `'audit-css': 'src/verify-baseline-drift.ts'` to `tools/baseline-drift/tsdown.config.ts` beside `tools/css-audit`'s `audit-css`); the matching tier's uniqueness case in `harness/conformance/tests/tool-dist.test.ts` then reds naming both members. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                          |

**Tests**

- unit - `harness/conformance/tests/tool-dist.test.ts` - "the product tools build tier > entry names
  are unique across product tool configs"
- unit - `harness/conformance/tests/tool-dist.test.ts` - "the shared harness/dist folder > entry
  names are unique across harness CLI members"

### RISK-harness-conformance-11 — A root script or test cites an undeclared entry

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Failure      | A root `package.json` script or a member test names a `harness/dist/<entry>.js` or `tools/dist/<entry>.js` path for an entry no config declares, so the command fails at module lookup or the test asserts a stale entry path.                                                                                                                                                                                                                                                                                         |
| Impact       | 4 (Major): a root command surface or gate step fails to start; correcting the citation or declaring the entry recovers.                                                                                                                                                                                                                                                                                                                                                                                                |
| Likelihood   | 2 (Unlikely): only a renamed or removed entry key leaves a citation behind; every built path is named once.                                                                                                                                                                                                                                                                                                                                                                                                            |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Requirements | `REQ-harness-conformance-03`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Red if       | Any `harness/dist/<entry>.js` or `tools/dist/<entry>.js` citation names an entry no build config declares, or no citation is found.                                                                                                                                                                                                                                                                                                                                                                                    |
| Mutation     | Add `"missing": "node harness/dist/missing.js && node tools/dist/missing.js"` to the root `package.json` scripts; both tier citation cases (`root scripts and harness tests name a declared harness entry`, `root scripts and tool tests name a declared tool entry`) in `harness/conformance/tests/tool-dist.test.ts` then red. Or remove every `harness/dist/<entry>.js` / `tools/dist/<entry>.js` citation from the root scripts and harness/tool tests (the `citations.length` floor in both citation cases reds). |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit - `harness/conformance/tests/tool-dist.test.ts` - "the product tools build tier > root
  scripts and tool tests name a declared tool entry"
- unit - `harness/conformance/tests/tool-dist.test.ts` - "the shared harness/dist folder > root
  scripts and harness tests name a declared harness entry"

### RISK-harness-conformance-12 — A typecheck script or the compiler pin drifts off tsrs

| Field        | Value                                                                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                                                 |
| Failure      | A typecheck script or the scaffold template invokes `tsc` again, or the installed `typescript` version stops matching the `typescriptVersion` the installed `tsrs` reports, so the gate typechecks with an unpaired compiler while the suite stays green.                      |
| Impact       | 4 (Major): the workspace typechecks on the wrong compiler with no gate signal; the divergence surfaces later as unexplained diagnostics or a missed type error.                                                                                                                |
| Likelihood   | 2 (Unlikely): every manifest and the template pin one script; a catalog bump of one compiler pin without the other is the reachable path.                                                                                                                                      |
| Tier         | high                                                                                                                                                                                                                                                                           |
| Requirements | `REQ-harness-conformance-04`                                                                                                                                                                                                                                                   |
| Red if       | Any typecheck script or the scaffold template invokes `tsc` or fails to invoke `tsrs`, or the installed `typescript` version differs from `tsrs.typescriptVersion`.                                                                                                            |
| Mutation     | Change `typecheck:src` in `apps/test-pyramid/package.json` (or `template-builder/package.json.tmpl`) back to `tsc --noEmit` and the script case reds; change `tsrs.typescriptVersion` in `node_modules/tsrs/package.json` to another version and the version-parity case reds. |
| Verified     | read, 2026-12-22                                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                                         |

**Tests**

- unit - `harness/conformance/tests/typecheck-cli.test.ts` - "every typecheck script and the
  scaffold template invokes tsrs and never tsc"
- unit - `harness/conformance/tests/typecheck-cli.test.ts` - "the installed typescript version
  matches the typescriptVersion reported by tsrs"

### RISK-harness-conformance-13 — The verify gate loses its secret scan

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | The verify gate loses its secret scan: the `verify:secrets` task or root script disappears, `.secretlintrc.json` no longer names the recommended preset, or the installed CLI stops flagging a secret-shaped fixture, so a committed secret passes the gate while the suite stays green.                                                                                                                                                                                                                                                                  |
| Impact       | 4 (Major): a credential lands in the repository with no gate signal; it is noticed only after a leak, and rotating the secret and rewriting history is the recovery.                                                                                                                                                                                                                                                                                                                                                                                      |
| Likelihood   | 2 (Unlikely): every piece of the wiring is pinned in one spec and is a literal today; the reachable path is a cleanup that drops the task or a rule-config edit.                                                                                                                                                                                                                                                                                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Requirements | `REQ-harness-conformance-05`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Red if       | The `verify:secrets` task or root script is absent, `.secretlintrc.json` drops the preset, or the installed `secretlint` CLI exits 0 on the secret fixture or non-zero on the clean file.                                                                                                                                                                                                                                                                                                                                                                 |
| Mutation     | Remove the `{ name: 'verify:secrets', command: 'pnpm verify:secrets' }` task from `harness/gate/src/verify.ts` (the wiring case reds), remove the root `verify:secrets` script from `package.json`, or drop the preset from `.secretlintrc.json` (the secret fixture exits 0 and the effectiveness case reds). Or add a rule to `.secretlintrc.json` that flags the clean fixture (`hello world`), so the clean-file assertion in `the installed secretlint CLI rejects a secret fixture and passes a clean file` reds at `expect(clean.status).toBe(0)`. |
| Verified     | read, 2026-12-29                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Tests**

- unit - `harness/conformance/tests/secret-scan.test.ts` - "root script, verify plan and secretlint
  config wire the secret scan"
- unit - `harness/conformance/tests/secret-scan.test.ts` - "the installed secretlint CLI rejects a
  secret fixture and passes a clean file"
