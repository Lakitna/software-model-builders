# Fonts (`src/fonts.ts`, `fonts.generated.ts`, `fonts/`)

Index and rules: `model-builders.md`.

- Pipeline: static hashed woff2 files, not inlined in the JS bundle.
- LAZY per-style injection: `ensureFontFaces(keys)` adds @font-face rules (url('../fonts/…woff2'))
  only for styles in use; `loadStyleFonts` calls it first. GOTCHA: Chrome eagerly fetches the src of
  EVERY @font-face rule in the document — injecting all 19 at boot downloads all 19. The shell
  (`@repo/ui` `createBuilderApp`) injects only the active style's faces at boot; `loadFromHash` is
  async and gates render on the applied style's fonts. First render is gated on loadStyleFonts
  (canvas metrics!).
- ONE shared folder, one URL prefix: the manifest's `url` is `../fonts/<name>.woff2`, because
  `scripts/assemble-site.mjs` drops each app's copy and ships `packages/fonts/src/fonts` once as
  `dist/fonts/`. From `/test-pyramid/` that is `/fonts/`; from a lone `dist/web` served at an origin
  root the `..` is clamped away and it is `/fonts/` too, which is why `serve:web` and the app e2e
  suites keep working. `verify:dist` fails on a second copy (SHA-256) or a bundle without
  `../fonts/`. Never ship a font folder per builder again. NOTE: the `classic` style has `fonts: []`
  (system faces), so a page in that style requests no woff2 at all.
- `embeddedFontFaceCss()` fetches the same URLs on demand → base64 data URIs for exports (in-memory
  cache, offline-faithful SVG/PNG). Export fns are async: `buildSvgString` / `exportSvg` /
  `exportPng`; `measureSheet` stays sync (viewBox only, no fonts). All of them come from
  `@repo/ui`'s `createSheetExporter`.
- Keep fonts OFL-licensed — they are redistributed as files.
