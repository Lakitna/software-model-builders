# Requirements — pkg-svg

### REQ-pkg-svg-01 — A seed hash that never moves

- `hashNumbers(seeds)` is a 32-bit FNV-1a over the seed values: same seeds, same stream, on every
  platform and engine.
- It is the single implementation — an app that needs a seed imports it rather than carrying its
  own. Moving it would move every jitter and sparkle; that is why it is pinned by explicit fixtures.

### REQ-pkg-svg-02 — Deterministic noise

- `mulberry32` produces the same sequence from the same seed and a different one from a different
  seed.
- `smoothNoise` is continuous and bounded for the range the renderers sample, so a wobbling edge
  never jumps.

### REQ-pkg-svg-03 — Text metrics without a canvas

- `textWidth` measures with a canvas when one is available and falls back to `length * 8` when it is
  not (Node, or a context-less page), which is what makes wrap assertions exact in the unit tier.
- `wrapToWidth` breaks on words, never returns an empty line for non-empty text, and respects an
  explicit newline. A non-positive `maxWidth` is "no wrap": each paragraph is returned unwrapped so
  the function stays total instead of throwing or emitting one character per line.
- `fontSpec`, `round2` and `sparkleStar` are stable string/number formats: they are part of the
  exported markup, where a changed rounding is a changed file.
- `styleFontSpec` / `styleFontStack` resolve a role name against a style's own role map and its
  fallback stack, so a renderer names a role (`title`, `notes`) instead of carrying the font
  plumbing.
- `titleClearance` turns a role's size into a rotated title's baseline clearance — half its band
  plus 2 px of ink — so both builders' rotated y titles have one home instead of a copy each, and
  the callers keep their own gutter.

### REQ-pkg-svg-04 — Gradient geometry

- `gradientVector` turns an angle into the `x1/y1/x2/y2` a `linearGradient` needs, with 0 = to top,
  90 = to right, and a vector that always spans the object box at the requested direction.

### REQ-pkg-svg-05 — Markup helpers emit exportable SVG

- `svgEl` builds namespaced elements, `serializeSvg` produces a standalone document, and both are
  cross-realm safe: an element from another document (an iframe, a cloned sheet) must not be
  rejected by an `instanceof` check.
- `fillDefsElement` emits one def per fill kind and the references that point at it, so a shape's
  paint and the picker's preview agree.
- `drawLabel`, `appendFrame` and `appendSparkles` are the shared decoration; their geometry is
  supplied by the caller, never assumed.
- `drawLabel` names the role's family (`fontStack(role, fallback)`) on its `<text>` in every
  treatment — `plain-halo`, and the boxed `chip` / `plate` / `bubble` — so a label cannot export
  fontless; the box is still sized by `textWidth(text, fontSpec(role, fallback))` plus the
  treatment's `padX` on each side.
