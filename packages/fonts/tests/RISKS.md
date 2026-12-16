# Risks — fonts (`fonts`)

The font manifest, the files it names, and the two paths that read them: the page loader and the
export embedder. A style's face list is app data; this file owns whether that list can be resolved.

Medium+ totals: 14 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                | Tier   | Kind   | Status   |
| ------------------- | ------ | ------ | -------- |
| `RISK-pkg-fonts-01` | high   | export | tested   |
| `RISK-pkg-fonts-02` | medium | export | tested   |
| `RISK-pkg-fonts-03` | high   | export | tested   |
| `RISK-pkg-fonts-04` | medium | export | tested   |
| `RISK-pkg-fonts-06` | low    | export | low_risk |
| `RISK-pkg-fonts-07` | medium | export | tested   |
| `RISK-pkg-fonts-08` | high   | export | tested   |
| `RISK-pkg-fonts-09` | medium | export | tested   |
| `RISK-pkg-fonts-11` | high   | export | tested   |
| `RISK-pkg-fonts-12` | medium | export | tested   |
| `RISK-pkg-fonts-13` | medium | export | tested   |
| `RISK-pkg-fonts-14` | high   | export | tested   |
| `RISK-pkg-fonts-15` | medium | export | tested   |
| `RISK-pkg-fonts-16` | medium | export | tested   |
| `RISK-pkg-fonts-17` | high   | export | tested   |

### RISK-pkg-fonts-01 — A manifest entry names a file that is not on disk

| Field        | Value                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                |
| Failure      | A `FONT_FACES` entry names a `.woff2` that is not on disk, so the page asks for a face that cannot load (it silently paints the fallback stack) and the export rejects the same face. |
| Impact       | 4 (Major): the page paints the wrong typeface without a warning and the export fails until the file is restored or the manifest regenerated.                                          |
| Likelihood   | 2 (Unlikely): `build:fonts` rebuilds the folder from scratch; a hand edit or a partial regeneration drifts the two lists.                                                             |
| Tier         | high                                                                                                                                                                                  |
| Requirements | `REQ-pkg-fonts-01`                                                                                                                                                                    |
| Red if       | A manifest entry's file name is not in `src/fonts/`.                                                                                                                                  |
| Mutation     | Rename one `.woff2` in `src/fonts/` without regenerating the manifest.                                                                                                                |
| Verified     | read, 2026-12-11                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-01 / RISK-pkg-fonts-02 font
  manifest > has a file on disk for every manifest entry"

### RISK-pkg-fonts-02 — Two manifest entries share a family and weight

| Field        | Value                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                |
| Failure      | A duplicate `family@weight` entry makes one face shadow the other, so a style loads a file other than the one its manifest entry names and a cached face is replaced. |
| Impact       | 3 (Moderate): the wrong weight or file paints; rebuilding the manifest recovers.                                                                                      |
| Likelihood   | 2 (Unlikely): the generator de-duplicates; a hand edit introduces it.                                                                                                 |
| Tier         | medium                                                                                                                                                                |
| Requirements | `REQ-pkg-fonts-01`                                                                                                                                                    |
| Red if       | Two entries produce the same `family@weight` key.                                                                                                                     |
| Mutation     | Duplicate the Atkinson Hyperlegible 400 entry in `FONT_FACES`.                                                                                                        |
| Verified     | read, 2026-12-01                                                                                                                                                      |
| Status       | tested                                                                                                                                                                |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-01 / RISK-pkg-fonts-02 font
  manifest > lists each family and weight once"

### RISK-pkg-fonts-03 — An unbundled face is embedded as a fallback

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                           |
| Failure      | `embeddedFontFaceCss` skips a `[family, weight]` that is not in `FONT_FACES`, so the export succeeds with the reader's fallback stack instead of failing loudly. |
| Impact       | 4 (Major): the downloaded file does not match the editor and the user notices on inspection; a fresh export is needed after a fix.                               |
| Likelihood   | 2 (Unlikely): needs a style to name a face the manifest lacks, which the app-side font test already rejects.                                                     |
| Tier         | high                                                                                                                                                             |
| Requirements | `REQ-pkg-fonts-03`                                                                                                                                               |
| Red if       | `embeddedFontFaceCss([['Nope', 400]])` resolves with an `@font-face` instead of rejecting.                                                                       |
| Mutation     | In `embeddedFontFaceCss`, `continue` past an unknown face instead of throwing.                                                                                   |
| Verified     | read, 2026-12-11                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-03 unbundled faces > rejects a
  named face that is not in the manifest, and leaves an empty list a no-op"

