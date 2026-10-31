# Fonts (`src/fonts.ts`, `fonts.generated.ts`, `fonts/`)

Index and rules: `model-builders.md`.

- Static hashed woff2 files, never inlined in the bundle. **LAZY per-style injection:**
  `ensureFontFaces(keys)` adds the @font-face rules a style needs and `loadStyleFonts` calls it
  first, because Chrome eagerly fetches the `src` of EVERY rule in the document — injecting all 19
  at boot downloads all 19. The shell injects only the active style's faces, and the first render is
  gated on `loadStyleFonts` (canvas metrics).
- **Regenerate with `pnpm --filter @repo/fonts build:fonts`:** copies the latin faces from
  `@fontsource` into `src/fonts/` under content-hashed names and rewrites `src/fonts.generated.ts` —
  commit both (19 faces, ~310 KB).
- **ONE shared folder, one URL prefix:** the manifest's `url` is `../fonts/<name>.woff2`, because
  `scripts/assemble-site.mjs` drops each app's copy and ships `packages/fonts/src/fonts` once as
  `dist/fonts/`. From `/test-pyramid/` that resolves to `/fonts/`; from a lone `dist/web` at an
  origin root the `..` is clamped away and lands on `/fonts/` too, which is why `serve:web` and the
  app e2e suites keep working. `verify:dist` fails on a second copy (SHA-256) or a bundle without
  `../fonts/`. Never ship a font folder per builder. The `classic` style has `fonts: []` (system
  faces), so a page in that style requests no woff2 at all.
- `embeddedFontFaceCss()` fetches the same URLs on demand as base64 data URIs for exports (in-memory
  cache, offline-faithful SVG/PNG). The export functions are async (`buildSvgString` / `exportSvg` /
  `exportPng`, all from `@repo/ui`'s `createSheetExporter`); `measureSheet` stays sync (viewBox
  only).
- Keep the fonts OFL-licensed — they are redistributed as files.
