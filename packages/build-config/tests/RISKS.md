# Risks — build-config (`build-config`)

The tsdown factory that produces each app's shipped page: the bundle, the shared-then-app stylesheet
order, the generated shell and the copy/minify hook. A wrong value here is a page a user opens.

Medium+ totals: 26 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 1 untestable.

| Risk                   | Tier   | Kind           | Status     |
| ---------------------- | ------ | -------------- | ---------- |
| `RISK-pkg-buildcfg-01` | medium | render         | tested     |
| `RISK-pkg-buildcfg-02` | high   | export         | tested     |
| `RISK-pkg-buildcfg-03` | medium | export         | tested     |
| `RISK-pkg-buildcfg-04` | medium | test-integrity | tested     |
| `RISK-pkg-buildcfg-05` | high   | export         | tested     |
| `RISK-pkg-buildcfg-06` | medium | render         | tested     |
| `RISK-pkg-buildcfg-07` | medium | test-integrity | untestable |
| `RISK-pkg-buildcfg-08` | high   | export         | tested     |
| `RISK-pkg-buildcfg-09` | high   | export         | tested     |
| `RISK-pkg-buildcfg-10` | high   | export         | tested     |
| `RISK-pkg-buildcfg-11` | medium | render         | tested     |
| `RISK-pkg-buildcfg-12` | high   | export         | tested     |
| `RISK-pkg-buildcfg-13` | medium | export         | tested     |
| `RISK-pkg-buildcfg-14` | high   | export         | tested     |
| `RISK-pkg-buildcfg-15` | high   | export         | tested     |
| `RISK-pkg-buildcfg-16` | medium | export         | tested     |
| `RISK-pkg-buildcfg-17` | medium | export         | tested     |
| `RISK-pkg-buildcfg-18` | high   | export         | tested     |
| `RISK-pkg-buildcfg-19` | high   | export         | tested     |
| `RISK-pkg-buildcfg-20` | high   | export         | tested     |
| `RISK-pkg-buildcfg-21` | high   | export         | tested     |
| `RISK-pkg-buildcfg-22` | high   | export         | tested     |
| `RISK-pkg-buildcfg-23` | high   | export         | tested     |
| `RISK-pkg-buildcfg-24` | high   | export         | tested     |
| `RISK-pkg-buildcfg-25` | high   | export         | tested     |
| `RISK-pkg-buildcfg-26` | high   | export         | tested     |
| `RISK-pkg-buildcfg-27` | high   | export         | tested     |

### RISK-pkg-buildcfg-01 — The shared chrome sheet loads after the app sheet

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                    |
| Failure      | `joinSheets` puts the app's stylesheet before the shared tokens/chrome, so a shared rule of equal specificity overrides the app's own decision and the page paints differently from the app's stylesheet. |
| Impact       | 3 (Moderate): a visible layout or palette regression in one app; restoring the order recovers.                                                                                                            |
| Likelihood   | 2 (Unlikely): only an edit to the join reaches it.                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-buildcfg-02`                                                                                                                                                                                     |
| Red if       | A join of `['tokens', 'chrome']` with `app` does not put both shared sheets before `app`.                                                                                                                 |
| Mutation     | In `joinSheets`, return `[appStyles, ...shared].join('\n')`.                                                                                                                                              |
| Verified     | read, 2026-12-09                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                    |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-01 the
  shared chrome sheet loads first > joins the shared sheets ahead of the app sheet"

### RISK-pkg-buildcfg-02 — An unfilled shell token ships an empty title or canvas

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                          |
| Failure      | `renderShell` leaves a `{{TOKEN}}` unreplaced, so the generated page ships with a literal placeholder or an empty title/canvas id instead of failing the build. |
| Impact       | 4 (Major): the page's title, canvas or toolbar is missing and the app may not boot; a rebuild with the token is needed.                                         |
| Likelihood   | 2 (Unlikely): a typo in `values` or the template; the types catch the common case.                                                                              |
| Tier         | high                                                                                                                                                            |
| Requirements | `REQ-pkg-buildcfg-03`                                                                                                                                           |
| Red if       | Rendering a template with an unknown `{{NOPE}}` resolves and contains the placeholder.                                                                          |
| Mutation     | Delete the unreplaced-token check in `renderShell`.                                                                                                             |
| Verified     | read, 2026-12-09                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-02 /
  RISK-pkg-buildcfg-03 the shell is generated, not copied > refuses to render a template whose token
  has no value"

### RISK-pkg-buildcfg-03 — A `$&` in a shell value becomes a replacement pattern

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                         |
| Failure      | `renderShell` uses the string form of `String.replaceAll`, so `$&`, `$1` or `$'` in a title or label is expanded as a replacement pattern instead of being inserted literally. |
| Impact       | 3 (Moderate): the page title or a visible label is corrupted; a fresh build with the literal text recovers.                                                                    |
| Likelihood   | 2 (Unlikely): needs a `$` sequence in an app's own words.                                                                                                                      |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-pkg-buildcfg-03`                                                                                                                                                          |
| Red if       | A title of `Cost $& <b>` does not appear literally in the rendered shell.                                                                                                      |
| Mutation     | Replace the function replacement with `rendered.replaceAll('{{TITLE}}', value)`.                                                                                               |
| Verified     | read, 2026-12-09                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-02 /
  RISK-pkg-buildcfg-03 the shell is generated, not copied > inserts values literally, so markup and
  `$&` stay text"

