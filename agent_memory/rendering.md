# Fills & rendering

Index and rules: `model-builders.md`.

- **The fill rule is defined once** (`@repo/styles`: `fillForShape` / `patternForShape` /
  `gradientForShape` over `ShapeFill`): `colorCustom` beats a gradient, a gradient beats an explicit
  hatch, an explicit hatch beats the style's own cycle; a style with no cycle means "skip the
  palette step", not "skip the fills". Opacity's bounds are one pair (`MIN_OPACITY` 0.05,
  `MAX_OPACITY` 1, applied by `clampOpacity`); `shapeOpacity` reads a shape's stored value or the
  builder's fallback, clamped by that same `clampOpacity`. The ramp arithmetic is its own module —
  `core/fill-gradient.ts` holds `FillGradient`, `DEFAULT_GRADIENT_ANGLE`, the stop bounds,
  `normalizeGradientAngle`, `insertGradientStop`, `removeGradientStop` and the private
  `midChannel`/`mixHex`; `core/fills.ts` imports `normalizeGradientAngle`, imports the
  `FillGradient` type and re-exports every moved name, so no importer or `index.ts` changed.
- Per-shape overrides (`patternColor`, `gradientColors`, `patternScale`, `gradientAngle`, `opacity`)
  are optional model fields (no version bump) that travel WITH the shape across styles; they are
  edited in the picker's fill tabs, never by a toolbar `<select>`.
- **PRECEDENCE TRAP:** a shape's own `gradientColors` must beat an **inherited** hatch, not just an
  explicit one — `patternForShape` returns `undefined` when `fillPattern` is unset and
  `gradientColors` is set, or a pattern style keeps painting its cycling hatch. An explicit
  `fillPattern` still wins over the stops.
- **WYSIWYG fill choice:** `select(value, colour)` stores the colour the picker is showing as
  `patternColor` for a pattern and as the shape's `color` for a solid, or the previewed tile and the
  painted hatch disagree (worst in unicorn, where the picker colour is a gradient stop).
- **Hatch density is per shape** (`patternScale`, clamped 0.5–3, absent = the style's own; parsers
  elide 1 and drop it when the fill stops being a hatch). `patternElement` multiplies spacing only,
  and `patternTile(name, spacing, stroke)` is the ONE tile geometry behind both the painted path and
  the chip mask (floors: tile ≥ 2, stroke ≥ 1; `PATTERN_TILE` 10, `PATTERN_STROKE` 2).
- **The legend swatch uses the curve's real paint** (`effectiveCurveFill`), and a hatched band's
  edge follows the hatch — ink where `stroke.curveOutline > 0`, else the fill's colour — so a tint
  must patch the def AND the edge (`updateCurvePattern`; the pyramid patches `#pyr-pat-<i> path`),
  because `onLive()` only syncs the URL. Defs are id-scoped per shape (`pyr-pat-{i}`/`pyr-grad-{i}`,
  `graph-pat-{i}`/`graph-grad-{i}`) so one shape can be patched alone.
- **Gradient direction** is `angle` in CSS degrees (0 = to top, 90 = to right), resolved shape →
  style → `DEFAULT_GRADIENT_ANGLE` (135, so an old model renders exactly as before) and turned into
  an objectBoundingBox vector by the pure `gradientVector`. Elided at 135, dropped with no stops.
- **TWO-PASS shape rendering:** pass 1 `<path class="layer-fill" pointer-events=all>` (hit target
  and tooltip; unfilled `none` layers stay clickable), pass 2
  `<path class="layer-stroke" pointer-events=none>` (every stroke above every fill; round join+cap
  closes corner notches), pass 3 labels. `updateGeometryLive` must set `d` on ALL
  `path[data-layer-index]`, both classes.
- **Jitter is smooth and global** (`sketchGeometry`): band-limited noise over each side's arc
  length, corners shared between adjacent layers and their horizontal edges.
- Chip/plate/bubble text is `text-anchor: middle` at centerX (immune to canvas-vs-SVG width drift),
  with the chip rect sized `textWidth + 2·padX`. SVG `<text>` collapses newlines, so `wrapText()`
  splits multi-line fields into one `<text>` per line inside a `<g data-edit-field>` (the click
  target); it treats `\n` as an explicit break, keeps blank lines, returns `[]` for `''`.
