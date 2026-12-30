# Risks — web-build (`tools/web-build`)

The tsdown factory that produces each app's shipped page: the bundle, the shared-then-app stylesheet
order, the generated shell and the copy/minify hook. A wrong value here is a page a user opens.

Medium+ totals: 17 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 1 untestable.

| Risk                     | Tier   | Kind           | Status     |
| ------------------------ | ------ | -------------- | ---------- |
| `RISK-tool-web-build-01` | medium | render         | tested     |
| `RISK-tool-web-build-02` | high   | export         | tested     |
| `RISK-tool-web-build-03` | medium | export         | tested     |
| `RISK-tool-web-build-04` | medium | test-integrity | tested     |
| `RISK-tool-web-build-05` | high   | export         | tested     |
| `RISK-tool-web-build-06` | medium | render         | tested     |
| `RISK-tool-web-build-07` | medium | test-integrity | untestable |
| `RISK-tool-web-build-08` | high   | export         | tested     |
| `RISK-tool-web-build-09` | high   | export         | tested     |
| `RISK-tool-web-build-10` | medium | render         | tested     |
| `RISK-tool-web-build-11` | high   | export         | tested     |
| `RISK-tool-web-build-12` | medium | export         | tested     |
| `RISK-tool-web-build-13` | high   | export         | tested     |
| `RISK-tool-web-build-14` | high   | export         | tested     |
| `RISK-tool-web-build-15` | medium | export         | tested     |
| `RISK-tool-web-build-16` | medium | export         | tested     |
| `RISK-tool-web-build-17` | high   | render         | tested     |
| `RISK-tool-web-build-18` | high   | render         | tested     |

### RISK-tool-web-build-01 — The shared chrome sheet loads after the app sheet

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                    |
| Failure      | `joinSheets` puts the app's stylesheet before the shared tokens/chrome, so a shared rule of equal specificity overrides the app's own decision and the page paints differently from the app's stylesheet. |
| Impact       | 3 (Moderate): a visible layout or palette regression in one app; restoring the order recovers.                                                                                                            |
| Likelihood   | 2 (Unlikely): only an edit to the join reaches it.                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                    |
| Requirements | `REQ-tool-web-build-02`                                                                                                                                                                                   |
| Red if       | A join of `['tokens', 'chrome']` with `app` does not put both shared sheets before `app`.                                                                                                                 |
| Mutation     | In `joinSheets`, return `[appStyles, ...shared].join('\n')`.                                                                                                                                              |
| Verified     | read, 2026-12-09                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                    |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-01 the shared
  chrome sheet loads first > joins the shared sheets ahead of the app sheet"

### RISK-tool-web-build-02 — An unfilled shell token ships an empty title or canvas

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                          |
| Failure      | `renderShell` leaves a `{{TOKEN}}` unreplaced, so the generated page ships with a literal placeholder or an empty title/canvas id instead of failing the build. |
| Impact       | 4 (Major): the page's title, canvas or toolbar is missing and the app may not boot; a rebuild with the token is needed.                                         |
| Likelihood   | 2 (Unlikely): a typo in `values` or the template; the types catch the common case.                                                                              |
| Tier         | high                                                                                                                                                            |
| Requirements | `REQ-tool-web-build-03`                                                                                                                                         |
| Red if       | Rendering a template with an unknown `{{NOPE}}` resolves and contains the placeholder.                                                                          |
| Mutation     | Delete the unreplaced-token check in `renderShell`.                                                                                                             |
| Verified     | read, 2026-12-09                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-02 /
  RISK-tool-web-build-03 the shell is generated, not copied > refuses to render a template whose
  token has no value"

### RISK-tool-web-build-03 — A `$&` in a shell value becomes a replacement pattern

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                         |
| Failure      | `renderShell` uses the string form of `String.replaceAll`, so `$&`, `$1` or `$'` in a title or label is expanded as a replacement pattern instead of being inserted literally. |
| Impact       | 3 (Moderate): the page title or a visible label is corrupted; a fresh build with the literal text recovers.                                                                    |
| Likelihood   | 2 (Unlikely): needs a `$` sequence in an app's own words.                                                                                                                      |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-tool-web-build-03`                                                                                                                                                        |
| Red if       | A title of `Cost $& <b>` does not appear literally in the rendered shell.                                                                                                      |
| Mutation     | Replace the function replacement with `rendered.replaceAll('{{TITLE}}', value)`.                                                                                               |
| Verified     | read, 2026-12-09                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-02 /
  RISK-tool-web-build-03 the shell is generated, not copied > inserts values literally, so markup
  and `$&` stay text"

