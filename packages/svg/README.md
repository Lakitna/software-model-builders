# @repo/svg

The domain-free SVG primitives every renderer builds on. Nothing here knows about a pyramid, a
graph, or a style registry.

**Exports.** Element builders and `serializeSvg()`, text measurement (`textWidth`), `wrapToWidth`,
`fontStack`/`fontSpec`, the seeded noise helpers (`mulberry32`, `smoothNoise`), the seed hash
(`hashNumbers`, FNV-1a — one implementation, shared by both builders) and the hatch-pattern
builders.

**Invariants.** Text is measured through a 2D canvas context and falls back to `length * 8` when
there is none — that fallback is what makes the geometry unit tests exact. Jitter is seeded from the
model, so the same model always draws the same wobble: re-renders must not shimmer and exports must
match the canvas.

**Style typography is resolved here.** `styleFontSpec` / `styleFontStack` take a style's role map
and fallback stack and return the `font` shorthand / `font-family` for a named role, so a renderer
names a role (`title`, `curveLabel`) instead of carrying the font plumbing. They live here, not in
`@repo/styles`, because `styles` must not import `svg`; the role map is generic, so any builder's
roles work.

**Belongs elsewhere.** Layout numbers, palettes, and anything that knows what is being drawn.
