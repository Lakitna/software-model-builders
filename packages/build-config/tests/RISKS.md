# Risks — build-config (`build-config`)

The tsdown factory that produces each app's shipped page: the bundle, the shared-then-app stylesheet
order, the generated shell and the copy/minify hook. A wrong value here is a page a user opens.

Medium+ totals: 5 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                   | Tier   | Kind           | Status |
| ---------------------- | ------ | -------------- | ------ |
| `RISK-pkg-buildcfg-01` | medium | render         | tested |
| `RISK-pkg-buildcfg-02` | medium | export         | tested |
| `RISK-pkg-buildcfg-03` | medium | export         | tested |
| `RISK-pkg-buildcfg-04` | medium | test-integrity | tested |
| `RISK-pkg-buildcfg-05` | high   | export         | tested |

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
| Verified     | read, 2026-12-01                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                    |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "REQ-pkg-buildcfg-02 the shared
  chrome sheet loads first > joins the shared sheets ahead of the app sheet"

### RISK-pkg-buildcfg-02 — An unfilled shell token ships an empty title or canvas

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                          |
| Failure      | `renderShell` leaves a `{{TOKEN}}` unreplaced, so the generated page ships with a literal placeholder or an empty title/canvas id instead of failing the build. |
| Impact       | 4 (Major): the page's title, canvas or toolbar is missing and the app may not boot; a rebuild with the token is needed.                                         |
| Likelihood   | 2 (Unlikely): a typo in `values` or the template; the types catch the common case.                                                                              |
| Tier         | medium                                                                                                                                                          |
| Requirements | `REQ-pkg-buildcfg-03`                                                                                                                                           |
| Red if       | Rendering a template with an unknown `{{NOPE}}` resolves and contains the placeholder.                                                                          |
| Mutation     | Delete the unreplaced-token check in `renderShell`.                                                                                                             |
| Verified     | read, 2026-12-01                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "REQ-pkg-buildcfg-03 the shell
  is generated, not copied > refuses to render a template whose token has no value"
- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "REQ-pkg-buildcfg-03 the shell
  is generated, not copied > fills every placeholder of the shared template"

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
| Verified     | read, 2026-12-01                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- unit — `packages/build-config/tests/unit/shell-contract.test.ts` — "REQ-pkg-buildcfg-03 the shell
  is generated, not copied > inserts values literally, so markup and `$&` stay text"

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
| Verified     | read, 2026-12-01                                                                                                                                                       |
| Status       | tested                                                                                                                                                                 |

**Tests**

- unit — `packages/build-config/tests/unit/script-parity.test.ts` — "REQ-pkg-buildcfg-07 dev is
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
| Verified     | read, 2026-12-01 (gui probe owed)                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "REQ-app-pyr-09 export title and description
  options > the SVG dialog drops the title or descriptor and shrinks the sheet"
- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` — "REQ-06 export dialogs > REQ-app-slr-09
  offers an on-by-default title option that empties the export"