### RISK-tool-web-build-04 — `dev` drifts from `build`, so watch hides a type error

| Field        | Value                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                         |
| Failure      | An app's `dev` script is not `build` plus ` -w`, so a watch session skips a typecheck or build step the one-shot build runs and hides an error the build would reject. |
| Impact       | 3 (Moderate): a developer works against a bundle the real build refuses; the error surfaces only at the next full build or gate.                                       |
| Likelihood   | 3 (Possible): the two scripts drifted twice before the parity test existed.                                                                                            |
| Tier         | medium                                                                                                                                                                 |
| Requirements | `REQ-tool-web-build-07`                                                                                                                                                |
| Red if       | Any app's or the scaffold template's `dev` is not exactly its `build` plus ` -w`.                                                                                      |
| Mutation     | Remove the trailing ` -w` from one app's `dev` script.                                                                                                                 |
| Verified     | read, 2026-12-09                                                                                                                                                       |
| Status       | tested                                                                                                                                                                 |

**Tests**

- unit — `tools/web-build/tests/unit/script-parity.test.ts` — "RISK-tool-web-build-04 dev is build,
  still watching > every app and the scaffold template runs dev as build plus the watch flag"

### RISK-tool-web-build-05 — An export option renders without its dialog wiring

| Field        | Value                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                   |
| Failure      | `renderExportOptions` drops the `data-export-option` attribute (or its id/checked default), so the dialog cannot read the checkbox and unchecking "Include title" leaves the title in the exported file. |
| Impact       | 4 (Major): the downloaded file contains text the user explicitly removed and notices on inspection; a fresh export is needed.                                                                            |
| Likelihood   | 2 (Unlikely): a refactor of the shared option markup; the app's export specs drive the rendered control.                                                                                                 |
| Tier         | high                                                                                                                                                                                                     |
| Requirements | `REQ-tool-web-build-03`, `REQ-06`                                                                                                                                                                        |
| Red if       | A rendered export option has no `data-export-option`, and unchecking it does not change the produced file.                                                                                               |
| Mutation     | Remove `data-export-option="${option.id}"` from the `<input>` in `renderExportOptions`.                                                                                                                  |
| Verified     | read, 2026-12-07                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "RISK-app-pyr-16 export title and description
  options > the SVG dialog drops the title or descriptor and shrinks the sheet"

### RISK-tool-web-build-06 — The copied page keeps its optional closing tags

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                               |
| Failure      | `minifyStaticAssets` weakens `tagOmission`, so `dist/<app>/index.html` keeps its `</body>`/`</html>` and every page ships larger.                    |
| Impact       | 3 (Moderate): every shipped page is larger and slower to fetch and parse, so a core page-load flow is slowed; a rebuild with the option restores it. |
| Likelihood   | 2 (Unlikely): only an edit to the hook or the minifier options reaches it.                                                                           |
| Tier         | medium                                                                                                                                               |
| Requirements | `REQ-tool-web-build-04`                                                                                                                              |
| Red if       | A copied page carries `</body>` or `</html>`.                                                                                                        |
| Mutation     | Set `tagOmission: false` in the HTML minifier options (`minifyStaticAssets` in `tools/web-build/src/tsdown.ts`); `verifyMinifiedAssets()` then reds. |
| Verified     | probe (`node tools/dist/verify-build.js`, exit 1 on the three builders), 2026-12-30                                                                  |
| Status       | tested                                                                                                                                               |

**Tests**

- gate — `pnpm verify:dist` — "a copied page with optional closing tags (`</body>` or `</html>`)"

### RISK-tool-web-build-07 — A shared-sheet or template edit is invisible to `tsdown -w`

| Field        | Value                                                                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                           |
| Failure      | A developer edits the shared chrome sheet or the shell template while `tsdown -w` runs and the served page keeps the old styles or markup, because watch copies `src/` only; the developer sees an unchanged page and hunts a "CSS bug". |
| Impact       | 3 (Moderate): the watch loop serves stale styles or markup, so the edit-debug flow is slowed and misleads until a restart; the build output itself is not wrong.                                                                         |
| Likelihood   | 3 (Possible): editing the shared sheet or shell template during a watch session is an ordinary path.                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                                   |
| Requirements | `REQ-tool-web-build-05`                                                                                                                                                                                                                  |
| Red if       | A shared-sheet or shell-template edit is reflected in a `tsdown -w` session without a restart.                                                                                                                                           |
| Mutation     | Edit `packages/styles/src/chrome/base.css` or the shell template while `tsdown -w` runs, instead of restarting it.                                                                                                                       |
| Verified     | read, 2026-12-03                                                                                                                                                                                                                         |
| Status       | untestable                                                                                                                                                                                                                               |
| Untestable   | `tsdown -w` copies `src/` only: a change to the shared chrome sheet or the shell template needs a restart (2026-12-03).                                                                                                                  |