### RISK-pkg-fonts-04 — A style names a face the manifest does not carry

| Field        | Value                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                   |
| Failure      | A style's `typography.fonts` names a family/weight absent from `FONT_FACES`, so the page silently paints the fallback stack while the export path rejects the same face. |
| Impact       | 3 (Moderate): the page's type is wrong without a warning; the export fails until the face is bundled or the style is fixed.                                              |
| Likelihood   | 2 (Unlikely): needs a style seed edit; all seven shipped styles resolve today.                                                                                           |
| Tier         | medium                                                                                                                                                                   |
| Requirements | `REQ-pkg-fonts-01`, `REQ-pkg-fonts-03`                                                                                                                                   |
| Red if       | A style declares a `[family, weight]` that no manifest entry matches.                                                                                                    |
| Mutation     | Remove the Atkinson Hyperlegible 400 entry from `FONT_FACES` — the `contrast` style declares it.                                                                         |
| Verified     | read, 2026-12-11                                                                                                                                                         |
| Status       | tested                                                                                                                                                                   |

**Tests**

- unit — `apps/test-pyramid/tests/unit/fonts.test.ts` — "style fonts vs the bundled manifest >
  resolves every face a style declares"

### RISK-pkg-fonts-06 — An orphan `.woff2` sits outside the manifest

| Field        | Value                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                           |
| Failure      | A `.woff2` sits in `src/fonts/` that no `FONT_FACES` entry declares, so the assembled site ships a face no bundle ever requests. |
| Impact       | 1 (Cosmetic): every bundle references only declared `../fonts/` URLs, so the orphan file is dead payload; nothing to recover.    |
| Likelihood   | 2 (Unlikely): `build:fonts` rebuilds the folder from scratch; a hand-dropped file reaches it.                                    |
| Tier         | low                                                                                                                              |
| Requirements | `REQ-pkg-fonts-01`                                                                                                               |
| Red if       | A file in `src/fonts/` is not declared by any entry.                                                                             |
| Mutation     | Copy any `.woff2` into `src/fonts/` under a new name.                                                                            |
| Verified     | read, 2026-12-11                                                                                                                 |
| Status       | low_risk                                                                                                                         |

**Tests**

### RISK-pkg-fonts-07 — A declared face's URL no longer encodes its identity

| Field        | Value                                                                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                    |
| Failure      | A declared face's URL no longer matches `<family-slug>-latin-<weight>-<hash>.woff2` under `../fonts/`, or its slug or weight differs from its entry, so the page or export asks for the wrong file and content-based caching cannot work. |
| Impact       | 3 (Moderate): the wrong typeface paints or a face request 404s; regenerating the manifest recovers.                                                                                                                                       |
| Likelihood   | 2 (Unlikely): `build:fonts` derives the name from family, weight and the file bytes; a hand edit reaches it.                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-fonts-01`                                                                                                                                                                                                                        |
| Red if       | A declared face's URL fails the `<family-slug>-latin-<weight>-<10-hex-hash>.woff2` shape under `../fonts/`, or its slug or weight differs from the entry's family and weight.                                                             |
| Mutation     | Change one `url` in `FONT_FACES` from `../fonts/…` to `./fonts/…`.                                                                                                                                                                        |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                    |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-01 / RISK-pkg-fonts-02 font
  manifest > names every face with its family, weight and a content hash"

### RISK-pkg-fonts-08 — An empty face list stops being a no-op

| Field        | Value                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                   |
| Failure      | `embeddedFontFaceCss([])` stops being a no-op (it throws or returns a rule), so Classic exports fail loudly or gain a face they never asked for instead of exporting fontless as before. |
| Impact       | 4 (Major): Classic export is blocked, or the file gains an embedded face the style does not use; a fix plus a fresh export is needed.                                                    |
| Likelihood   | 2 (Unlikely): the no-op path is a loop over an empty list; a developer edit reaches it.                                                                                                  |
| Tier         | high                                                                                                                                                                                     |
| Requirements | `REQ-pkg-fonts-03`                                                                                                                                                                       |
| Red if       | `embeddedFontFaceCss([])` rejects or resolves with anything but `''`.                                                                                                                    |
| Mutation     | In `embeddedFontFaceCss`, throw on an empty key list (e.g., an `if (keys.length === 0) throw` guard).                                                                                    |
| Verified     | read, 2026-12-11                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                   |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-03 unbundled faces > rejects a
  named face that is not in the manifest, and leaves an empty list a no-op"

### RISK-pkg-fonts-09 — A non-Classic style declares no face at all

| Field        | Value                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                            |
| Failure      | A non-Classic style declares no face at all, so every text in that style paints the browser fallback stack — visible everywhere, with no warning. |
| Impact       | 3 (Moderate): the style's type is wrong on every canvas; editing the style seed recovers.                                                         |
| Likelihood   | 2 (Unlikely): needs a style seed edit; all seven shipped styles declare faces today.                                                              |
| Tier         | medium                                                                                                                                            |
| Requirements | —                                                                                                                                                 |
| Red if       | A non-Classic style's `typography.fonts` is empty.                                                                                                |
| Mutation     | Empty one non-Classic style's `typography.fonts` list in `apps/test-pyramid/src/styles`.                                                          |
| Verified     | read, 2026-12-11                                                                                                                                  |
| Status       | tested                                                                                                                                            |

**Tests**

- unit — `apps/test-pyramid/tests/unit/fonts.test.ts` — "style fonts vs the bundled manifest > gives
  every non-classic style at least one bundled face"

### RISK-pkg-fonts-11 — A failed font fetch embeds the error body instead of rejecting

| Field        | Value                                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                                                                                           |
| Failure      | The fetch of a bundled face returns a non-ok response (a file missing on the host) and the export embeds the error body as a `data:font/woff2` URI, so the export succeeds with a face the viewer cannot parse and paints in its fallback stack. |
| Impact       | 4 (Major): the downloaded file looks different from the editor and the user notices on inspection; a fresh export is needed after the host is fixed.                                                                                             |
| Likelihood   | 2 (Unlikely): needs the face missing on the host plus the `!response.ok` guard removed from `fontDataUri`.                                                                                                                                       |
| Tier         | high                                                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-fonts-03`                                                                                                                                                                                                                               |
| Red if       | A non-ok fetch response is embedded as a data URI instead of rejecting the export.                                                                                                                                                               |
| Mutation     | Drop the `!response.ok` throw in `fontDataUri` (`packages/fonts/src/fonts.ts:85-87`), so the error body is base64-embedded and the export resolves.                                                                                              |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                           |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-11 non-ok fetch > rejects the
  export instead of embedding a non-ok error body"

