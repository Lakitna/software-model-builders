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
  of the style's own gradients; `grad:custom` seeds from what the shape shows — and it is offered in
  EVERY style (2026-10-29: no style may limit what can be authored), seeded with the shape colour
  plus a shade when the style ships none. The same picker's alpha row writes the shape's `opacity`
  (it replaced the separate opacity slider in 2026-10-29); `presetSwatchesFor` (`@repo/styles`)
  supplies the picker's presets from this same fill data, so a preset is always a colour the style
  would have painted. The predefined "Gradient 1..N" cycle pickers and the `fillGradient` model
  field were REMOVED — style cycle is default-only; users customize via 'Custom gradient' (seeds
  layer.gradientColors, 2–8, `GRADIENT_STOP_BOUNDS`). Gradients are authored **inside the popover**
  (2026-10-29): one toolbar swatch, a stop row in the Gradient tab, the editor heading names the
  stop, and each edit patches the shape's own `stop-color` live.
- PRECEDENCE TRAP (fixed 2026-10-29): a shape's own `gradientColors` must beat an **inherited**
  hatch, not just an explicit one. `patternForShape` returns `undefined` when `fillPattern` is unset
  and `gradientColors` is set — otherwise a pattern style (draftsman) keeps painting its cycling
  hatch and the gradient never appears. An explicit `fillPattern` still wins over the stops.
- WYSIWYG fill choice (2026-10-29): `ColorPickerFills.select(value, colour)` receives the colour the
  picker is showing, and a `pattern` choice stores it as `patternColor`, a `customColor` choice as
  the shape's `color`. Without that the tile previewed in the picker and the painted hatch disagreed
  (worst in unicorn, whose picker colour is a gradient stop while the hatch fell back to ink).
- HATCH DENSITY is per shape (2026-10-29): `patternScale`, a multiplier on the style's tile spacing,
  clamped 0.5–3 by `clampPatternScale` (`@repo/styles`), absent = the style's own density. Both
  parsers elide a scale of 1 and drop it when the fill stops being a hatch; switching hatch to hatch
  keeps it. `patternForShape` attaches it to the resolved `FillPattern`, and `patternElement`
  multiplies **spacing only** — never `patternStroke` — so a looser tile does not get heavier lines.
  The picker's chip masks use the same scaled spacing (`patternMask(name, fills, scale)`), so a chip
  previews the density it will paint. The TILE GEOMETRY is **one implementation** (`@repo/styles`'
  `patternTile(name, spacing, stroke)`): `patternElement` builds its `<path>` / `<circle>` from it
  and the chip mask builds its data URI from it, so they cannot diverge. The chip's mask size is the
  tile's `size`, and the two floors (tile ≥ 2, stroke ≥ 1) live there.
- ONE TILE SIZE for every style (2026-10-29): `PATTERN_TILE` (10 user units — draftsman's old value)
  and `PATTERN_STROKE` (2) in `@repo/styles`, used by the shared `RECIPES` and by each builder's own
  `classic` fills block. A hatch has to read the same in every style; per-shape density is what
  `patternScale` is for.- The LEGEND SWATCH wears the curve's real paint: `effectiveCurveFill`, not
  a stand-in hex, so it shows a colour, `url(#graph-pat-<i>)` or `url(#graph-grad-<i>)` exactly as
  the band does. The old `swatchColorFor` / `effectiveCurveSwatchColor` pair is gone (2026-10-29).-
  A HATCHED BAND'S EDGE follows the hatch (2026-10-29, graph): the top line is ink in styles that
  set `stroke.curveOutline > 0` (toon, de-stijl, draftsman, unicorn — the style's own override), and
  otherwise it takes the fill's colour, including a hatch's `pattern.color`, so tinting the hatch
  moves the edge with it. `live-updates.updateCurvePattern` patches the def and the edge during a
  tint: `onLive()` only syncs the URL, and the pyramid does the same with `#pyr-pat-<i> path`.
- Patterns AND gradients are colored per layer: `StyleFills.patterns: PatternDef[] {name, color?}`
  (draftsman = colored-pencil tin). `effectiveLayerPattern` / `effectiveLayerGradient` (both
  exported) resolve per-layer {name,color} / {stops}; fillDefs emits per-layer ids `pyr-pat-{i}` /
  `pyr-grad-{i}`.
- GRADIENT DIRECTION (2026-10-30): a gradient carries an `angle` in CSS degrees (0 = to top, 90 = to
  right). `gradientForShape` resolves shape → style gradient → `DEFAULT_GRADIENT_ANGLE` (135, the
  diagonal every gradient had before angles existed), so a stored model without the field renders
  exactly as it did. `fillDefsElement` turns the angle into an objectBoundingBox vector through the
  pure `gradientVector` helper (`packages/svg/tests/gradient.test.ts`): `d = (sin θ, −cos θ)`,
  `t = 0.5·(|sin θ| + |cos θ|)`, stretched to the corners; stops stay evenly spaced. A stored
  `gradientAngle` is elided at 135 and dropped when the shape has no stops (2–8,
  `GRADIENT_STOP_BOUNDS`).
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
