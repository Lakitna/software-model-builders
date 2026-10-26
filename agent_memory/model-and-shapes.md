# Model, URL state & shapes

Index and rules: `model-builders.md`.

## Model & URL state

- `layers[]` (index 0 = TOP, 1..20) + `widths[]` (length layers+1, 0..100, positional silhouette;
  one entry per horizontal edge). Trapezoids between edges — not always a triangle, intentional.
- No `defaultPyramid()` anymore — boot default is `PRESETS[2]` ("Better pyramid", the user's 5-layer
  one); presets reference `PALETTE[i]` at load time so palette swaps propagate.
- Pyramid state = base64url JSON in URL hash `#p=`. Style = `#s=` param (omitted for classic) +
  localStorage `model-builders:style`; precedence URL > stored > default; URL style never overwrites
  the stored preference. Theme key: `model-builders:theme`.
- Invalid hash → notice message + default pyramid (INVALID_HASH_MESSAGE in builder.ts).
- The `#p=` codec is **shared by both builders**: `#p=` is URL-safe base64 of DEFLATE'd JSON
  (`encodeHashPayload` / `decodeHashPayload` in `@repo/builder`). Compression is a stream, so both
  codecs are async and `Builder.encodeModel` / `decodeModel` return promises — always `await`.
- **Old links must keep opening.** The pyramid encoded base64url JSON without DEFLATE; the graph
  builder had a pre-release format that was the _explicit model shape_ (not its compact wire form)
  uncompressed. `decodeHashPayload` owns that fallback once; the graph builder then tells the two
  shapes apart by `phases` (strings on the wire, `{label}` objects in the model). Never add a second
  fallback in an app's `url-state.ts`.

## Shapes ('Apply shape…' select)

- `applyShape` just samples `shapeProfile(shape, edge/layers)` into `widths[]` — pure data, sides
  stay straight segments. New shape = SHAPES entry + SHAPE_LABELS + shapeProfile case ONLY.
- Lesson: the owner added profile after I over-designed it (model `curve` field + Bezier sampling —
  rejected as "spinning wheels"). If a feature fits an existing extension point, just add the case.

## Naming rules

- **Every boolean name carries a prefix — properties included.** `is` / `should` / `has` / `are`, as
  `unicorn/consistent-boolean-name` accepts. That covers variables, parameters, function names _and_
  object-property names, so there is exactly one name per boolean:
  `{ isDark, isTransparent, shouldIncludeLegend, isEditing, shouldDrawAttribution, isTransparentBackground }`,
  `GestureState.hasMoved`, `HashReadResult.isPresent`.
- **Never keep a second name for one boolean to satisfy the linter.** Measured scope of the rule: it
  flags bindings, parameters and boolean-returning functions, but not interface properties or object
  keys. An unprefixed property (`dark`) is therefore legal — and pairing it with an is-prefixed
  binding (`isDark`) is exactly the dual naming to avoid. Legal is not the same as compliant: make
  the property conform instead.
- **The only exception is wire format.** Keys serialized and read back by other builds keep their
  names: model fields inside the URL hash (`smooth`, `numericAxis`, `colorCustom`), style palette
  keys (`.dark` / `.light` hold colours, not booleans) and DOM properties (`hidden`, `checked`).
  Renaming those breaks shared links or stored data; renaming a localStorage settings key instead
  costs that saved preference once, which the guarded validators absorb.
- One name per concept: `fontSpec(style, role)` is the canvas font shorthand in both apps and in
  `@repo/svg`; `fontStack(...)` is the CSS family list — a different function, not a duplicate.
  `round2` is the only rounding helper; there is no bare `round` alias.
