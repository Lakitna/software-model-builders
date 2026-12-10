# Risks — build-config (`build-config`)

The tsdown factory that produces each app's shipped page: the bundle, the shared-then-app stylesheet
order, the generated shell and the copy/minify hook. A wrong value here is a page a user opens.

Medium+ totals: 8 tested · 0 partial · 0 gap · 1 stale · 0 suspect · 1 untestable.

| Risk                   | Tier   | Kind           | Status     |
| ---------------------- | ------ | -------------- | ---------- |
| `RISK-pkg-buildcfg-01` | medium | render         | tested     |
| `RISK-pkg-buildcfg-02` | high   | export         | tested     |
| `RISK-pkg-buildcfg-03` | medium | export         | tested     |
| `RISK-pkg-buildcfg-04` | medium | test-integrity | tested     |
| `RISK-pkg-buildcfg-05` | high   | export         | tested     |
| `RISK-pkg-buildcfg-06` | medium | render         | stale      |
| `RISK-pkg-buildcfg-07` | medium | test-integrity | untestable |
| `RISK-pkg-buildcfg-08` | high   | export         | tested     |
| `RISK-pkg-buildcfg-09` | high   | export         | tested     |
| `RISK-pkg-buildcfg-10` | high   | export         | tested     |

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
- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` — "RISK-app-slr-28 export dialogs >
  RISK-app-slr-25 / RISK-app-slr-30 offers an on-by-default title option that empties the export"

### RISK-pkg-buildcfg-06 — Copied HTML and CSS ship unminified

| Field        | Value                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                        |
| Failure      | The `build:done` hook skips or weakens `minifyStaticAssets`, so `dist/<app>/index.html` keeps its optional closing tags and `styles.css` keeps comments and line breaks; every page ships larger than the app was built to.   |
| Impact       | 3 (Moderate): every shipped page is larger and slower to fetch and parse, so a core page-load flow is slowed; a rebuild with the hook restores the minified copies.                                                           |
| Likelihood   | 2 (Unlikely): only an edit to the hook or the minifier options reaches it.                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                        |
| Requirements | `REQ-pkg-buildcfg-04`                                                                                                                                                                                                         |
| Red if       | A copied page carries `</body>` or `</html>`, or a copied stylesheet carries a `/*` comment or a line break.                                                                                                                  |
| Mutation     | Weaken `minifyStaticAssets`: remove `removeOptionalTags: true` from the HTML minifier options (`packages/build-config/src/tsdown.ts:200`), so the written page keeps `</body>`/`</html>`; `verifyMinifiedAssets()` then reds. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                              |
| Status       | stale                                                                                                                                                                                                                         |

**Tests**

- gate — `pnpm verify:dist` — "copied CSS with comments or line breaks, or a page with optional
  closing tags"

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

### RISK-pkg-buildcfg-08 — The web bundle ships as the wrong module format

| Field        | Value                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                |
| Failure      | The web build emits CommonJS or unminified output under `dist/web`, so the page loads a bundle the browser cannot execute as a module or ships a larger file than the build promises. |
| Impact       | 4 (Major): the page does not boot from the emitted bundle, or every load carries a bundle the build was supposed to shrink; a rebuild with the right format recovers.                 |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; all three apps share it.                                                                                           |
| Tier         | high                                                                                                                                                                                  |
| Requirements | `REQ-pkg-buildcfg-01`                                                                                                                                                                 |
| Red if       | `defineWebBuild()` returns a format other than `esm`, a platform other than `browser`, or `minify` false.                                                                             |
| Mutation     | Change `format: 'esm'` to `'cjs'` in `defineWebBuild`.                                                                                                                                |
| Verified     | read, 2026-12-09                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-08 one web
  bundle per app > bundles src/index.ts into dist/web/<outName>.js as a minified browser ESM"

### RISK-pkg-buildcfg-09 — An app types the bundle name or template path itself

| Field        | Value                                                                                                                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                                        |
| Failure      | The shell helper stops deriving `BUNDLE` from `outName`, stops defaulting the shared template, or maps a camelCase value onto the wrong shell token, so an app repeats the bundle-with-extension, a typo'd template path loads nothing, or the page ships an id the app's script cannot find. |
| Impact       | 4 (Major): the page's script, template or a referenced id is missing, so the app does not boot until the app or the helper is fixed; a rebuild recovers.                                                                                                                                      |
| Likelihood   | 2 (Unlikely): only an edit to `createShellOptions` reaches it; every app calls it once.                                                                                                                                                                                                       |
| Tier         | high                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-buildcfg-06`                                                                                                                                                                                                                                                                         |
| Red if       | `createShellOptions({ outName: 'model-a', ... })` yields a `BUNDLE` other than `model-a.js`, a template other than the shared default when none is passed, or assigns a camelCase value to a shell token other than its own.                                                                  |
| Mutation     | Change ``BUNDLE: `${input.outName}.js` `` to ``BUNDLE: `${input.outName}.mjs` ``; or swap a `SHELL_VALUE_KEYS` mapping (e.g. `CANVAS_ID` takes `canvasLabel`), in `createShellOptions`.                                                                                                       |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                                        |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-09 shell
  options are built, not typed > derives BUNDLE from outName and defaults to the shared template"
- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "RISK-pkg-buildcfg-09 shell
  options are built, not typed > maps every camelCase word onto its shell token"

### RISK-pkg-buildcfg-10 — A tool build ships the wrong module format or a hashed entry name

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                                                                                                                                                                                |
| Failure      | `defineNodeToolBuild` returns configs that emit CommonJS, a content-hashed entry name or a shared chunk, so a built tool (`gate`) cannot spawn its sibling `verify` bundle by name from the same `dist/`, and the tool bootstrap fails.                                                                                                                                                                               |
| Impact       | 4 (Major): the root command surface cannot run a tool that spawns another; every tool script is blocked until the factory is fixed and rebuilt.                                                                                                                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): only an edit to the shared build factory reaches it; every tool shares it.                                                                                                                                                                                                                                                                                                                              |
| Tier         | high                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-pkg-buildcfg-08`                                                                                                                                                                                                                                                                                                                                                                                                 |
| Red if       | `defineNodeToolBuild({ entries: { gate: 'src/gate.ts', verify: 'src/verify.ts' } })` returns fewer than one config per entry, a config whose `entry` is not exactly its own key, a format other than `esm`, a platform other than `node`, a target other than `node22`, minify or dts true, `outputOptions.codeSplitting` not `false`, `clean` true after the first config, or `outExtensions()` not `{ js: '.js' }`. |
| Mutation     | Change `format: 'esm'` to `'cjs'` in `defineNodeToolBuild`.                                                                                                                                                                                                                                                                                                                                                           |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > returns one self-contained ESM node22 config in the array
  with no minify, dts or content hash"
- unit — `packages/build-config/tests/unit/node-tool-build.test.ts` — "RISK-pkg-buildcfg-10 a tool
  build emits stable Node ESM bundles > emits one self-contained config per entry, only the first
  cleaning"
