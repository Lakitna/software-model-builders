# Risks — site-build (`tools/site-build`)

The product site assembly and output-contract CLI entries: `assemble-site` writes the deployable
site and `verify-build` is the `verify:dist` proof.

The former bundled row `RISK-tool-site-build-02` was split per contract clause on 2026-12-29 (`CH1`)
into `RISK-tool-site-build-04`–`RISK-tool-site-build-20` and deleted; no spec cited it.

Medium+ totals: 1 tested · 0 partial · 0 gap · 17 stale · 6 suspect · 0 untestable.

| Risk                      | Tier   | Kind           | Status   |
| ------------------------- | ------ | -------------- | -------- |
| `RISK-tool-site-build-01` | medium | render         | tested   |
| `RISK-tool-site-build-03` | low    | test-integrity | low_risk |
| `RISK-tool-site-build-04` | medium | test-integrity | stale    |
| `RISK-tool-site-build-05` | medium | test-integrity | stale    |
| `RISK-tool-site-build-06` | medium | test-integrity | stale    |
| `RISK-tool-site-build-07` | medium | test-integrity | stale    |
| `RISK-tool-site-build-08` | medium | test-integrity | stale    |
| `RISK-tool-site-build-09` | medium | test-integrity | stale    |
| `RISK-tool-site-build-10` | medium | test-integrity | stale    |
| `RISK-tool-site-build-11` | medium | test-integrity | stale    |
| `RISK-tool-site-build-12` | medium | test-integrity | stale    |
| `RISK-tool-site-build-13` | medium | test-integrity | stale    |
| `RISK-tool-site-build-14` | medium | test-integrity | stale    |
| `RISK-tool-site-build-15` | medium | test-integrity | stale    |
| `RISK-tool-site-build-16` | medium | test-integrity | stale    |
| `RISK-tool-site-build-17` | medium | test-integrity | stale    |
| `RISK-tool-site-build-18` | medium | test-integrity | stale    |
| `RISK-tool-site-build-19` | medium | test-integrity | stale    |
| `RISK-tool-site-build-20` | medium | test-integrity | stale    |
| `RISK-tool-site-build-21` | medium | test-integrity | suspect  |
| `RISK-tool-site-build-22` | medium | test-integrity | suspect  |
| `RISK-tool-site-build-23` | medium | test-integrity | suspect  |
| `RISK-tool-site-build-24` | medium | test-integrity | suspect  |
| `RISK-tool-site-build-25` | medium | test-integrity | suspect  |
| `RISK-tool-site-build-26` | medium | test-integrity | suspect  |

### RISK-tool-site-build-01 — A landing card points at a builder path the site does not serve

| Field        | Value                                                                                                                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                                                               |
| Failure      | A builder ships a landing card but its directory is absent from the assembled site, so the card opens the 404 page and the visitor cannot reach that builder; each app's own suite serves its own dev server and `verify:dist` discovers only the directories that were copied, so neither sees the missing builder. |
| Impact       | 3 (Moderate): one builder is unreachable from the landing page; the other builders and a typed path still work, and a rebuild recovers.                                                                                                                                                                              |
| Likelihood   | 2 (Unlikely): the cards and the app set are static today; a card added ahead of its build or an app skipped in assembly reaches it.                                                                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                                                                                                                                               |
| Requirements | `REQ-tool-site-build-01`                                                                                                                                                                                                                                                                                             |
| Red if       | A landing card navigates to a path that does not render that builder's canvas.                                                                                                                                                                                                                                       |
| Mutation     | Drop one builder from the copy loop in `tools/site-build/src/assemble-site.ts`, so its card opens the site 404 and the canvas assertion reds.                                                                                                                                                                        |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                                                               |

**Tests**

- gui — `tests/site/site.spec.ts` — "links to every builder and the links resolve"

