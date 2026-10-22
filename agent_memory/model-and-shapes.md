# Model, URL state & shapes

Part of the builder memory set — index and working rules in `model-builders.md`. Inherited from the
`test-pyramid-builder` repo at Phase 1 (2026-10-22); see the index table for what is site-wide vs
app-specific.

## Model & URL state

- `layers[]` (index 0 = TOP, 1..20) + `widths[]` (length layers+1, 0..100, positional silhouette;
  one entry per horizontal edge). Trapezoids between edges — not always a triangle, intentional.
- No `defaultPyramid()` anymore — boot default is `PRESETS[2]` ("Better pyramid", the user's 5-layer
  one); presets reference `PALETTE[i]` at load time so palette swaps propagate.
- Pyramid state = base64url JSON in URL hash `#p=`. Style = `#s=` param (omitted for classic) +
  localStorage `'test-pyramid-style'`; precedence URL > stored > default; URL style never overwrites
  stored pref. Theme key: `'test-pyramid-theme'`. NO legacy key migration (user: "no need to support
  backwards compatibility, keep it simple").
- Invalid hash → notice message + default pyramid (INVALID_HASH_MESSAGE in index.ts).

## Shapes ('Apply shape…' select)

- `applyShape` just samples `shapeProfile(shape, edge/layers)` into `widths[]` — pure data, sides
  stay straight segments. New shape = SHAPES entry + SHAPE_LABELS + shapeProfile case ONLY.
- 2026-10-08 lesson: user added 'eiffel-tower' (profile `t*t`, concave) THEMSELVES as a one-line
  profile after I over-designed it (model `curve` field + Bezier sampling — rejected as "spinning
  wheels"). If a feature fits an existing extension point, just add the case.
