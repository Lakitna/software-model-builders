# Risks — fonts (`fonts`)

The font manifest, the files it names, and the two paths that read them: the page loader and the
export embedder. A style's face list is app data; this file owns whether that list can be resolved.

Medium+ totals: 5 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                | Tier   | Kind   | Status |
| ------------------- | ------ | ------ | ------ |
| `RISK-pkg-fonts-01` | high   | export | tested |
| `RISK-pkg-fonts-02` | medium | export | tested |
| `RISK-pkg-fonts-03` | medium | export | tested |
| `RISK-pkg-fonts-04` | medium | export | tested |
| `RISK-pkg-fonts-05` | medium | export | tested |

### RISK-pkg-fonts-01 — The manifest and the font files drift

| Field        | Value                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                              |
| Failure      | A `FONT_FACES` entry names a file that is not on disk, an orphan `.woff2` sits outside the manifest, or a file name no longer encodes its family/weight/hash, so a page or export asks for a face that cannot load. |
| Impact       | 4 (Major): the page silently paints a fallback and an export rejects, so the exported file is either wrong or blocked; a rebuild with the right files is needed.                                                    |
| Likelihood   | 2 (Unlikely): a generation or hand-edit step drifts the two lists; the generator is the normal path.                                                                                                                |
| Tier         | high                                                                                                                                                                                                                |
| Requirements | `REQ-pkg-fonts-01`                                                                                                                                                                                                  |
| Red if       | A manifest entry has no matching file, a file is not declared, or a declared name's slug/weight/hash does not match its family, weight and URL.                                                                     |
| Mutation     | Rename one `.woff2` in `src/fonts/` without regenerating the manifest.                                                                                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                              |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-01 / RISK-pkg-fonts-02 font
  manifest > has a file on disk for every manifest entry"
- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-01 / RISK-pkg-fonts-02 font
  manifest > has no orphan font files"
- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-01 / RISK-pkg-fonts-02 font
  manifest > names every face with its family, weight and a content hash"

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

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                                     |
| Failure      | `embeddedFontFaceCss` skips a `[family, weight]` that is not in `FONT_FACES`, or embeds a broken `src`, so the export succeeds with the reader's fallback stack instead of failing loudly. |
| Impact       | 4 (Major): the downloaded file does not match the editor and the user notices on inspection; a fresh export is needed after a fix.                                                         |
| Likelihood   | 2 (Unlikely): needs a style to name a face the manifest lacks, which the app-side font test already rejects.                                                                               |
| Tier         | medium                                                                                                                                                                                     |
| Requirements | `REQ-pkg-fonts-03`                                                                                                                                                                         |
| Red if       | `embeddedFontFaceCss([['Nope', 400]])` resolves with an `@font-face` instead of rejecting, or an empty list does not stay a no-op.                                                         |
| Mutation     | In `embeddedFontFaceCss`, `continue` past an unknown face instead of throwing.                                                                                                             |
| Verified     | read, 2026-12-01                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                     |

**Tests**

- unit — `packages/fonts/tests/unit/fonts.test.ts` — "RISK-pkg-fonts-03 unbundled faces > rejects a
  named face that is not in the manifest, and leaves an empty list a no-op"

### RISK-pkg-fonts-04 — A style names a face the manifest does not carry

| Field        | Value                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                   |
| Failure      | A style's `typography.fonts` names a family/weight absent from `FONT_FACES`, so the page silently paints the fallback stack while the export path rejects the same face. |
| Impact       | 3 (Moderate): the page's type is wrong without a warning; the export fails until the face is bundled or removed.                                                         |
| Likelihood   | 2 (Unlikely): needs a style seed edit; all seven shipped styles resolve today.                                                                                           |
| Tier         | medium                                                                                                                                                                   |
| Requirements | `REQ-pkg-fonts-01`, `REQ-pkg-fonts-03`                                                                                                                                   |
| Red if       | A style declares a `[family, weight]` that no manifest entry matches, or a non-Classic style declares no face at all.                                                    |
| Mutation     | Remove Atkinson Hyperlegible 400 from `FONT_FACES`.                                                                                                                      |
| Verified     | read, 2026-12-01                                                                                                                                                         |
| Status       | tested                                                                                                                                                                   |

**Tests**

- unit — `apps/test-pyramid/tests/unit/fonts.test.ts` — "style fonts vs the bundled manifest >
  resolves every face a style declares"
- unit — `apps/test-pyramid/tests/unit/fonts.test.ts` — "style fonts vs the bundled manifest > gives
  every non-classic style at least one bundled face"

### RISK-pkg-fonts-05 — The assembled site ships a face twice or points outside `../fonts/`

| Field        | Value                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                                                   |
| Failure      | The assembler leaves a per-app font copy in `dist/<app>/` beside the shared `dist/fonts/`, or a bundle asks for a face outside `../fonts/`; a cached face is refetched under a second path, or a page asks for a file that 404s and paints the fallback. |
| Impact       | 3 (Moderate): the page fetches a face twice or paints the fallback stack; rebuilding the site recovers.                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): the assembler is the normal path; only an edit to its copy filter or the manifest URL reaches it.                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                   |
| Requirements | `REQ-pkg-fonts-02`                                                                                                                                                                                                                                       |
| Red if       | `dist/fonts/` holds two files with the same SHA-256, a non-`.woff2` file sits under `dist/fonts/`, a per-app folder sits under `dist/<app>/` beside the shared set, or a bundle does not reference `../fonts/`.                                          |
| Mutation     | Remove the `fonts` filter in `assemble-site.mjs:49`, so each app's copy lands at `dist/<app>/fonts/`; `verifyBuilder()` rejects the per-app folder.                                                                                                      |
| Verified     | probe (node scripts/verify-build.mjs on a ./tmp copy, red), 2026-12-03                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                   |

**Tests**

- gate — `pnpm verify:dist` — "a duplicate face hash, a non-woff2 file under dist/fonts/, or a
  bundle that does not reference ../fonts/"
