# Style system (`src/styles/`)

Index and rules: `model-builders.md`.

- `PyramidStyle` contract (`types.ts`) + registry (`index.ts`, default `classic`). Seven styles:
  classic, draftsman, contrast, toon, de-stijl, unicorn, bartosz. **Ids are public API** — they live
  in shared URLs and localStorage, so never rename (munch, monet, pride and sofius were removed and
  their old links still open via `getStyle`).
- New style = one file + an import and array entry in `styles/index.ts` + (if a new typeface) an
  `@fontsource` devDep + a `MANIFEST` entry in `scripts/build-font.mjs` + `npm run build:fonts`.
  Verify via `#s=<id>` (screenshots in both themes) and the `?validate-styles` console check.
- Per style: classic is `colorSource: 'data'` (honours stored colours, so old links are unchanged);
  draftsman = hatches + jitter + double frame (Patrick Hand / IBM Plex Mono); contrast = AAA with
  `validate.ts` passing 7:1/3:1; toon = jitter + bubble chips (Baloo 2 / Comic Neue); de-stijl =
  plates and rules (Jost); unicorn = per-layer candy linear gradients + deterministic sparkles
  clamped to `[padding, size - padding]` so glitter never crosses the frame.
- **bartosz** (bartosz.nl brand) is deliberately SPARSE — "the brand only has 2-3 colours, lean into
  it". LIGHT: white ground, purple `#5A2CBC` ink everywhere, fills are shades of purple only
  (`#5a2cbc`, `#24124d`, `#7a4fd0`, `#3b1e78`, `#9b6fe0`, `#4a148c`), all ≥3:1 on white, so
  `?validate-styles` reports zero findings — do not reintroduce low-contrast fills as a "deliberate
  exception". DARK: night purple `#150C2E` with lilac fills (`#9f7bea`, `#c9b3f5`, `#7a52cc`,
  `#b79cf0`, `#e2d7fa`, `#8a63e0`, ≥3:1 on the ground). Pills are white/lilac chips + purple text;
  accent `#5A2CBC` light and `#9f7bea` dark (with `--accent-ink #1B0E3F`). Flat solid fills,
  `layerOutline 0`, `separatorWidth 4`, pill chips rx16/h32, Montserrat 400/600/700.
- **Dead-selector gate:** `pnpm deadcss` (in `verify` and CI). Mechanism and baseline rules live in
  `build.md`; what matters here is that the three sheets are the only CSS (the `site/*.html` inline
  `<style>` blocks are out of scope) and that a **`chrome.css` deletion is not covered by the canvas
  baselines** — they never see the shell, so a chrome deletion still needs the R12 full-viewport
  hash matrix.
