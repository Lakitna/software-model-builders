# Fonts (`src/fonts.ts`, `fonts.generated.ts`, `fonts/`)

Index and rules: `model-builders.md`.

- Static hashed woff2 files, never inlined in the bundle. **LAZY per-style injection:**
  `ensureFontFaces(keys)` adds the @font-face rules a style needs and `loadStyleFonts` calls it
  first, because Chrome eagerly fetches the `src` of EVERY rule in the document: injecting all 19 at
  boot downloads all 19. The shell injects only the active style's faces, and the first render is
  gated on `loadStyleFonts` (canvas metrics). **A failed load is ignored on purpose:**
  `loadStyleFonts` catches each `document.fonts.load` rejection so the page paints the fallback
  stack (offline included), while an export rejects the same face in `embeddedFontFaceCss`; do not
  turn the catch into a throw.
- **Regenerate with `pnpm --filter @repo/fonts build:fonts`:** it bundles `scripts/build-font.ts`
  with `defineNodeToolBuild()` to `scripts/dist/`, then runs the bundle, which copies the latin
  faces from `@fontsource` into `src/fonts/` under content-hashed names and rewrites
  `src/fonts.generated.ts`. Commit both (19 faces, ~310 KB). For quote-free values regeneration is
  `format:check`-clean without a follow-up Prettier pass: `formatFace()` in `scripts/format-face.ts`
  reproduces Prettier's entry layout (one line at or under `printWidth` 100 on the escaped form,
  otherwise the indented multiline object with trailing comma) via `quoteTsString()`, which escapes
  `\`, `'` and line terminators as single-quoted TS string literals. A family or url containing `'`
  emits `'O\'Reilly'`, which Prettier re-quotes to `"O'Reilly"`, so that entry still needs a
  Prettier pass (formatting follow-up); keep it in step with `.prettierrc` and `FontFaceData`.
- **ONE shared folder, one URL prefix:** the manifest's `url` is `../fonts/<name>.woff2`, because
  `tools/dist/assemble-site.js` drops each app's copy and ships `packages/fonts/src/fonts` once as
  `dist/fonts/`. From `/test-pyramid/` that resolves to `/fonts/`; from a lone `dist/web` at an
  origin root the `..` is clamped away and lands on `/fonts/` too, which is why `serve:web` and the
  app e2e suites keep working. `verify:dist` fails on a second copy (SHA-256) or a bundle without
  `../fonts/`. Never ship a font folder per builder. `classic` has `fonts: []`, so it fetches none.
- `embeddedFontFaceCss()` fetches the same URLs on demand as base64 data URIs for exports (in-memory
  cache, offline-faithful SVG/PNG). It **rejects** when a key is absent from `FONT_FACES` (naming
  the family, the weight and `src/fonts.generated.ts`), so `REQ-pkg-fonts-03` makes the export
  panel's `onError` report an unbuilt face exactly like a fetch failure instead of writing a
  fontless sheet; an empty key list still resolves to `''` (Classic). The export functions are async
  (`buildSvgString` / `exportSvg` / `exportPng`, all from `createSheetExporter`); `measureSheet`
  stays sync (viewBox only).
- **An exported SVG has no page CSS, so a text node that names no `font-family` exports in the
  browser default serif.** The canvas card inherits `body { font-family: var(--font-ui) }` (each
  style's `chromeFontUi`), so the hole is invisible on screen and only shows in a downloaded file.
  `drawLabel` (`packages/svg/src/label.ts`) sets `fontStack(role, fallback)` on its `<text>` in
  **every** treatment (`plain-halo`, and the boxed `chip`/`plate`/`bubble`), and the box is sized by
  `textWidth(text, fontSpec(role, fallback)) + treatment.padX * 2`.
