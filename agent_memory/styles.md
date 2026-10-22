# Style system (`src/styles/`)

Part of the builder memory set — index and working rules in `model-builders.md`. Inherited from the
`test-pyramid-builder` repo at Phase 1 (2026-10-22); see the index table for what is site-wide vs
app-specific.

- PyramidStyle contract (types.ts) + registry (index.ts, DEFAULT='classic'). Ids are public API —
  they live in shared URLs and localStorage; NEVER rename.
- STYLES = 7: classic, draftsman, contrast, toon, de-stijl, unicorn, bartosz. Removed over time:
  munch, monet, pride, sofius — old URLs/localStorage fall back to classic via `getStyle`.
- New style = one file + import + array entry in styles/index.ts + (if new typeface) @fontsource
  devDep + MANIFEST entry in scripts/build-font.mjs + `npm run build:fonts`. Verify via `#s=<id>`
  - screenshots (both themes) + `?validate-styles` console check.
- classic: colorSource 'data' — honors stored layer colors, old links unchanged.
- draftsman: hatch patterns + jitter + double frame, Patrick Hand / IBM Plex Mono.
- contrast: AAA, Atkinson Hyperlegible, validate.ts must pass 7:1/3:1.
- toon: jitter + bubble chips, Baloo 2 / Comic Neue.
- de-stijl: plates + rules, Jost.
- unicorn (file styles/unicorn.ts, const unicornStyle; old 'unicorn-barf' naming fully gone):
  per-layer candy linearGradients (fills.mode='gradient') + deterministic 50 sparkles,
  Fredoka/Quicksand, deep-plum-on-white text. Sparkles clamped to [padding, size-padding] so glitter
  never crosses the frame.
- bartosz (bartosz.nl brand): deliberately SPARSE (user: "the brand only has 2-3 colors, lean into
  it"). LIGHT: white ground, purple #5A2CBC ink everywhere (title/notes/hint/chipText), fills are
  shades of purple only `['#5a2cbc','#24124d','#7a4fd0','#3b1e78','#9b6fe0','#4a148c']` — all ≥3:1
  on white, so `?validate-styles` reports ZERO issues (the old mint bands were retired 2026-10-20;
  do not reintroduce low-contrast fills as a "deliberate exception"). Pills = white fill + 2px
  purple outline; chrome pale-lilac (#f3f0fa bg, #d5c9ec border, #6f5aa8 muted, #ece4f8 hover,
  accent #5A2CBC, danger #d81b60). DARK (approved): night purple #150C2E, bright purple/lilac fills
  `['#9f7bea','#c9b3f5','#7a52cc','#b79cf0','#e2d7fa','#8a63e0']` (≥3:1 on the ground), white pill
  chips + purple text, accent #9f7bea + --accent-ink #1B0E3F. Flat solid fills, layerOutline 0,
  separatorWidth 4, pill chips rx16/h32, Montserrat 400/600/700.
