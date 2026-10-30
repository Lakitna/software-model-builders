# Requirements → test traceability

What `@repo/fonts` promises: the faces an app can embed, the files that carry them, and the rule
that the two lists never drift. A drifted manifest does not fail loudly — exports silently fall back
to a different typeface, which no visual review can distinguish from a font that "looks different
today".

**Tiers.**

| Tier | Tool                    | Location       | Encodes                                          |
| ---- | ----------------------- | -------------- | ------------------------------------------------ |
| Unit | vitest (`node`)         | `tests/unit/`  | The manifest↔disk contract, as filesystem facts. |
| —    | `pnpm verify:dist`      | `scripts/`     | The assembled site ships each face exactly once. |
| —    | the apps' export suites | their own apps | SVG export really embeds the faces it claims to. |

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — The manifest and the font files agree

- Every entry in `FONT_FACES` names its family, weight and a content hash, and the file name encodes
  those: `<family-slug>-latin-<weight>-<hash>.woff2`.
- Every entry has a file on disk, and there are no orphan files in `src/fonts/`.
- Each `family@weight` pair appears once — no duplicate entry can shadow another.
- URLs are relative to the assembled site root (`../fonts/<file>.woff2`), so the same manifest works
  for an export produced from any page depth.

### REQ-02 — The site ships each face once

- The assembled site copies the faces to a single `dist/fonts/` and filters the per-app copies out
  of the served bundle: one file per face, so a cached face is never refetched under a second path.
- The build fails on a duplicate content hash or on a bundle whose CSS still points outside
  `../fonts/`.

## Traceability

| REQ | Suite                      | Representative tests                                                                                                                                                             |
| --- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | `tests/unit/fonts.test.ts` | `names every face with its family, weight and a content hash` · `has a file on disk for every manifest entry` · `has no orphan font files` · `lists each family and weight once` |
| 02  | `scripts/verify-build.mjs` | duplicate-hash and absolute-URL checks (run by `pnpm verify:dist`)                                                                                                               |

Which style uses which faces is app domain, not this package's: it stays in each app's
`tests/unit/fonts.test.ts`.
