# Fills & rendering

Index and rules: `model-builders.md`.

- **The fill rule lives once** (`@repo/styles`' `fillForShape` / `patternForShape` /
  `gradientForShape`, over the `ShapeFill` contract): `colorCustom` beats a gradient, a gradient
  beats an explicit hatch, an explicit hatch beats the style's own cycle, and a style with no cycle
  means "skip the palette step", not "skip the fills". Opacity clamps once (`shapeOpacity`, 0.05–1).
- Per-shape overrides (`patternColor`, `gradientColors`, `patternScale`, `gradientAngle`, `opacity`)
  are optional model fields (no version bump) that TRAVEL WITH THE SHAPE across styles — a hatched
  layer stays hatched in Cartoon. They are edited in the picker's fill tabs; there is no toolbar
  `<select>` for fills.
- **PRECEDENCE TRAP:** a shape's own `gradientColors` must beat an **inherited** hatch, not just an
  explicit one — `patternForShape` returns `undefined` when `fillPattern` is unset and
  `gradientColors` is set, or a pattern style keeps painting its cycling hatch and the gradient
  never appears. An explicit `fillPattern` still wins over the stops.
- **WYSIWYG fill choice:** `select(value, colour)` stores the colour the picker is showing as
  `patternColor` for a pattern and as the shape's `color` for a solid; without it the tile previewed
  in the picker and the painted hatch disagree (worst in unicorn, where the picker colour is a
  gradient stop while the hatch fell back to ink).
- **Hatch density is per shape:** `patternScale`, clamped 0.5–3 by `clampPatternScale`, absent = the
  style's own. Parsers elide 1 and drop it when the fill stops being a hatch; hatch → hatch keeps
  it. `patternElement` multiplies **spacing only**, never `patternStroke`. The TILE GEOMETRY is one
  implementation (`patternTile(name, spacing, stroke)`): the painted `<path>`/`<circle>` and the
  chip mask's data URI both come from it, with floors at tile ≥ 2 and stroke ≥ 1. `PATTERN_TILE`
  (10) and `PATTERN_STROKE` (2) are shared, so a hatch reads the same in every style.
- **The legend swatch wears the curve's real paint** (`effectiveCurveFill`): a colour or
  `url(#graph-pat-<i>)` / `url(#graph-grad-<i>)` exactly as the band does. A hatched band's edge
  follows the hatch: ink where the style sets `stroke.curveOutline > 0`, otherwise the fill's colour
  (including `pattern.color`), so tinting the hatch moves the edge. `updateCurvePattern` patches the
  def and the edge during a tint (the pyramid patches `#pyr-pat-<i> path`), because `onLive()` only
  syncs the URL.
- **Gradient direction:** an `angle` in CSS degrees (0 = to top, 90 = to right). `gradientForShape`
  resolves shape → style gradient → `DEFAULT_GRADIENT_ANGLE` (135, the diagonal every gradient had
  before angles existed), so an old model renders exactly as it did; the angle becomes an
  objectBoundingBox vector through the pure `gradientVector` helper. A stored angle is elided at 135
  and dropped when the shape has no stops (2–8).
- **TWO-PASS shape rendering:** pass 1 `<path class="layer-fill" pointer-events=all>` (hit target
  and tooltip; unfilled `none` layers stay clickable), pass 2
  `<path class="layer-stroke" pointer-events=none>` (all strokes above all fills; round join+cap
  closes corner notches), pass 3 labels. `updateGeometryLive` must set `d` on ALL
  `path[data-layer-index]`, both classes. Cursor: `path.layer-fill.editable`.
- **Jitter is smooth and global** (`sketchGeometry`): band-limited noise over each side's arc
  length, with corners shared between adjacent layers and their horizontal edges (the envelope keeps
  edge endpoints exact). Independent per-layer side wobble was the cartoon "double line" root cause
  — structurally gone at ANY amplitude.
- Chip, plate and bubble text is `text-anchor: middle` at centerX (NOT `start` at chipX+padX) —
  immune to canvas-vs-SVG width drift; the chip rect stays sized `textWidth + 2·padX`.
- SVG `<text>` collapses newlines to spaces, so multi-line fields (notes, descriptor) are split by
  `wrapText()` into one `<text>` per line inside a `<g data-edit-field>` (the group is the click
  target). `wrapText` treats `\n` as explicit breaks, keeps blank lines, returns `[]` for `''`.
- Per-shape defs are id-scoped (`pyr-pat-{i}` / `pyr-grad-{i}`, `graph-pat-{i}` / `graph-grad-{i}`)
  so a live tint or stop edit patches one shape without touching the others.
