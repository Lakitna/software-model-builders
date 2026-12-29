# Fills and rendering

Index: `index.md`; rules: `process.md`, `model-builders.md`.

- Define the fill rule once in `@repo/styles` (`fillForShape`, `patternForShape`, `gradientForShape`
  over `ShapeFill`). Precedence is `colorCustom` over a gradient, a gradient over an explicit hatch,
  and an explicit hatch over the style's own cycle. A style with no cycle skips the palette step,
  not the fills. Opacity bounds are one pair (`MIN_OPACITY` 0.05, `MAX_OPACITY` 1), and a stored or
  foreign value clamps on read by `shapeOpacity`. Ramp arithmetic lives in `core/fill-gradient.ts`;
  `core/fills.ts` re-exports it, so no importer names that module.
- Per-shape overrides (`patternColor`, `gradientColors`, `patternScale`, `gradientAngle`, `opacity`)
  are optional model fields with no version bump. They travel with the shape across styles and are
  edited in the picker's fill tabs, never by a toolbar `<select>`.
- PRECEDENCE TRAP: a shape's own `gradientColors` must beat an inherited hatch, not only an explicit
  one. `patternForShape` returns `undefined` when `fillPattern` is unset and `gradientColors` is
  set; otherwise a pattern style keeps painting its cycling hatch. An explicit `fillPattern` still
  wins over the stops.
- WYSIWYG fill choice: `select(value, colour)` stores the colour the picker is showing as
  `patternColor` for a pattern and as the shape's `color` for a solid. Otherwise the previewed tile
  and the painted hatch disagree, worst in unicorn where the picker colour is a gradient stop.
- Hatch density is per shape (`patternScale`, clamped between 0.5 and 3, absent uses the style's
  own; parsers elide 1 and drop it when the fill stops being a hatch). `patternElement` multiplies
  spacing only. `patternTile(name, spacing, stroke)` is the one tile geometry behind both the
  painted path and the chip mask, with tile at least 2 and stroke at least 1 (`PATTERN_TILE` 10,
  `PATTERN_STROKE` 2).
- The legend swatch uses the curve's real paint (`effectiveCurveFill`). A hatched band's edge
  follows the hatch: ink where `stroke.curveOutline > 0`, else the fill's colour, so a tint must
  patch the def and the edge (`updateCurvePattern`; the pyramid patches `#pyr-pat-<i> path`),
  because `onLive()` only syncs the URL. Defs are id-scoped per shape (`pyr-pat-{i}`,
  `pyr-grad-{i}`, `graph-pat-{i}`, `graph-grad-{i}`) so one shape can be patched alone.
- Gradient direction is `angle` in CSS degrees (0 points to top, 90 to right), resolved shape, then
  style, then `DEFAULT_GRADIENT_ANGLE` (135, so an old model renders as before), and turned into an
  objectBoundingBox vector by the pure `gradientVector`. It is elided at 135 and dropped with no
  stops.
- TWO-PASS shape rendering: pass 1 emits `<path class="layer-fill" pointer-events=all>` as the hit
  target and tooltip, so unfilled `none` layers stay clickable. Pass 2 emits
  `<path class="layer-stroke" pointer-events=none>` so every stroke paints above every fill, with
  round join and cap to close corner notches. Pass 3 draws labels. `updateGeometryLive` must set `d`
  on all `path[data-layer-index]` in both classes.
- Jitter is smooth and global (`sketchGeometry`): band-limited noise over each side's arc length,
  with corners shared between adjacent layers and their horizontal edges.
- Chip, plate and bubble text uses `text-anchor: middle` at centerX so it is immune to canvas versus
  SVG width drift, and the chip rect is sized `textWidth + 2·padX`. SVG `<text>` collapses newlines,
  so `wrapText()` splits multi-line fields into one `<text>` per line inside a `<g data-edit-field>`
  click target. It treats `\n` as an explicit break, keeps blank lines, and returns `[]` for `''`.
