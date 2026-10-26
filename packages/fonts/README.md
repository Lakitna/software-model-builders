# @repo/fonts

The bundled woff2 pipeline: `@fontsource` files are hashed into this package at build time, so the
apps never fetch a font at runtime.

**Exports.** `FONT_FACES` (the generated manifest), `ensureFontFaces()` (inject `@font-face` rules
for the faces a style needs), `loadStyleFonts()` (await them before the first paint) and
`embeddedFontFaceCss()` (data-URI CSS for standalone SVG/PNG exports).

**Invariants.** First paint waits for the style's fonts: layout measures text with canvas metrics,
so painting early draws the wrong layout. `src/fonts.generated.ts` is produced by
`scripts/build-font.mjs` — never edit it by hand. Filenames embed a content hash, which is what lets
the host cache them immutably. Manifest URLs are `../fonts/<name>.woff2`: the site ships this
package's `src/fonts/` once, as `dist/fonts/`, and every builder points at that single copy.

**Belongs elsewhere.** Which fonts a style wants: that is style data, owned by each app's registry.
