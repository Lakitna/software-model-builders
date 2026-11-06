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
  plates and rules (Jost); unicorn = per-layer candy gradients + deterministic sparkles clamped to
  `[padding, size - padding]`.
- **Every builder ships the same seven ids in the same order** — classic, draftsman, contrast, toon,
  de-stijl, unicorn, bartosz — because the storage key and `#s=` are shared, so a viewer's pick must
  resolve in every app. An app's own sheet supplies paper/ink/ramp (and its fonts); the recipe comes
  from `@repo/styles`. In `app-tam` a style also declares `outline` (an ink rule around each
  region): that rule is what lets cartoon, De Stijl and unicorn use loud fills, so the contrast
  check holds fill-vs-ground only when `outline === 0` and the fills are solid.
- **bartosz** (bartosz.nl brand) is deliberately SPARSE — "the brand only has 2-3 colours, lean into
  it": white ground with purple `#5A2CBC` ink and purple-only fills in light, night purple `#150C2E`
  with lilac fills in dark, every fill ≥3:1 on its ground (so `?validate-styles` reports zero
  findings — do not reintroduce low-contrast fills as a "deliberate exception"). Pills are
  white/lilac chips + purple text, accent `#5A2CBC` light / `#9f7bea` dark with
  `--accent-ink #1B0E3F`, flat solid fills, `layerOutline 0`, Montserrat 400/600/700.
- **Dead-selector gate:** `pnpm deadcss` (in `verify` and CI). Mechanism and baseline rules live in
  `build.md`; what matters here is that the three sheets are the only CSS (the `site/*.html` inline
  `<style>` blocks are out of scope) and that a **`chrome.css` deletion is not covered by the canvas
  baselines** — they never see the shell, so a chrome deletion still needs the full-viewport hash
  matrix.