**Tests**

### RISK-tool-web-build-08 — The web bundle ships as a non-ESM format

| Field        | Value                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                      |
| Failure      | The web build emits CommonJS under `dist/web`, so the page loads a bundle the browser cannot execute as a module and the app does not boot. |
| Impact       | 4 (Major): the page does not boot from the emitted bundle; a rebuild with the ES format recovers.                                           |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; all three apps share it.                                                 |
| Tier         | high                                                                                                                                        |
| Requirements | `REQ-tool-web-build-01`                                                                                                                     |
| Red if       | `defineWebBuild()` returns a `format` other than `esm`.                                                                                     |
| Mutation     | Change `format: 'esm'` to `'cjs'` in `defineWebBuild`.                                                                                      |
| Verified     | read, 2026-12-11                                                                                                                            |
| Status       | tested                                                                                                                                      |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-08 one web
  bundle per app > bundles src/index.ts into dist/web/<outName>.js as a minified browser ESM"

### RISK-tool-web-build-09 — `createShellOptions` derives a wrong bundle name

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                          |
| Failure      | `createShellOptions` stops deriving `BUNDLE` from `outName`, so the generated shell references a bundle name that was never emitted and the page's script 404s. |
| Impact       | 4 (Major): the page does not boot until the app or the helper is fixed; a rebuild recovers.                                                                     |
| Likelihood   | 2 (Unlikely): only an edit to `createShellOptions` reaches it; every app calls it once.                                                                         |
| Tier         | high                                                                                                                                                            |
| Requirements | `REQ-tool-web-build-06`                                                                                                                                         |
| Red if       | `createShellOptions({ outName: 'model-a', … })` yields a `BUNDLE` other than `model-a.js`.                                                                      |
| Mutation     | Change `` BUNDLE: `${input.outName}.js` `` to `` BUNDLE: `${input.outName}.mjs` `` in `createShellOptions`.                                                     |
| Verified     | read, 2026-12-11                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-09 shell options
  are built, not typed > derives BUNDLE from outName and defaults to the shared template"