### RISK-pkg-fonts-12 — A shipped bundle stops referencing `../fonts/`

| Field        | Value                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                      |
| Failure      | A shipped bundle no longer references `../fonts/`, so every face request resolves against the builder's own directory instead of the shared `dist/fonts/` and 404s, and the page paints the fallback stack. |
| Impact       | 3 (Moderate): every style's type is wrong on the assembled site; rebuilding with the manifest regenerated recovers.                                                                                         |
| Likelihood   | 2 (Unlikely): `build:fonts` hardcodes the prefix; an edit to the generator or the bundle reaches it.                                                                                                        |
| Tier         | medium                                                                                                                                                                                                      |
| Requirements | `REQ-pkg-fonts-02`                                                                                                                                                                                          |
| Red if       | A shipped bundle does not contain `../fonts/`.                                                                                                                                                              |
| Mutation     | In `packages/fonts/scripts/build-font.ts:56` (`url:` literal in the `face` literal), change the emitted `url` prefix from `../fonts/` to `fonts/`.                                                          |
| Verified     | probe (node tmp/probe-fonts/tools/dist/verify-build.js, red "does not reference the shared ../fonts/ folder"), 2026-12-11                                                                                   |
| Status       | tested                                                                                                                                                                                                      |

**Tests**

- gate — `pnpm verify:dist` — "a bundle that does not reference ../fonts/"

### RISK-pkg-fonts-13 — A failed fetch caches its rejection for the session

| Field        | Value                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                               |
| Failure      | After one transient fetch failure, the cached rejection is never dropped, so every later export of the same face fails until the page reloads, even after the network has recovered. |
| Impact       | 3 (Moderate): export is blocked for the session; a reload recovers.                                                                                                                  |
| Likelihood   | 2 (Unlikely): needs a transient failure during one export plus the retry-clearing removed.                                                                                           |
| Tier         | medium                                                                                                                                                                               |
| Requirements | —                                                                                                                                                                                    |
| Red if       | After one failed fetch, a second export with the fetch succeeding still rejects.                                                                                                     |
| Mutation     | Remove `dataUriCache.delete(url)` from the `catch` in `fontDataUri` (`packages/fonts/src/fonts.ts:96`).                                                                              |
| Verified     | read, 2026-12-11                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                               |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-13 retry after failure >
  fetches again on a later export after a failed fetch"