### RISK-pkg-buildcfg-04 — `dev` drifts from `build`, so watch hides a type error

| Field        | Value                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                         |
| Failure      | An app's `dev` script is not `build` plus ` -w`, so a watch session skips a typecheck or build step the one-shot build runs and hides an error the build would reject. |
| Impact       | 3 (Moderate): a developer works against a bundle the real build refuses; the error surfaces only at the next full build or gate.                                       |
| Likelihood   | 3 (Possible): the two scripts drifted twice before the parity test existed.                                                                                            |
| Tier         | medium                                                                                                                                                                 |
| Requirements | `REQ-pkg-buildcfg-07`                                                                                                                                                  |
| Red if       | Any app's or the scaffold template's `dev` is not exactly its `build` plus ` -w`.                                                                                      |
| Mutation     | Remove the trailing ` -w` from one app's `dev` script.                                                                                                                 |
| Verified     | read, 2026-12-09                                                                                                                                                       |
| Status       | tested                                                                                                                                                                 |

**Tests**

- unit — `packages/build-config/tests/unit/script-parity.test.ts` — "RISK-pkg-buildcfg-04 dev is
  build, still watching > every app and the scaffold template runs dev as build plus the watch flag"

### RISK-pkg-buildcfg-05 — An export option renders without its dialog wiring

| Field        | Value                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                   |
| Failure      | `renderExportOptions` drops the `data-export-option` attribute (or its id/checked default), so the dialog cannot read the checkbox and unchecking "Include title" leaves the title in the exported file. |
| Impact       | 4 (Major): the downloaded file contains text the user explicitly removed and notices on inspection; a fresh export is needed.                                                                            |
| Likelihood   | 2 (Unlikely): a refactor of the shared option markup; the app's export specs drive the rendered control.                                                                                                 |
| Tier         | high                                                                                                                                                                                                     |
| Requirements | `REQ-pkg-buildcfg-03`, `REQ-06`                                                                                                                                                                          |
| Red if       | A rendered export option has no `data-export-option`, and unchecking it does not change the produced file.                                                                                               |
| Mutation     | Remove `data-export-option="${option.id}"` from the `<input>` in `renderExportOptions`.                                                                                                                  |
| Verified     | read, 2026-12-07                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "RISK-app-pyr-16 export title and description
  options > the SVG dialog drops the title or descriptor and shrinks the sheet"

