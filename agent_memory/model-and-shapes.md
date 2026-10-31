# Model, URL state & shapes

Index and rules: `model-builders.md`.

## Model & URL state

- `layers[]` (index 0 = TOP, 1..20) plus `widths[]` (length layers+1, 0..100, one entry per
  horizontal edge) — a positional silhouette. Trapezoids between edges, not always a triangle, on
  purpose.
- Boot default is `PRESETS[2]` ("Better pyramid", the owner's 5-layer one); presets reference
  `PALETTE[i]` at load time so a palette swap propagates.
- State is base64url JSON in `#p=`, style is `#s=` (omitted for classic), plus localStorage
  `model-builders:style` — precedence URL > stored > default, and the URL never overwrites the
  stored preference. Theme key: `model-builders:theme`. An invalid hash shows `INVALID_HASH_MESSAGE`
  and the default model.
- **The `#p=` codec is shared by both builders:** URL-safe base64 of DEFLATE'd JSON
  (`encodeHashPayload` / `decodeHashPayload` in `@repo/builder`). Compression is a stream, so both
  are async — always `await`.
- **The shape fill wire vocabulary is one codec too** (`@repo/builder`'s `readShapeFillFields` /
  `shapeFillOverrides`, unit-tested): an absent field stays absent, one malformed field rejects the
  shape, and the encoder lower-cases colours, clamps a density and elides 1, and writes a gradient
  direction only when stops exist and it is not the default. Opacity stays app-side — the pyramid
  elides its default, the graph always writes one.
- **Old links must keep opening.** The pyramid encoded base64url JSON without DEFLATE; the graph's
  pre-release format was the _explicit model shape_. `decodeHashPayload` owns that fallback once,
  and the graph tells the two shapes apart by `phases` (strings on the wire, `{label}` objects in
  the model). Never add a second fallback in an app's `url-state.ts`.

## Shapes ('Apply shape…' select)

- `applyShape` samples `shapeProfile(shape, edge/layers)` into `widths[]` — pure data; the sides
  stay straight segments. New shape = a `SHAPES` entry + `SHAPE_LABELS` + a `shapeProfile` case
  ONLY.
- Lesson: I once over-designed this (a model `curve` field plus Bezier sampling) and the owner added
  the profile instead. **If a feature fits an existing extension point, just add the case.**

## Naming rules

- **Every boolean name carries a prefix — properties included.** `is` / `should` / `has` / `are`, as
  `unicorn/consistent-boolean-name` accepts: `isDark`, `isTransparent`, `shouldIncludeLegend`,
  `GestureState.hasMoved`. Make the property conform too — an unprefixed interface property is
  merely legal, and pairing it with an is-prefixed binding is the dual naming to avoid.
- **The only exception is wire format:** keys serialized and read back by other builds keep their
  names (model fields inside the hash such as `smooth`/`numericAxis`/`colorCustom`, style palette
  keys where `.dark`/`.light` hold colours, DOM properties `hidden`/`checked`). Renaming a
  localStorage key costs one saved preference, which the guarded validators absorb.
- One name per concept: `fontSpec(style, role)` is the canvas font shorthand, `fontStack(...)` the
  CSS family list; `round2` is the only rounding helper (no bare `round` alias).