### RISK-pkg-fonts-14 — A failed page load throws instead of painting the fallback

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                    |
| Failure      | `loadStyleFonts` turns a per-face load rejection into a throw, so the page boot fails offline (or on any face that fails to load) instead of painting the fallback stack. |
| Impact       | 4 (Major): offline users cannot open the page at all; nothing recovers until connectivity returns.                                                                        |
| Likelihood   | 2 (Unlikely): needs a developer to turn the documented catch into a throw (`agent_memory/fonts.md`).                                                                      |
| Tier         | high                                                                                                                                                                      |
| Requirements | —                                                                                                                                                                         |
| Red if       | A face load rejection propagates out of `loadStyleFonts`.                                                                                                                 |
| Mutation     | Rethrow from the `catch` in `loadStyleFonts` (`packages/fonts/src/fonts.ts:138-140`).                                                                                     |
| Verified     | read, 2026-12-11                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-14 failed page load > resolves
  instead of throwing when a face load rejects"

### RISK-pkg-fonts-15 — A stale content hash keeps cached users on the old face

| Field        | Value                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                                                                   |
| Failure      | A `.woff2`'s name carries a stale content hash (its bytes changed under the old name), so browsers keep serving the old cached face after an update, and the page paints an outdated typeface long after the fix ships.  |
| Impact       | 3 (Moderate): cached users keep the wrong typeface; renaming with a fresh hash recovers.                                                                                                                                 |
| Likelihood   | 2 (Unlikely): `build:fonts` hashes the file bytes; a hand edit replacing a file in place, or a generator regression, reaches it.                                                                                         |
| Tier         | medium                                                                                                                                                                                                                   |
| Requirements | `REQ-pkg-fonts-01`                                                                                                                                                                                                       |
| Red if       | A declared face's file-name hash is not the first 10 hex characters of the file's SHA-256.                                                                                                                               |
| Mutation     | In `packages/fonts/scripts/build-font.ts:53` (`hash` from `createHash`), hash a constant instead of the file bytes — `createHash('sha256').update('stale')` — so every emitted name carries a hash that matches no file. |
| Verified     | read, 2026-12-11                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                   |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-15 content hashes match file
  bytes > names every declared face with the SHA-256 prefix of its file"

### RISK-pkg-fonts-16 — The assembled site ships no font folder

| Field        | Value                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                          |
| Failure      | The assembler ships no `dist/fonts/` folder (or an empty one), so every face request on the site 404s and every page paints the fallback stack. |
| Impact       | 3 (Moderate): every style's type is wrong on the assembled site; rebuilding recovers.                                                           |
| Likelihood   | 2 (Unlikely): the assembler copies the folder once; an edit to that copy step reaches it.                                                       |
| Tier         | medium                                                                                                                                          |
| Requirements | `REQ-pkg-fonts-02`                                                                                                                              |
| Red if       | `dist/fonts/` is missing or empty.                                                                                                              |
| Mutation     | Remove the `cp` of `packages/fonts/src/fonts` in `tools/build/src/assemble-site.ts:38-44`.                                                      |
| Verified     | probe (node tmp/probe-fonts/tools/dist/verify-build.js, red "dist/fonts/ is missing"), 2026-12-11                                               |
| Status       | tested                                                                                                                                          |

**Tests**

- gate — `pnpm verify:dist` — "dist/fonts/ is missing or empty"

### RISK-pkg-fonts-17 — A manifest family or URL with a quote or backslash emits invalid TypeScript

| Field        | Value                                                                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                        |
| Failure      | `formatFace` interpolates `family` and `url` raw between single quotes, so a `MANIFEST` entry containing `'` or `\` writes a syntactically invalid or wrongly quoted `src/fonts.generated.ts` while `build:fonts` exits 0; the next typecheck or build fails. |
| Impact       | 4 (Major): the package build and every consumer of the generated manifest fail until the escaping is fixed; regenerating after the fix recovers.                                                                                                              |
| Likelihood   | 2 (Unlikely): every current family and URL is quote-free and backslash-free; a future manifest entry introduces one.                                                                                                                                          |
| Tier         | high                                                                                                                                                                                                                                                          |
| Requirements | —                                                                                                                                                                                                                                                             |
| Red if       | A face whose `family` or `url` contains a quote or backslash emits a raw character inside the single-quoted literal instead of escaped text.                                                                                                                  |
| Mutation     | In `quoteTsString` (`packages/fonts/scripts/format-face.ts`), return `'${value}'` without escaping.                                                                                                                                                           |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                        |

**Tests**

- unit — `packages/fonts/tests/unit/format-face.test.ts` — "quoteTsString > escapes apostrophes and
  backslashes"
- unit — `packages/fonts/tests/unit/format-face.test.ts` — "formatFace > escapes an apostrophe in
  family and a quote and backslash in url"