### RISK-pkg-buildcfg-06 — The copied page keeps its optional closing tags

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                               |
| Failure      | `minifyStaticAssets` weakens or drops `removeOptionalTags`, so `dist/<app>/index.html` keeps its `</body>`/`</html>` and every page ships larger.    |
| Impact       | 3 (Moderate): every shipped page is larger and slower to fetch and parse, so a core page-load flow is slowed; a rebuild with the option restores it. |
| Likelihood   | 2 (Unlikely): only an edit to the hook or the minifier options reaches it.                                                                           |
| Tier         | medium                                                                                                                                               |
| Requirements | `REQ-pkg-buildcfg-04`                                                                                                                                |
| Red if       | A copied page carries `</body>` or `</html>`.                                                                                                        |
| Mutation     | Remove `removeOptionalTags: true` from the HTML minifier options (`packages/build-config/src/tsdown.ts:200`); `verifyMinifiedAssets()` then reds.    |
| Verified     | probe (node tmp/probe-buildcfg/tools/dist/verify-build.js, red), 2026-12-11                                                                          |
| Status       | tested                                                                                                                                               |

**Tests**

- gate — `pnpm verify:dist` — "a copied page with optional closing tags (`</body>` or `</html>`)"

### RISK-pkg-buildcfg-07 — A shared-sheet or template edit is invisible to `tsdown -w`

| Field        | Value                                                                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                           |
| Failure      | A developer edits the shared chrome sheet or the shell template while `tsdown -w` runs and the served page keeps the old styles or markup, because watch copies `src/` only; the developer sees an unchanged page and hunts a "CSS bug". |
| Impact       | 3 (Moderate): the watch loop serves stale styles or markup, so the edit-debug flow is slowed and misleads until a restart; the build output itself is not wrong.                                                                         |
| Likelihood   | 3 (Possible): editing the shared sheet or shell template during a watch session is an ordinary path.                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                                   |
| Requirements | `REQ-pkg-buildcfg-05`                                                                                                                                                                                                                    |
| Red if       | A shared-sheet or shell-template edit is reflected in a `tsdown -w` session without a restart.                                                                                                                                           |
| Mutation     | Edit `packages/styles/src/chrome.css` or the shell template while `tsdown -w` runs, instead of restarting it.                                                                                                                            |
| Verified     | read, 2026-12-03                                                                                                                                                                                                                         |
| Status       | untestable                                                                                                                                                                                                                               |
| Untestable   | `tsdown -w` copies `src/` only: a change to the shared chrome sheet or the shell template needs a restart (2026-12-03).                                                                                                                  |

**Tests**

### RISK-pkg-buildcfg-08 — The web bundle ships as a non-ESM format

| Field        | Value                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                      |
| Failure      | The web build emits CommonJS under `dist/web`, so the page loads a bundle the browser cannot execute as a module and the app does not boot. |
| Impact       | 4 (Major): the page does not boot from the emitted bundle; a rebuild with the ES format recovers.                                           |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; all three apps share it.                                                 |
| Tier         | high                                                                                                                                        |
| Requirements | `REQ-pkg-buildcfg-01`                                                                                                                       |
| Red if       | `defineWebBuild()` returns a `format` other than `esm`.                                                                                     |
| Mutation     | Change `format: 'esm'` to `'cjs'` in `defineWebBuild`.                                                                                      |
| Verified     | read, 2026-12-11                                                                                                                            |
| Status       | tested                                                                                                                                      |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-08 one web
  bundle per app > bundles src/index.ts into dist/web/<outName>.js as a minified browser ESM"

