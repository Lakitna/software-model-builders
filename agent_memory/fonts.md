# Fonts (`src/fonts.ts`, `fonts.generated.ts`, `fonts/`)

Part of the builder memory set — index and working rules in `model-builders.md`. Inherited from the
`test-pyramid-builder` repo at Phase 1 (2026-10-22); see the index table for what is site-wide vs
app-specific.

- Pipeline (2026-10-08, replaced data-URI-in-bundle): static hashed woff2 files, NOT inlined in the
  JS bundle.
- LAZY per-style injection: `ensureFontFaces(keys)` adds @font-face rules (url('fonts/…woff2')) only
  for styles in use; `loadStyleFonts` calls it first. GOTCHA: Chrome eagerly fetches the src of
  EVERY @font-face rule in the document — injecting all 19 at boot downloads all 19. index.ts
  injects only the active style's faces at boot; loadFromHash is async and gates render on the
  applied style's fonts. First render is gated on loadStyleFonts (canvas metrics!).
- `embeddedFontFaceCss()` fetches the same URLs on demand → base64 data URIs for exports (in-memory
  cache, offline-faithful SVG/PNG). Export fns are async: `buildSvgString` / `exportSvg` /
  `buildPngSheet`; `measurePngSheet` stays sync (viewBox only, no fonts).
- Keep fonts OFL-licensed — they are redistributed as files.
