# Fills & rendering

Index and rules: `model-builders.md`.

- Render-time `effectiveLayerFill` (exported): colorCustom > hatch (effectiveLayerPattern) > style
  pattern/gradient cycle > palette[positional] > data color. Per-layer overrides (`patternColor`,
  `gradientColors`) are optional model fields (no version bump) that TRAVEL WITH THE LAYER across
  styles (hatched layer stays hatched in Cartoon); edited via the COLOUR PICKER's fill tabs
  (`Colour` / `Pattern` / `Gradient`, plus a `Use style default` reset — the toolbar `<select>` is
  gone, 2026-10-29). Chips come from `fillChipsFor` in `@repo/styles` (the layer's own override is
  always offered even when the style lacks it). Color picker tints patterns when the layer hatches
  (patternColor), else sets solid color + colorCustom (clearing overrides). `grad:<index>` picks one
  of the style's own gradients; `grad:custom` seeds from what the shape shows. The same picker's
  alpha row writes the shape's `opacity` (it replaced the separate opacity slider in 2026-10-29);
  `presetSwatchesFor` (`@repo/styles`) supplies the picker's presets from this same fill data, so a
  preset is always a colour the style would have painted. The predefined "Gradient 1..N" cycle
  pickers and the `fillGradient` model field were REMOVED — style cycle is default-only; users
  customize via 'Custom gradient' (seeds layer.gradientColors, 2–6 validated #rrggbb, one picker per
  stop with live stop-color updates).
- Patterns AND gradients are colored per layer: `StyleFills.patterns: PatternDef[] {name, color?}`
  (draftsman = colored-pencil tin). `effectiveLayerPattern` / `effectiveLayerGradient` (both
  exported) resolve per-layer {name,color} / {stops}; fillDefs emits per-layer ids `pyr-pat-{i}` /
  `pyr-grad-{i}`.
- TWO-PASS layer rendering: pass 1 `<path class="layer-fill" pointer-events=all>` (hit target +
  tooltip; unfilled 'none' layers stay clickable), pass 2
  `<path class="layer-stroke" pointer-events=none>` (all strokes above all fills; round join+cap
  closes corner notches — no more "double line" on silhouettes), pass 3 labels. `updateGeometryLive`
  must set `d` on ALL `path[data-layer-index]` (both classes). Cursor CSS:
  `path.layer-fill.editable`.
- Jitter is SMOOTH + GLOBAL (`sketchGeometry`): band-limited noise (3 random sine harmonics) over
  each side's arc length — corners are shared jittered points between adjacent layers & their
  horizontal edges (sine envelope keeps edge endpoints exact; taper anchors apex/base). Independent
  per-layer side wobble was the cartoon "double line" root cause; structurally gone at ANY amplitude
  now. `layerShapePaths(model,style)` batches; `layerShapePath` wraps it.
- Label text: chip/plate/bubble text is `text-anchor: middle` at centerX (NOT start at chipX+padX) —
  immune to canvas-vs-SVG width drift; affects all chip styles. Chip rect stays sized
  textWidth+2\*padX.
- Text rendering: SVG `<text>` collapses newlines to spaces, so multi-line fields (notes,
  descriptor) are split via `wrapText()` in `render/labels.ts` into one `<text>` per line inside a
  `<g data-edit-field>` (group = click target). `wrapText` treats `\n` as explicit breaks, keeps
  blank lines, returns [] for ''.