### RISK-tool-web-build-10 — The copied stylesheet keeps its comments and line breaks

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                  |
| Failure      | `minifyStaticAssets` writes the app sheet without CleanCSS, so `dist/<app>/styles.css` keeps its `/* comments` and line breaks and ships larger.                        |
| Impact       | 3 (Moderate): every shipped page carries a larger stylesheet, so a core page-load flow is slowed; a rebuild with the minifier restores it.                              |
| Likelihood   | 2 (Unlikely): only an edit to the hook or the CleanCSS call reaches it.                                                                                                 |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-tool-web-build-04`                                                                                                                                                 |
| Red if       | A copied stylesheet carries a `/*` comment or a line break.                                                                                                             |
| Mutation     | Write the raw CSS instead of the minified result in `minifyStaticAssets` (`new CleanCSS({ level: 1 }).minify(css).styles` → `css`); `verifyMinifiedAssets()` then reds. |
| Verified     | probe (node tmp/probe-buildcfg/tools/dist/verify-build.js, red), 2026-12-11                                                                                             |
| Status       | tested                                                                                                                                                                  |

**Tests**

- gate — `pnpm verify:dist` — "copied CSS with comments or line breaks"

### RISK-tool-web-build-11 — The web bundle targets Node instead of the browser

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                         |
| Failure      | `defineWebBuild` builds the bundle for Node, so the page loads a bundle whose environment cannot run in the browser and the app does not boot. |
| Impact       | 4 (Major): the page does not boot from the emitted bundle; a rebuild with the browser platform recovers.                                       |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; all three apps share it.                                                    |
| Tier         | high                                                                                                                                           |
| Requirements | `REQ-tool-web-build-01`                                                                                                                        |
| Red if       | `defineWebBuild()` returns a `platform` other than `browser`.                                                                                  |
| Mutation     | Change `platform: 'browser'` to `'node'` in `defineWebBuild`.                                                                                  |
| Verified     | read, 2026-12-11                                                                                                                               |
| Status       | tested                                                                                                                                         |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-08 one web
  bundle per app > bundles src/index.ts into dist/web/<outName>.js as a minified browser ESM"

### RISK-tool-web-build-12 — The web bundle ships unminified

| Field        | Value                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                       |
| Failure      | `defineWebBuild` disables minification, so every load carries a bundle the build was supposed to shrink.                     |
| Impact       | 3 (Moderate): every shipped page fetches and parses a larger bundle, so a core page-load flow is slowed; a rebuild recovers. |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; all three apps share it.                                  |
| Tier         | medium                                                                                                                       |
| Requirements | `REQ-tool-web-build-01`                                                                                                      |
| Red if       | `defineWebBuild()` returns `minify` false.                                                                                   |
| Mutation     | Change `minify: true` to `minify: false` in `defineWebBuild`.                                                                |
| Verified     | read, 2026-12-11                                                                                                             |
| Status       | tested                                                                                                                       |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-08 one web
  bundle per app > bundles src/index.ts into dist/web/<outName>.js as a minified browser ESM"

### RISK-tool-web-build-13 — `createShellOptions` stops defaulting the shared template

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                               |
| Failure      | The shell options stop defaulting `template` to the shared shell, so every app build either fails on a missing template or renders the wrong markup. |
| Impact       | 4 (Major): every build is blocked (or ships the wrong shell); fixing the default and rebuilding recover.                                             |
| Likelihood   | 2 (Unlikely): only an edit to `createShellOptions` reaches it; every app calls it once.                                                              |
| Tier         | high                                                                                                                                                 |
| Requirements | `REQ-tool-web-build-06`                                                                                                                              |
| Red if       | `createShellOptions({ outName: 'model-a', … })` with no `template` yields anything other than the shared default.                                    |
| Mutation     | Change the `?? DEFAULT_SHELL_TEMPLATE` fallback in `createShellOptions` to a literal path (`'missing.html'`).                                        |
| Verified     | read, 2026-12-11                                                                                                                                     |
| Status       | tested                                                                                                                                               |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-09 shell options
  are built, not typed > derives BUNDLE from outName and defaults to the shared template"

### RISK-tool-web-build-14 — A camelCase word lands on the wrong shell token

| Field        | Value                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                      |
| Failure      | `createShellOptions` maps one camelCase word onto another token (e.g. `CANVAS_ID` reads `canvasLabel`), so the generated page carries an id or caption the app never wrote. |
| Impact       | 4 (Major): the page's script cannot find its canvas or reads the wrong caption, so the app does not boot; fixing the mapping and rebuilding recover.                        |
| Likelihood   | 2 (Unlikely): only an edit to `createShellOptions` reaches it; every app calls it once.                                                                                     |
| Tier         | high                                                                                                                                                                        |
| Requirements | `REQ-tool-web-build-06`                                                                                                                                                     |
| Red if       | `createShellOptions` assigns a camelCase value to a shell token other than its own.                                                                                         |
| Mutation     | Map one key to the wrong input word in `createShellOptions`, e.g. `CANVAS_ID: input.canvasLabel` instead of `input.canvasId`.                                               |
| Verified     | read, 2026-12-11                                                                                                                                                            |
| Status       | tested                                                                                                                                                                      |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-09 shell options
  are built, not typed > maps every camelCase word onto its shell token"

### RISK-tool-web-build-15 — An app's declared export options never reach the dialog

| Field        | Value                                                                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                             |
| Failure      | `createShellOptions` drops the app's `exportOptions`, so the generated dialogs render no option checkboxes and the downloaded file cannot honour the app's option.                                                                                                                 |
| Impact       | 3 (Moderate): a documented control is missing and the exported file is wrong where the app's default differs from the user's choice; a rebuild recovers.                                                                                                                           |
| Likelihood   | 2 (Unlikely): only an edit to `createShellOptions` reaches it; every app passes its options once.                                                                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                                                                                                             |
| Requirements | `REQ-tool-web-build-06`                                                                                                                                                                                                                                                            |
| Red if       | `createShellOptions` given `exportOptions: [{ id: 'legend', label: 'Include legend' }]` yields a `shell.exportOptions` other than that list.                                                                                                                                       |
| Mutation     | Return the base `shell` unconditionally in `createShellOptions`, dropping the `Object.assign(shell, { exportOptions: input.exportOptions })` attachment; the carry-export-options case reds at `expect(shell.exportOptions).toEqual([{ id: 'legend', label: 'Include legend' }])`. |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                             |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-09 shell options
  are built, not typed > carries export options through, and honours a template override"

### RISK-tool-web-build-16 — A passed template override is ignored

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                             |
| Failure      | `createShellOptions` ignores a passed `template`, so an app that needs its own shell gets the shared one anyway and its custom markup never ships. |
| Impact       | 4 (Major): the custom shell is silently replaced, so the app does not boot or paints the shared chrome; fixing the factory and rebuilding recover. |
| Likelihood   | 1 (Remote): no shipped app passes `template` today; only a new builder author using the documented override reaches it.                            |
| Tier         | medium                                                                                                                                             |
| Requirements | `REQ-tool-web-build-06`                                                                                                                            |
| Red if       | `createShellOptions` with `template: 'custom.html'` yields a shell whose `template` is not `custom.html`.                                          |
| Mutation     | Replace `template: input.template ?? DEFAULT_SHELL_TEMPLATE` with `template: DEFAULT_SHELL_TEMPLATE` in `createShellOptions`.                      |
| Verified     | read, 2026-12-11                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-09 shell options
  are built, not typed > carries export options through, and honours a template override"

### RISK-tool-web-build-17 — The shared shell template drops a declared token

| Field        | Value                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                         |
| Failure      | An edit to the shared shell template drops a placeholder (for example `{{CANVAS_ID}}` or `{{BUNDLE}}`), so the build succeeds with a page that has no canvas id or no bundle script and the app does not boot. |
| Impact       | 4 (Major): the generated page loses a required canvas id or script tag and does not boot; restoring the template and rebuilding recovers.                                                                      |
| Likelihood   | 2 (Unlikely): only an edit to the shared shell template reaches it; the unit test reads the real template.                                                                                                     |
| Tier         | high                                                                                                                                                                                                           |
| Requirements | `REQ-tool-web-build-03`                                                                                                                                                                                        |
| Red if       | The real shared template's placeholder set no longer equals `SHELL_VALUE_KEYS` plus `SHELL_OPTION_KEYS`.                                                                                                       |
| Mutation     | Remove `id="{{CANVAS_ID}}"` from the canvas section in `packages/ui/src/app-shell.html:109`, so the template-declares case reds at `expect(found).toEqual(declared)` (`shell-contract.test.ts:103`).           |
| Verified     | read, 2026-12-30                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                         |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-02 /
  RISK-tool-web-build-03 the shell is generated, not copied > the template declares exactly the
  typed values plus the shell-rendered options"

### RISK-tool-web-build-18 — A malformed page minifies green and ships empty or partial

| Field        | Value                                                                                                                                                                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                                                                                                              |
| Failure      | A malformed shell template or app HTML page (for example an unterminated attribute quote or a stray end tag) returns minifier parse diagnostics, but the minification step discards them and writes the returned partial markup, so the build succeeds with an empty or truncated `dist/<app>/index.html` instead of failing.                                       |
| Impact       | 4 (Major): the shipped page is blank or missing content and does not boot; fixing the markup and rebuilding recovers.                                                                                                                                                                                                                                               |
| Likelihood   | 2 (Unlikely): a malformed markup edit to the shared shell template (or a future no-shell app's `src/index.html`); every normal build runs on well-formed HTML today.                                                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-tool-web-build-04`                                                                                                                                                                                                                                                                                                                                             |
| Red if       | A malformed page whose minification returns parse diagnostics is written as an empty or truncated `index.html` and the build succeeds instead of rejecting with the diagnostics.                                                                                                                                                                                    |
| Mutation     | Delete the `errors` check (`if (errors !== undefined && errors.length > 0) { throw … }`) in `minifyStaticAssets` (`tools/web-build/src/tsdown.ts:209-213`), so the returned `code` is written unconditionally; the malformed-page case reds at `expect(minifyStaticAssets(output)).rejects.toThrow(...)` (`tools/web-build/tests/unit/shell-contract.test.ts:188`). |
| Verified     | read, 2026-12-30 (re-derived at tree 323788b58a3f; `shell-contract.test.ts` 11 passed; guard delete reds at :188)                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                              |

**Tests**

- unit — `tools/web-build/tests/unit/shell-contract.test.ts` — "RISK-tool-web-build-18 a malformed
  page fails minification instead of shipping empty > rejects with the minifier diagnostics and
  leaves the malformed page unwritten"