### RISK-tool-site-build-03 — The landing page ships stale builder copy

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                                                                                            |
| Failure      | The landing page's static `<meta name="description">` omits a builder the page lists, or the description or lede counts a different number of builders than the page's cards, because `tools/site-build/src/assemble-site.ts` copies `site/index.html` verbatim and nothing forces a copy edit when a builder card is added, renamed or removed; a visitor reads a sentence that disagrees with the page. |
| Impact       | 2 (Minor): the site still works and the wrong sentence is a small copy edit from correct; no task is affected.                                                                                                                                                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): a builder is added, renamed or removed without its meta and lede updated; the copy is static, and a one-sentence edit recovers it.                                                                                                                                                                                                                                                          |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-tool-site-build-01`                                                                                                                                                                                                                                                                                                                                                                                  |
| Red if       | The description omits a builder the page lists, or the description or lede counts a different number of builders than the page's cards.                                                                                                                                                                                                                                                                   |
| Mutation     | Add a builder `<h2>` card to `site/index.html` without updating the meta description or the lede count.                                                                                                                                                                                                                                                                                                   |
| Verified     | read, 2026-12-21                                                                                                                                                                                                                                                                                                                                                                                          |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                                                                                  |

**Tests**

### RISK-tool-site-build-04 — The output contract accepts a landing page that omits a builder

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                            |
| Failure      | `verify-build` stops checking that the landing page links every builder, so a landing page that omits a builder's link passes `verify:dist` and the visitor cannot reach that builder from the site home. |
| Impact       | 3 (Moderate): one builder is unreachable from the landing page; the other builders and a typed path still work, and a rebuild with the link restored recovers.                                            |
| Likelihood   | 2 (Unlikely): the link check is one loop in the landing-page verification; an edit that drops it reaches it.                                                                                              |
| Tier         | medium                                                                                                                                                                                                    |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                                  |
| Red if       | A landing page that omits a builder's link exits 0 from `pnpm verify:dist`.                                                                                                                               |
| Mutation     | Drop the landing-link loop (`landing.includes(...)`) in `verifyLandingPage` (`tools/site-build/src/verify-build.ts:87-91`), so a missing builder link exits 0.                                            |
| Verified     | read, 2026-12-30                                                                                                                                                                                          |
| Status       | stale                                                                                                                                                                                                     |

**Tests**

- gate — `pnpm verify:dist` — "a landing page that omits a builder's link"

### RISK-tool-site-build-05 — The output contract accepts scaffold placeholder copy on the landing page

| Field        | Value                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                  |
| Failure      | `verify-build` stops checking the landing page for scaffold placeholder copy, so a card carrying the placeholder sentence passes `verify:dist` and ships on the assembled site. |
| Impact       | 3 (Moderate): a visible landing card describes nothing; editing the card text in `site/index.html` and rebuilding recovers.                                                     |
| Likelihood   | 2 (Unlikely): the placeholder scan is one regex in the landing-page verification; an edit that drops it reaches it.                                                             |
| Tier         | medium                                                                                                                                                                          |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                        |
| Red if       | A landing page carrying scaffold placeholder copy exits 0 from `pnpm verify:dist`.                                                                                              |
| Mutation     | Drop the scaffold-placeholder regex check in `verifyLandingPage` (`tools/site-build/src/verify-build.ts:94-98`), so placeholder copy exits 0.                                   |
| Verified     | read, 2026-12-30                                                                                                                                                                |
| Status       | stale                                                                                                                                                                           |

**Tests**

- gate — `pnpm verify:dist` — "a landing page carrying scaffold placeholder copy"

### RISK-tool-site-build-06 — The output contract accepts a builder directory with a stray folder

| Field        | Value                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                    |
| Failure      | `verify-build` stops rejecting a builder directory that contains a subfolder, so an extra folder inside a builder's output passes `verify:dist` and ships in the deployable site. |
| Impact       | 3 (Moderate): the builder directory is no longer the three-file deployable shape; removing the folder and rebuilding recovers.                                                    |
| Likelihood   | 2 (Unlikely): the folder check is one branch in the builder verification; an edit that drops it reaches it.                                                                       |
| Tier         | medium                                                                                                                                                                            |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                          |
| Red if       | A builder directory that contains a subfolder exits 0 from `pnpm verify:dist`.                                                                                                    |
| Mutation     | Drop the `directories.length > 0` failure in `verifyBuilder` (`tools/site-build/src/verify-build.ts:118-122`), so an extra folder exits 0.                                        |
| Verified     | read, 2026-12-30                                                                                                                                                                  |
| Status       | stale                                                                                                                                                                             |

**Tests**

- gate — `pnpm verify:dist` — "a builder directory that contains a subfolder"

### RISK-tool-site-build-07 — The output contract accepts a builder with not exactly one JS bundle

| Field        | Value                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                         |
| Failure      | `verify-build` stops checking that a builder directory contains exactly one JS bundle, so a builder with zero or two bundles passes `verify:dist` and ships unable to boot or carrying a stray bundle. |
| Impact       | 3 (Moderate): the builder either loads no script or ships an extra bundle; correcting the build and rebuilding recovers.                                                                               |
| Likelihood   | 2 (Unlikely): the bundle-count check is one branch in the builder verification; an edit that drops it reaches it.                                                                                      |
| Tier         | medium                                                                                                                                                                                                 |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                               |
| Red if       | A builder directory with zero or two JS bundles exits 0 from `pnpm verify:dist`.                                                                                                                       |
| Mutation     | Drop the `scripts.length !== 1` failure in `verifyBuilder` (`tools/site-build/src/verify-build.ts:123-127`), so a builder with zero or two bundles exits 0.                                            |
| Verified     | read, 2026-12-30                                                                                                                                                                                       |
| Status       | stale                                                                                                                                                                                                  |

**Tests**

- gate — `pnpm verify:dist` — "a builder directory with zero or two JS bundles"

### RISK-tool-site-build-08 — The output contract accepts a stray file in a builder directory

| Field        | Value                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                       |
| Failure      | `verify-build` stops rejecting unexpected files in a builder directory, so a stray file in a builder's output passes `verify:dist` and ships in the deployable site. |
| Impact       | 3 (Moderate): the builder directory is no longer the three-file deployable shape; removing the file and rebuilding recovers.                                         |
| Likelihood   | 2 (Unlikely): the unexpected-file check is one branch in the builder verification; an edit that drops it reaches it.                                                 |
| Tier         | medium                                                                                                                                                               |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                             |
| Red if       | A builder directory that contains a stray file exits 0 from `pnpm verify:dist`.                                                                                      |
| Mutation     | Drop the `unexpectedFiles.length > 0` failure in `verifyBuilder` (`tools/site-build/src/verify-build.ts:128-130`), so a stray file exits 0.                          |
| Verified     | read, 2026-12-30                                                                                                                                                     |
| Status       | stale                                                                                                                                                                |

**Tests**

- gate — `pnpm verify:dist` — "a builder directory that contains a stray file"

### RISK-tool-site-build-09 — The output contract accepts a builder missing `index.html` or `styles.css`

| Field        | Value                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                          |
| Failure      | `verify-build` stops checking that a builder directory carries `index.html` and `styles.css`, so a builder directory missing either file passes `verify:dist` and ships without its page or stylesheet. |
| Impact       | 3 (Moderate): a builder opens with no page or no styles; restoring the missing file and rebuilding recovers.                                                                                            |
| Likelihood   | 2 (Unlikely): the required-file loop is one guard in the builder verification; an edit that drops it reaches it.                                                                                        |
| Tier         | medium                                                                                                                                                                                                  |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                                |
| Red if       | A builder directory missing `index.html` or `styles.css` exits 0 from `pnpm verify:dist`.                                                                                                               |
| Mutation     | Remove `'index.html'` and `'styles.css'` from the `required` loop in `verifyBuilder` (`tools/site-build/src/verify-build.ts:131-135`), so a builder missing either file exits 0.                        |
| Verified     | read, 2026-12-30                                                                                                                                                                                        |
| Status       | stale                                                                                                                                                                                                   |

**Tests**

- gate — `pnpm verify:dist` — "a builder directory missing `index.html` or `styles.css`"

### RISK-tool-site-build-10 — The output contract accepts a bundle that leaks an `@repo/*` specifier

| Field        | Value                                                                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                |
| Failure      | `verify-build` stops scanning shipped bundles for bare workspace specifiers, so a bundle that still contains an `@repo/*` import passes `verify:dist` and ships without that module bundled; the builder page fails to resolve it at runtime. |
| Impact       | 3 (Moderate): the builder page is broken in the shipped site; restoring the specifier check and rebuilding recovers.                                                                                                                          |
| Likelihood   | 2 (Unlikely): the specifier scan is one top-level loop; an edit that drops it reaches it.                                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                                        |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                                                                      |
| Red if       | A shipped bundle that contains a bare `@repo/*` specifier exits 0 from `pnpm verify:dist`.                                                                                                                                                    |
| Mutation     | Drop the leaked-specifier scan (`specifierMatches` and `leakedSpecifiers`) in `tools/site-build/src/verify-build.ts:248-254`, so a bundle carrying `"@repo/styles"` exits 0.                                                                  |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                              |
| Status       | stale                                                                                                                                                                                                                                         |

**Tests**

- gate — `pnpm verify:dist` — "a shipped bundle that contains a bare `@repo/*` specifier"

### RISK-tool-site-build-11 — The output contract accepts a bundle without `../fonts/`

| Field        | Value                                                                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                          |
| Failure      | `verify-build` stops checking that each shipped bundle references the shared `../fonts/` folder, so a bundle that points elsewhere passes `verify:dist` and ships; every face request on the assembled site then resolves against the builder's own directory and 404s. |
| Impact       | 3 (Moderate): every style's type is wrong on the assembled site; rebuilding with the shared font prefix restored recovers.                                                                                                                                              |
| Likelihood   | 2 (Unlikely): the `../fonts/` check is one branch in the builder verification; an edit that drops it reaches it.                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                  |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                                                                                                |
| Red if       | A shipped bundle that does not contain `../fonts/` exits 0 from `pnpm verify:dist`.                                                                                                                                                                                     |
| Mutation     | Drop the `bundleSource.includes('../fonts/')` failure in `verifyBuilder` (`tools/site-build/src/verify-build.ts:141-143`), so a bundle without the shared font prefix exits 0.                                                                                          |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                        |
| Status       | stale                                                                                                                                                                                                                                                                   |

**Tests**

- gate — `pnpm verify:dist` — "a shipped bundle that does not reference the shared `../fonts/`
  folder"

### RISK-tool-site-build-12 — The output contract accepts a root-absolute URL in a builder page

| Field        | Value                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                      |
| Failure      | `verify-build` stops scanning builder pages for root-absolute URLs, so a page that loads an asset from `/…` passes `verify:dist` and ships; the asset 404s when the site is hosted under a subpath. |
| Impact       | 3 (Moderate): the page renders without the asset under a subpath deployment; rewriting the URL relative and rebuilding recovers.                                                                    |
| Likelihood   | 2 (Unlikely): the root-absolute scan is one loop in the builder verification; an edit that drops it reaches it.                                                                                     |
| Tier         | medium                                                                                                                                                                                              |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                            |
| Red if       | A builder page that uses a root-absolute URL exits 0 from `pnpm verify:dist`.                                                                                                                       |
| Mutation     | Drop the root-absolute URL `matchAll` loop in `verifyBuilder` (`tools/site-build/src/verify-build.ts:153-157`), so a page with `href="/assets/extra.css"` exits 0.                                  |
| Verified     | read, 2026-12-30                                                                                                                                                                                    |
| Status       | stale                                                                                                                                                                                               |

**Tests**

- gate — `pnpm verify:dist` — "a builder page that uses a root-absolute URL"

### RISK-tool-site-build-13 — The output contract accepts CSS that forces uppercase text

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                |
| Failure      | `verify-build` stops checking builder stylesheets for forced uppercase text, so a stylesheet that sets `text-transform: uppercase` passes `verify:dist` and ships against the no-all-caps accessibility rule. |
| Impact       | 3 (Moderate): a page renders all-caps text against the accessibility rule; removing the rule and rebuilding recovers.                                                                                         |
| Likelihood   | 2 (Unlikely): the uppercase test is one regex in the builder verification; an edit that drops it reaches it.                                                                                                  |
| Tier         | medium                                                                                                                                                                                                        |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                                      |
| Red if       | A builder stylesheet that forces uppercase text exits 0 from `pnpm verify:dist`.                                                                                                                              |
| Mutation     | Drop the `text-transform` uppercase test in `verifyBuilder` (`tools/site-build/src/verify-build.ts:160-162`), so uppercase CSS exits 0.                                                                       |
| Verified     | read, 2026-12-30                                                                                                                                                                                              |
| Status       | stale                                                                                                                                                                                                         |

**Tests**

- gate — `pnpm verify:dist` — "a builder stylesheet that forces uppercase text"

### RISK-tool-site-build-14 — The output contract accepts an unminified copied HTML page

| Field        | Value                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                         |
| Failure      | `verify-build` stops checking copied HTML for optional closing tags, so an unminified page that still carries `</body>` or `</html>` passes `verify:dist` and ships larger than the minifier promised. |
| Impact       | 3 (Moderate): every shipped page carries a larger HTML file and the minification contract silently stops holding; rebuilding with the minifier restores it.                                            |
| Likelihood   | 2 (Unlikely): the optional-tag check is one branch in the minified-assets verification; an edit that drops it reaches it.                                                                              |
| Tier         | medium                                                                                                                                                                                                 |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                               |
| Red if       | A copied page that still carries `</body>` or `</html>` exits 0 from `pnpm verify:dist`.                                                                                                               |
| Mutation     | Drop the optional closing-tag check in `verifyMinifiedAssets` (`tools/site-build/src/verify-build.ts:179-183`), so an unminified page exits 0.                                                         |
| Verified     | read, 2026-12-30                                                                                                                                                                                       |
| Status       | stale                                                                                                                                                                                                  |

**Tests**

- gate — `pnpm verify:dist` — "a copied HTML page that still carries `</body>` or `</html>`"

### RISK-tool-site-build-15 — The output contract accepts a copied stylesheet with comments

| Field        | Value                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                              |
| Failure      | `verify-build` stops checking copied stylesheets for comments, so a stylesheet that still carries a `/*` comment passes `verify:dist` and ships unminified. |
| Impact       | 3 (Moderate): every shipped page carries unminified CSS and the minification contract silently stops holding; rebuilding with the minifier restores it.     |
| Likelihood   | 2 (Unlikely): the comment check is one branch in the minified-assets verification; an edit that drops it reaches it.                                        |
| Tier         | medium                                                                                                                                                      |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                    |
| Red if       | A copied stylesheet that still carries a `/*` comment exits 0 from `pnpm verify:dist`.                                                                      |
| Mutation     | Drop the `css.includes('/*')` failure in `verifyMinifiedAssets` (`tools/site-build/src/verify-build.ts:184-188`), so a commented stylesheet exits 0.        |
| Verified     | read, 2026-12-30                                                                                                                                            |
| Status       | stale                                                                                                                                                       |

**Tests**

- gate — `pnpm verify:dist` — "a copied stylesheet that still carries a `/*` comment"

### RISK-tool-site-build-16 — The output contract accepts a copied stylesheet with line breaks

| Field        | Value                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                          |
| Failure      | `verify-build` stops checking copied stylesheets for uncollapsed line breaks, so a multi-line stylesheet passes `verify:dist` and ships unminified.     |
| Impact       | 3 (Moderate): every shipped page carries unminified CSS and the minification contract silently stops holding; rebuilding with the minifier restores it. |
| Likelihood   | 2 (Unlikely): the line-break check is one branch in the minified-assets verification; an edit that drops it reaches it.                                 |
| Tier         | medium                                                                                                                                                  |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                |
| Red if       | A copied stylesheet that still carries line breaks exits 0 from `pnpm verify:dist`.                                                                     |
| Mutation     | Drop the `css.includes('\n')` failure in `verifyMinifiedAssets` (`tools/site-build/src/verify-build.ts:189-193`), so an uncollapsed stylesheet exits 0. |
| Verified     | read, 2026-12-30                                                                                                                                        |
| Status       | stale                                                                                                                                                   |

**Tests**

- gate — `pnpm verify:dist` — "a copied stylesheet that still carries line breaks"

### RISK-tool-site-build-17 — The output contract accepts a missing shared font folder

| Field        | Value                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                      |
| Failure      | `verify-build` stops reporting a missing shared font folder, so an assembled site with no `dist/fonts/` passes `verify:dist` and ships; every face request 404s and pages paint the fallback stack. |
| Impact       | 3 (Moderate): every style's type is wrong on the assembled site; restoring the shared folder and rebuilding recovers.                                                                               |
| Likelihood   | 2 (Unlikely): the missing-folder branch is one check in the font-set verification; an edit that drops it reaches it.                                                                                |
| Tier         | medium                                                                                                                                                                                              |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                            |
| Red if       | An assembled site missing `dist/fonts/` exits 0 from `pnpm verify:dist`.                                                                                                                            |
| Mutation     | Remove the `dist/fonts/ is missing` failure from the `readdir` catch in `verifySharedFonts` (`tools/site-build/src/verify-build.ts:198-205`), so a missing folder exits 0.                          |
| Verified     | read, 2026-12-30                                                                                                                                                                                    |
| Status       | stale                                                                                                                                                                                               |

**Tests**

- gate — `pnpm verify:dist` — "an assembled site missing `dist/fonts/`"

### RISK-tool-site-build-18 — The output contract accepts an empty shared font folder

| Field        | Value                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                           |
| Failure      | `verify-build` stops reporting an empty shared font folder, so an assembled site with an empty `dist/fonts/` passes `verify:dist` and ships; every face request 404s and pages paint the fallback stack. |
| Impact       | 3 (Moderate): every style's type is wrong on the assembled site; restoring the font set and rebuilding recovers.                                                                                         |
| Likelihood   | 2 (Unlikely): the empty-folder branch is one check in the font-set verification; an edit that drops it reaches it.                                                                                       |
| Tier         | medium                                                                                                                                                                                                   |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                                 |
| Red if       | An assembled site with an empty `dist/fonts/` exits 0 from `pnpm verify:dist`.                                                                                                                           |
| Mutation     | Drop the `fontFiles.length === 0` failure in `verifySharedFonts` (`tools/site-build/src/verify-build.ts:206-209`), so an empty font folder exits 0.                                                      |
| Verified     | read, 2026-12-30                                                                                                                                                                                         |
| Status       | stale                                                                                                                                                                                                    |

**Tests**

- gate — `pnpm verify:dist` — "an assembled site with an empty `dist/fonts/`"

### RISK-tool-site-build-19 — The output contract accepts a non-woff2 file in the shared font set

| Field        | Value                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                               |
| Failure      | `verify-build` stops rejecting non-woff2 files in the shared font folder, so a stray `.ttf` or other file in `dist/fonts/` passes `verify:dist` and ships with the font set. |
| Impact       | 3 (Moderate): the shared font set ships with a file the page never uses and the deployable contract stops holding; removing the file and rebuilding recovers.                |
| Likelihood   | 2 (Unlikely): the file-type check is one filter in the font-set verification; an edit that drops it reaches it.                                                              |
| Tier         | medium                                                                                                                                                                       |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                     |
| Red if       | A shared font folder that holds a non-woff2 file exits 0 from `pnpm verify:dist`.                                                                                            |
| Mutation     | Drop the `oddFonts.length > 0` failure in `verifySharedFonts` (`tools/site-build/src/verify-build.ts:210-213`), so a `.ttf` file exits 0.                                    |
| Verified     | read, 2026-12-30                                                                                                                                                             |
| Status       | stale                                                                                                                                                                        |

**Tests**

- gate — `pnpm verify:dist` — "a shared font folder that holds a non-woff2 file"

### RISK-tool-site-build-20 — The output contract accepts a shared font set with byte-identical files

| Field        | Value                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                              |
| Failure      | `verify-build` stops rejecting byte-identical files in the shared font folder, so a font set shipped twice passes `verify:dist` and ships duplicated faces. |
| Impact       | 3 (Moderate): the shared font set ships the same face twice and the deployable contract stops holding; deduplicating and rebuilding recovers.               |
| Likelihood   | 2 (Unlikely): the duplicate-hash check is one loop in the font-set verification; an edit that drops it reaches it.                                          |
| Tier         | medium                                                                                                                                                      |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                    |
| Red if       | A shared font folder that ships byte-identical files exits 0 from `pnpm verify:dist`.                                                                       |
| Mutation     | Drop the duplicate-hash failure in `verifySharedFonts` (`tools/site-build/src/verify-build.ts:222-227`), so byte-identical files exit 0.                    |
| Verified     | read, 2026-12-30                                                                                                                                            |
| Status       | stale                                                                                                                                                       |

**Tests**

- gate — `pnpm verify:dist` — "a shared font folder that ships byte-identical files"

### RISK-tool-site-build-21 — The output contract accepts a landing page with no license link

| Field        | Value                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                |
| Failure      | `verify-build` stops checking that `dist/index.html` links to `./licenses.html`, so a landing page without the link passes `verify:dist` and ships; the visitor cannot reach the license acknowledgements from the site home. |
| Impact       | 3 (Moderate): the license page is unreachable from the site home; adding the link and rebuilding recovers.                                                                                                                    |
| Likelihood   | 2 (Unlikely): the check is one branch in verify-build; an edit that drops it reaches it.                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                        |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                                                      |
| Red if       | A landing page that omits the `./licenses.html` link exits 0 from `pnpm verify:dist`.                                                                                                                                         |
| Mutation     | Drop the `landing.includes('./licenses.html')` failure in `verifyLandingPage` (`tools/site-build/src/verify-build.ts:92-94`), so a missing link exits 0.                                                                      |
| Verified     | read, 2026-12-30                                                                                                                                                                                                              |
| Status       | suspect                                                                                                                                                                                                                       |

**Tests**

- gate — `pnpm verify:dist` — "a landing page that omits the `./licenses.html` link"

### RISK-tool-site-build-22 — The output contract accepts an assembled site with no license page

| Field        | Value                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                            |
| Failure      | `verify-build` stops reporting a missing `dist/licenses.html`, so an assembled site without the license page passes `verify:dist` and ships; clicking the footer link opens the 404 page. |
| Impact       | 3 (Moderate): the license acknowledgements page 404s; assembling it and rebuilding recovers.                                                                                              |
| Likelihood   | 2 (Unlikely): the check is one branch in verify-build; an edit that drops it reaches it.                                                                                                  |
| Tier         | medium                                                                                                                                                                                    |
| Requirements | `REQ-tool-site-build-02`                                                                                                                                                                  |
| Red if       | An assembled site missing `dist/licenses.html` exits 0 from `pnpm verify:dist`.                                                                                                           |
| Mutation     | Drop the `dist/licenses.html is missing` failure in `verifyLandingPage` (`tools/site-build/src/verify-build.ts:89-91`), so a missing license page exits 0.                                |
| Verified     | read, 2026-12-30                                                                                                                                                                          |
| Status       | suspect                                                                                                                                                                                   |

**Tests**

- gate — `pnpm verify:dist` — "an assembled site missing `dist/licenses.html`"

### RISK-tool-site-build-23 — The output contract accepts an assembled site with no 404 page

| Field        | Value                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                              |
| Failure      | `verify-build` stops reporting a missing `dist/404.html`, so an assembled site without its 404 page passes `verify:dist` and ships; unknown paths fall through to the host's unbranded 404. |
| Impact       | 3 (Moderate): unknown paths lose the branded 404 page; assembling it and rebuilding recovers.                                                                                               |
| Likelihood   | 2 (Unlikely): the check is one branch in verify-build; an edit that drops it reaches it.                                                                                                    |
| Tier         | medium                                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                                           |
| Red if       | An assembled site missing `dist/404.html` exits 0 from `pnpm verify:dist`.                                                                                                                  |
| Mutation     | Drop the `dist/404.html is missing` failure in `verifyLandingPage` (`tools/site-build/src/verify-build.ts:86-88`), so a missing 404 page exits 0.                                           |
| Verified     | read, 2026-12-30                                                                                                                                                                            |
| Status       | suspect                                                                                                                                                                                     |

**Tests**

- gate — `pnpm verify:dist` — "an assembled site missing `dist/404.html`"

### RISK-tool-site-build-24 — The output contract accepts an assembled site with no landing page

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                 |
| Failure      | `verify-build` stops reporting a missing `dist/index.html`, so an assembled site with no landing page passes `verify:dist` and ships; the site home is absent. |
| Impact       | 3 (Moderate): the site home is absent; building it and rebuilding recovers.                                                                                    |
| Likelihood   | 2 (Unlikely): the check is one branch in verify-build; an edit that drops it reaches it.                                                                       |
| Tier         | medium                                                                                                                                                         |
| Requirements | —                                                                                                                                                              |
| Red if       | An assembled site missing `dist/index.html` exits 0 from `pnpm verify:dist`.                                                                                   |
| Mutation     | Drop the `dist/index.html is missing` failure in `verifyLandingPage` (`tools/site-build/src/verify-build.ts:79-84`), so a missing landing page exits 0.        |
| Verified     | read, 2026-12-30                                                                                                                                               |
| Status       | suspect                                                                                                                                                        |

**Tests**

- gate — `pnpm verify:dist` — "an assembled site missing `dist/index.html`"

### RISK-tool-site-build-25 — The output contract accepts a builder page that loads no bundle

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                |
| Failure      | `verify-build` stops checking that a builder's `index.html` references its JS bundle, so a page that loads no script passes `verify:dist` and ships; the builder opens blank. |
| Impact       | 3 (Moderate): the builder page opens blank; restoring the script tag and rebuilding recovers.                                                                                 |
| Likelihood   | 2 (Unlikely): the check is one branch in verify-build; an edit that drops it reaches it.                                                                                      |
| Tier         | medium                                                                                                                                                                        |
| Requirements | —                                                                                                                                                                             |
| Red if       | A builder page that does not reference its bundle exits 0 from `pnpm verify:dist`.                                                                                            |
| Mutation     | Drop the `html.includes(bundle)` failure in `verifyBuilder` (`tools/site-build/src/verify-build.ts:155-157`), so a page without the script tag exits 0.                       |
| Verified     | read, 2026-12-30                                                                                                                                                              |
| Status       | suspect                                                                                                                                                                       |

**Tests**

- gate — `pnpm verify:dist` — "a builder page that does not reference its bundle"

### RISK-tool-site-build-26 — The output contract accepts a builder page with no stylesheet

| Field        | Value                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                     |
| Failure      | `verify-build` stops checking that a builder's `index.html` references `styles.css`, so an unstyled page passes `verify:dist` and ships.                           |
| Impact       | 3 (Moderate): the page paints unstyled; restoring the stylesheet link and rebuilding recovers.                                                                     |
| Likelihood   | 2 (Unlikely): the check is one branch in verify-build; an edit that drops it reaches it.                                                                           |
| Tier         | medium                                                                                                                                                             |
| Requirements | —                                                                                                                                                                  |
| Red if       | A builder page that does not reference `styles.css` exits 0 from `pnpm verify:dist`.                                                                               |
| Mutation     | Drop the `html.includes('styles.css')` failure in `verifyBuilder` (`tools/site-build/src/verify-build.ts:158-160`), so a page without the stylesheet link exits 0. |
| Verified     | read, 2026-12-30                                                                                                                                                   |
| Status       | suspect                                                                                                                                                            |

**Tests**

- gate — `pnpm verify:dist` — "a builder page that does not reference `styles.css`"