### RISK-pkg-buildcfg-09 — `createShellOptions` derives a wrong bundle name

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                          |
| Failure      | `createShellOptions` stops deriving `BUNDLE` from `outName`, so the generated shell references a bundle name that was never emitted and the page's script 404s. |
| Impact       | 4 (Major): the page does not boot until the app or the helper is fixed; a rebuild recovers.                                                                     |
| Likelihood   | 2 (Unlikely): only an edit to `createShellOptions` reaches it; every app calls it once.                                                                         |
| Tier         | high                                                                                                                                                            |
| Requirements | `REQ-pkg-buildcfg-06`                                                                                                                                           |
| Red if       | `createShellOptions({ outName: 'model-a', … })` yields a `BUNDLE` other than `model-a.js`.                                                                      |
| Mutation     | Change `` BUNDLE: `${input.outName}.js` `` to `` BUNDLE: `${input.outName}.mjs` `` in `createShellOptions`.                                                     |
| Verified     | read, 2026-12-11                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-09 shell
  options are built, not typed > derives BUNDLE from outName and defaults to the shared template"

### RISK-pkg-buildcfg-10 — A tool build ships the wrong module format

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                             |
| Failure      | `defineNodeToolBuild` emits CommonJS, so the built `.js` entry under a `"type": "module"` tool cannot run and every tool script's bootstrap fails. |
| Impact       | 4 (Major): the root command surface cannot run the tool; a factory fix and rebuild recover.                                                        |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every tool shares it.                                                           |
| Tier         | high                                                                                                                                               |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                              |
| Red if       | `defineNodeToolBuild({ entries: … })` returns a config whose `format` is not `esm`.                                                                |
| Mutation     | Change `format: 'esm'` to `'cjs'` in `defineNodeToolBuild`.                                                                                        |
| Verified     | read, 2026-12-11                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > returns one self-contained ESM node22 config in the array
  with no minify, dts or content hash"

