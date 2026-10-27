# @repo/svg

The domain-free SVG primitives both renderers build on. Nothing here knows about a pyramid, a graph,
or a style registry.

**Exports.** Element builders and `serializeSvg()`, text measurement (`textWidth`), `wrapToWidth`,
`fontStack`/`fontSpec`, the seeded noise helpers (`mulberry32`, `smoothNoise`), the seed hash
(`hashNumbers`, FNV-1a — one implementation, shared by both builders) and the hatch-pattern
builders.

**Invariants.** Text is measured through a 2D canvas context and falls back to `length * 8` when
there is none — that fallback is what makes the geometry unit tests exact. Jitter is seeded from the
model, so the same model always draws the same wobble: re-renders must not shimmer and exports must
match the canvas.

**Belongs elsewhere.** Layout numbers, palettes, and anything that knows what is being drawn.
