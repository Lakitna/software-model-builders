# Fonts (`src/fonts.ts`, `fonts.generated.ts`, `fonts/`)

Index and rules: `model-builders.md`.

- Use static hashed woff2 files, never inlined in the bundle. Inject font faces lazily per style.
  `ensureFontFaces(keys)` adds only the @font-face rules a style needs, and `loadStyleFonts` calls
  it first, because Chrome eagerly fetches the `src` of every rule in the document. The shell
  injects only the active style's faces, and the first render waits on `loadStyleFonts` for canvas
  metrics. `loadStyleFonts` catches each `document.fonts.load` rejection so the page paints the
  fallback stack, offline included. An export rejects the same face in `embeddedFontFaceCss`. Do not
  turn the catch into a throw.
- Regenerate with `pnpm --filter @repo/fonts build:fonts`. It bundles `scripts/build-font.ts` with
  `defineNodeToolBuild()` to `scripts/dist/`, then runs the bundle, which copies the latin faces
  from `@fontsource` into `src/fonts/` under content-hashed names and rewrites
  `src/fonts.generated.ts`. Commit both (19 faces, about 310 KB). `formatFace()` in
  `scripts/format-face.ts` reproduces Prettier's entry layout via `quoteTsString()`, so quote-free
  entries are `format:check`-clean without a follow-up pass. A family or url containing `'` still
  needs a Prettier pass. Keep `formatFace()` in step with `.prettierrc` and `FontFaceData`.
- One shared folder, one URL prefix. The manifest's `url` is `../fonts/<name>.woff2`, because
  `tools/dist/assemble-site.js` drops each app's copy and ships `packages/fonts/src/fonts` once as
  `dist/fonts/`. From `/test-pyramid/` that resolves to `/fonts/`. From a lone `dist/web` at an
  origin root the `..` clamps away and lands on `/fonts/` too, which is why `serve:web` and the app
  e2e suites work. `verify:dist` fails on a second copy (SHA-256) or a bundle without `../fonts/`.
  Never ship a font folder per builder. `classic` has `fonts: []`, so it fetches none.
- `embeddedFontFaceCss()` fetches the same URLs on demand as base64 data URIs for exports, with an
  in-memory cache, so exports stay offline-faithful. It rejects when a key is absent from
  `FONT_FACES`, naming the family, the weight and `src/fonts.generated.ts`, so the export panel's
  `onError` reports an unbuilt face exactly like a fetch failure instead of writing a fontless
  sheet. An empty key list still resolves to `''` for Classic. The export functions are async
  (`buildSvgString`, `exportSvg`, `exportPng`, from `createSheetExporter`); `measureSheet` stays
  sync and reads the viewBox only.
- An exported SVG has no page CSS, so a text node that names no `font-family` exports in the browser
  default serif. The canvas card inherits `body { font-family: var(--font-ui) }` (each style's
  `chromeFontUi`), so the hole is invisible on screen and only shows in a downloaded file.
  `drawLabel` (`packages/svg/src/label.ts`) sets `fontStack(role, fallback)` on its `<text>` in
  every treatment (`plain-halo`, `chip`, `plate`, `bubble`), and the box is sized by
  `textWidth(text, fontSpec(role, fallback)) + treatment.padX * 2`.