### RISK-pkg-buildcfg-11 — The copied stylesheet keeps its comments and line breaks

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                  |
| Failure      | `minifyStaticAssets` writes the app sheet without CleanCSS, so `dist/<app>/styles.css` keeps its `/* comments` and line breaks and ships larger.                        |
| Impact       | 3 (Moderate): every shipped page carries a larger stylesheet, so a core page-load flow is slowed; a rebuild with the minifier restores it.                              |
| Likelihood   | 2 (Unlikely): only an edit to the hook or the CleanCSS call reaches it.                                                                                                 |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-pkg-buildcfg-04`                                                                                                                                                   |
| Red if       | A copied stylesheet carries a `/*` comment or a line break.                                                                                                             |
| Mutation     | Write the raw CSS instead of the minified result in `minifyStaticAssets` (`new CleanCSS({ level: 1 }).minify(css).styles` → `css`); `verifyMinifiedAssets()` then reds. |
| Verified     | probe (node tmp/probe-buildcfg/tools/dist/verify-build.js, red), 2026-12-11                                                                                             |
| Status       | tested                                                                                                                                                                  |

**Tests**

- gate — `pnpm verify:dist` — "copied CSS with comments or line breaks"

### RISK-pkg-buildcfg-12 — The web bundle targets Node instead of the browser

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                         |
| Failure      | `defineWebBuild` builds the bundle for Node, so the page loads a bundle whose environment cannot run in the browser and the app does not boot. |
| Impact       | 4 (Major): the page does not boot from the emitted bundle; a rebuild with the browser platform recovers.                                       |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; all three apps share it.                                                    |
| Tier         | high                                                                                                                                           |
| Requirements | `REQ-pkg-buildcfg-01`                                                                                                                          |
| Red if       | `defineWebBuild()` returns a `platform` other than `browser`.                                                                                  |
| Mutation     | Change `platform: 'browser'` to `'node'` in `defineWebBuild`.                                                                                  |
| Verified     | read, 2026-12-11                                                                                                                               |
| Status       | tested                                                                                                                                         |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-08 one web
  bundle per app > bundles src/index.ts into dist/web/<outName>.js as a minified browser ESM"

### RISK-pkg-buildcfg-13 — The web bundle ships unminified

| Field        | Value                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                       |
| Failure      | `defineWebBuild` disables minification, so every load carries a bundle the build was supposed to shrink.                     |
| Impact       | 3 (Moderate): every shipped page fetches and parses a larger bundle, so a core page-load flow is slowed; a rebuild recovers. |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; all three apps share it.                                  |
| Tier         | medium                                                                                                                       |
| Requirements | `REQ-pkg-buildcfg-01`                                                                                                        |
| Red if       | `defineWebBuild()` returns `minify` false.                                                                                   |
| Mutation     | Change `minify: true` to `minify: false` in `defineWebBuild`.                                                                |
| Verified     | read, 2026-12-11                                                                                                             |
| Status       | tested                                                                                                                       |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-08 one web
  bundle per app > bundles src/index.ts into dist/web/<outName>.js as a minified browser ESM"

### RISK-pkg-buildcfg-14 — `createShellOptions` stops defaulting the shared template

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                               |
| Failure      | The shell options stop defaulting `template` to the shared shell, so every app build either fails on a missing template or renders the wrong markup. |
| Impact       | 4 (Major): every build is blocked (or ships the wrong shell); fixing the default and rebuilding recover.                                             |
| Likelihood   | 2 (Unlikely): only an edit to `createShellOptions` reaches it; every app calls it once.                                                              |
| Tier         | high                                                                                                                                                 |
| Requirements | `REQ-pkg-buildcfg-06`                                                                                                                                |
| Red if       | `createShellOptions({ outName: 'model-a', … })` with no `template` yields anything other than the shared default.                                    |
| Mutation     | Change the `?? DEFAULT_SHELL_TEMPLATE` fallback in `createShellOptions` to a literal path (`'missing.html'`).                                        |
| Verified     | read, 2026-12-11                                                                                                                                     |
| Status       | tested                                                                                                                                               |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-09 shell
  options are built, not typed > derives BUNDLE from outName and defaults to the shared template"

### RISK-pkg-buildcfg-15 — A camelCase word lands on the wrong shell token

| Field        | Value                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                      |
| Failure      | `createShellOptions` maps one camelCase word onto another token (e.g. `CANVAS_ID` reads `canvasLabel`), so the generated page carries an id or caption the app never wrote. |
| Impact       | 4 (Major): the page's script cannot find its canvas or reads the wrong caption, so the app does not boot; fixing the mapping and rebuilding recover.                        |
| Likelihood   | 2 (Unlikely): only an edit to `createShellOptions` reaches it; every app calls it once.                                                                                     |
| Tier         | high                                                                                                                                                                        |
| Requirements | `REQ-pkg-buildcfg-06`                                                                                                                                                       |
| Red if       | `createShellOptions` assigns a camelCase value to a shell token other than its own.                                                                                         |
| Mutation     | Map one key to the wrong input word in `createShellOptions`, e.g. `CANVAS_ID: input.canvasLabel` instead of `input.canvasId`.                                               |
| Verified     | read, 2026-12-11                                                                                                                                                            |
| Status       | tested                                                                                                                                                                      |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-09 shell
  options are built, not typed > maps every camelCase word onto its shell token"

### RISK-pkg-buildcfg-16 — An app's declared export options never reach the dialog

| Field        | Value                                                                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                             |
| Failure      | `createShellOptions` drops the app's `exportOptions`, so the generated dialogs render no option checkboxes and the downloaded file cannot honour the app's option.                                                                                                                 |
| Impact       | 3 (Moderate): a documented control is missing and the exported file is wrong where the app's default differs from the user's choice; a rebuild recovers.                                                                                                                           |
| Likelihood   | 2 (Unlikely): only an edit to `createShellOptions` reaches it; every app passes its options once.                                                                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-buildcfg-06`                                                                                                                                                                                                                                                              |
| Red if       | `createShellOptions` given `exportOptions: [{ id: 'legend', label: 'Include legend' }]` yields a `shell.exportOptions` other than that list.                                                                                                                                       |
| Mutation     | Return the base `shell` unconditionally in `createShellOptions`, dropping the `Object.assign(shell, { exportOptions: input.exportOptions })` attachment; the carry-export-options case reds at `expect(shell.exportOptions).toEqual([{ id: 'legend', label: 'Include legend' }])`. |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-09 shell
  options are built, not typed > carries export options through, and honours a template override"

### RISK-pkg-buildcfg-17 — A passed template override is ignored

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                             |
| Failure      | `createShellOptions` ignores a passed `template`, so an app that needs its own shell gets the shared one anyway and its custom markup never ships. |
| Impact       | 4 (Major): the custom shell is silently replaced, so the app does not boot or paints the shared chrome; fixing the factory and rebuilding recover. |
| Likelihood   | 1 (Remote): no shipped app passes `template` today; only a new builder author using the documented override reaches it.                            |
| Tier         | medium                                                                                                                                             |
| Requirements | `REQ-pkg-buildcfg-06`                                                                                                                              |
| Red if       | `createShellOptions` with `template: 'custom.html'` yields a shell whose `template` is not `custom.html`.                                          |
| Mutation     | Replace `template: input.template ?? DEFAULT_SHELL_TEMPLATE` with `template: DEFAULT_SHELL_TEMPLATE` in `createShellOptions`.                      |
| Verified     | read, 2026-12-11                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-09 shell
  options are built, not typed > carries export options through, and honours a template override"

### RISK-pkg-buildcfg-18 — A tool build targets the browser

| Field        | Value                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                        |
| Failure      | `defineNodeToolBuild` emits browser-built configs, so the built `.js` entry cannot run under Node 22 and every tool script's bootstrap fails. |
| Impact       | 4 (Major): the root command surface cannot run the tool; a factory fix and rebuild recover.                                                   |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every tool shares it.                                                      |
| Tier         | high                                                                                                                                          |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                         |
| Red if       | `defineNodeToolBuild({ entries: … })` returns a config whose `platform` is not `node`.                                                        |
| Mutation     | Change `platform: 'node'` to `'browser'` in `defineNodeToolBuild`.                                                                            |
| Verified     | read, 2026-12-11                                                                                                                              |
| Status       | tested                                                                                                                                        |

**Tests**

- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > returns one self-contained ESM node22 config in the array
  with no minify, dts or content hash"

### RISK-pkg-buildcfg-19 — A tool build targets the wrong Node version

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                         |
| Failure      | `defineNodeToolBuild` emits for a newer target than Node 22, so the built entry uses syntax the spawning Node cannot parse and the tool fails. |
| Impact       | 4 (Major): the root command surface cannot run the tool; a factory fix and rebuild recover.                                                    |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every tool shares it.                                                       |
| Tier         | high                                                                                                                                           |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                          |
| Red if       | `defineNodeToolBuild({ entries: … })` returns a config whose `target` is not `node22`.                                                         |
| Mutation     | Change `target: 'node22'` to `'esnext'` in `defineNodeToolBuild`.                                                                              |
| Verified     | read, 2026-12-11                                                                                                                               |
| Status       | tested                                                                                                                                         |

**Tests**

- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > returns one self-contained ESM node22 config in the array
  with no minify, dts or content hash"

### RISK-pkg-buildcfg-20 — A shared tool module becomes a hashed chunk

| Field        | Value                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                       |
| Failure      | `defineNodeToolBuild` re-enables code splitting, so a module shared by two entries becomes a hashed chunk outside the entry file and a sibling spawn or the entry's `main()` guard misfires. |
| Impact       | 4 (Major): the tool bootstrap or its entry guard fails; a factory fix and rebuild recover.                                                                                                   |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every tool shares it.                                                                                                     |
| Tier         | high                                                                                                                                                                                         |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                                                                        |
| Red if       | A returned config's `outputOptions.codeSplitting` is not `false`.                                                                                                                            |
| Mutation     | Change `outputOptions: { codeSplitting: false }` to `{ codeSplitting: true }` in `defineNodeToolBuild`.                                                                                      |
| Verified     | read, 2026-12-11                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                       |

**Tests**

- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > returns one self-contained ESM node22 config in the array
  with no minify, dts or content hash"

### RISK-pkg-buildcfg-21 — A tool entry name loses its fixed `.js` extension

| Field        | Value                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                            |
| Failure      | `outExtensions` stops returning `{ js: '.js' }`, so a built tool cannot spawn its sibling `dist/<entry>.js` by name and the tool bootstrap fails. |
| Impact       | 4 (Major): the root command surface cannot run a tool that spawns another; a factory fix and rebuild recover.                                     |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every tool shares it.                                                          |
| Tier         | high                                                                                                                                              |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                             |
| Red if       | `outExtensions()` does not return `{ js: '.js' }`.                                                                                                |
| Mutation     | Change `outExtensions: () => ({ js: '.js' })` to `({ js: '.mjs' })` in `defineNodeToolBuild`.                                                     |
| Verified     | read, 2026-12-11                                                                                                                                  |
| Status       | tested                                                                                                                                            |

**Tests**

- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > returns one self-contained ESM node22 config in the array
  with no minify, dts or content hash"

### RISK-pkg-buildcfg-22 — A tool build drops an entry

| Field        | Value                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                     |
| Failure      | `defineNodeToolBuild` returns fewer configs than entries, so a built tool's sibling bundle is never emitted and spawning it by name fails. |
| Impact       | 4 (Major): the root command surface cannot run a tool that spawns another; a factory fix and rebuild recover.                              |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every tool shares it.                                                   |
| Tier         | high                                                                                                                                       |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                      |
| Red if       | For two entries the returned array has fewer than one config per entry.                                                                    |
| Mutation     | Return only the first config in `defineNodeToolBuild` (`Object.entries(…).map(…)` → `Object.entries(…).slice(0, 1).map(…)`).               |
| Verified     | read, 2026-12-11                                                                                                                           |
| Status       | tested                                                                                                                                     |

**Tests**

- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > never cleans a shared output"

### RISK-pkg-buildcfg-23 — A tool entry config points at the wrong source

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                         |
| Failure      | An entry config points at another entry's source, so the built tool runs the wrong `main()` or fails to spawn the sibling it needs.                            |
| Impact       | 4 (Major): the root command surface runs the wrong tool code; a factory fix and rebuild recover.                                                               |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every tool shares it.                                                                       |
| Tier         | high                                                                                                                                                           |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                                          |
| Red if       | A returned config's `entry` is not exactly its own key.                                                                                                        |
| Mutation     | Map every key onto the first entry's source in `defineNodeToolBuild` (`entry: { [key]: sourceFile }` → `entry: { [key]: Object.values(options.entries)[0] }`). |
| Verified     | read, 2026-12-11                                                                                                                                               |
| Status       | tested                                                                                                                                                         |

**Tests**

- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > never cleans a shared output"

### RISK-pkg-buildcfg-24 — A tool config emits outside the shared tools/dist folder

| Field        | Value                                                                                                                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                                                                                                                                                                                                       |
| Failure      | A tool config omits `TOOLS_OUT_DIR` or the shared constant moves, so that tool emits into its own `dist/` instead of the shared `tools/dist/` and root scripts or sibling spawns cannot find `tools/dist/<entry>.js`.                                                                                                                                        |
| Impact       | 4 (Major): the root command surface cannot run that tool and a sibling spawn fails; a config fix and rebuild recover.                                                                                                                                                                                                                                        |
| Likelihood   | 2 (Unlikely): only a new tool config or an edit to the shared constant reaches it; every tool passes it once.                                                                                                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                         |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                                                                                                                                                                                                                                        |
| Red if       | A tool config's resolved `outDir` is not `<root>/tools/dist`, or `TOOLS_OUT_DIR` is not `../../tools/dist`.                                                                                                                                                                                                                                                  |
| Mutation     | Change `TOOLS_OUT_DIR = '../../tools/dist'` to `'../../tools/out'` in `defineNodeToolBuild`'s module (`packages/build-config/src/tsdown.ts:318`); `tests/workspace/tool-dist.test.ts` "the shared tools/dist folder > every tool emits into tools/dist" and `node-tool-build.test.ts` "passes the shared tools/dist output folder to every config" then red. |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                       |

**Tests**

- unit — `tests/workspace/tool-dist.test.ts` — "the shared tools/dist folder > every tool emits into
  tools/dist"
- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > passes the shared tools/dist output folder to every config"

### RISK-pkg-buildcfg-25 — A tool config cleans the shared folder

| Field        | Value                                                                                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                                                                                                                                           |
| Failure      | `defineNodeToolBuild` sets `clean: true` or a tool config overrides it, so building one tool deletes every other tool's emitted entry (or one a live process is loading) from the shared `tools/dist/` folder.                                                                                   |
| Impact       | 4 (Major): the root command surface cannot run another tool until it is rebuilt, and a live process can lose the entry it is loading; a factory fix and rebuild recover.                                                                                                                         |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory or a tool config reaches it; every tool shares the folder.                                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                                                                                                                                                                            |
| Red if       | A returned config's `clean` is not `false`.                                                                                                                                                                                                                                                      |
| Mutation     | Change `clean: false` to `clean: true` in `defineNodeToolBuild` (`packages/build-config/src/tsdown.ts:362`); `tests/workspace/tool-dist.test.ts` "the shared tools/dist folder > no tool config cleans the shared folder" and `node-tool-build.test.ts` "never cleans a shared output" then red. |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                                           |

**Tests**

- unit — `tests/workspace/tool-dist.test.ts` — "the shared tools/dist folder > no tool config cleans
  the shared folder"
- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > never cleans a shared output"

### RISK-pkg-buildcfg-26 — Two tools declare the same entry key

| Field        | Value                                                                                                                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                                                      |
| Failure      | Two `tools/*/tsdown.config.ts` entry tables declare the same key, so both build into `tools/dist/<key>.js` and one overwrites the other's entry, so a script or sibling spawn runs the wrong tool.                                                                                                          |
| Impact       | 4 (Major): a root script or sibling spawn loads the wrong tool's bundle; removing the duplicate entry and rebuilding recover.                                                                                                                                                                               |
| Likelihood   | 2 (Unlikely): only a new entry in any tool config can collide; the current entry names are unique.                                                                                                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                                                                                                                                                                                       |
| Red if       | The same entry key appears in more than one tool config.                                                                                                                                                                                                                                                    |
| Mutation     | Add a duplicate entry key to one `tools/*/tsdown.config.ts` (e.g. add `serve: 'src/serve.ts'` to `tools/gate/tsdown.config.ts` while `tools/build` declares `serve`); `tests/workspace/tool-dist.test.ts` "the shared tools/dist folder > entry names are unique across tools" then reds naming both tools. |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `tests/workspace/tool-dist.test.ts` — "the shared tools/dist folder > entry names are
  unique across tools"

### RISK-pkg-buildcfg-27 — A root script or tool test cites an undeclared entry

| Field        | Value                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                              |
| Failure      | A root `package.json` script or a tool test names `tools/dist/<entry>.js` for an entry no `tools/*/tsdown.config.ts` declares, so the command fails at module lookup or the test asserts a stale entry path.        |
| Impact       | 4 (Major): a root command surface or gate step fails to start; correcting the citation or declaring the entry recovers.                                                                                             |
| Likelihood   | 2 (Unlikely): only a renamed or removed entry key leaves a citation behind; every built path is named once.                                                                                                         |
| Tier         | high                                                                                                                                                                                                                |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                                                                                               |
| Red if       | Any `tools/dist/<entry>.js` citation names an entry no tool config declares, or no citation is found.                                                                                                               |
| Mutation     | Add `"missing": "node tools/dist/missing.js"` to the root `package.json` scripts; `tests/workspace/tool-dist.test.ts` "the shared tools/dist folder > root scripts and tool tests name a declared entry" then reds. |
| Verified     | read, 2026-12-15                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                              |

**Tests**

- unit — `tests/workspace/tool-dist.test.ts` — "the shared tools/dist folder > root scripts and tool
  tests name a declared entry"
