# Model, URL state & shapes

Index and rules: `model-builders.md`.

## Model & URL state

- `layers[]` (index 0 = TOP, 1..20) plus `widths[]` (length layers+1, 0..100, one entry per
  horizontal edge) — a positional silhouette. Trapezoids between edges, not always a triangle, on
  purpose.
- Boot default is `PRESETS[2]` ("Better pyramid", the owner's 5-layer one); presets reference
  `PALETTE[i]` at load time so a palette swap propagates.
- State is base64url JSON in `#p=`; style is `#s=` (omitted for classic) plus localStorage
  `model-builders:style`, precedence URL > stored > default, and the URL never overwrites the stored
  preference. Theme key: `model-builders:theme`.
- An invalid hash shows `INVALID_HASH_MESSAGE` and the default pyramid.
- **The `#p=` codec is shared by both builders:** URL-safe base64 of DEFLATE'd JSON
  (`encodeHashPayload` / `decodeHashPayload` in `@repo/builder`). Compression is a stream, so both
  are async and `Builder.encodeModel` / `decodeModel` return promises — always `await`.
- **Old links must keep opening.** The pyramid encoded base64url JSON without DEFLATE; the graph's
  pre-release format was the _explicit model shape_ (not its compact wire form), uncompressed.
  `decodeHashPayload` owns that fallback once; the graph then tells the two shapes apart by `phases`
  (strings on the wire, `{label}` objects in the model). Never add a second fallback in an app's
  `url-state.ts`.

## Shapes ('Apply shape…' select)

- `applyShape` samples `shapeProfile(shape, edge/layers)` into `widths[]` — pure data, the sides
  stay straight segments. New shape = a `SHAPES` entry + `SHAPE_LABELS` + a `shapeProfile` case
  ONLY.
- Lesson: the owner added this profile after I over-designed it (a model `curve` field plus Bezier
  sampling, rejected as "spinning wheels"). If a feature fits an existing extension point, just add
  the case.

## Naming rules

- **Every boolean name carries a prefix — properties included.** `is` / `should` / `has` / `are`, as
  `unicorn/consistent-boolean-name` accepts: `isDark`, `isTransparent`, `shouldIncludeLegend`,
  `isEditing`, `shouldDrawAttribution`, `GestureState.hasMoved`, `HashReadResult.isPresent`.
- **Never keep a second name for one boolean to satisfy the linter.** The rule flags bindings,
  parameters and boolean-returning functions, not interface properties or object keys — so an
  unprefixed property (`dark`) is legal, and pairing it with an is-prefixed binding (`isDark`) is
  exactly the dual naming to avoid. Legal is not compliant: make the property conform.
- **The only exception is wire format.** Keys serialized and read back by other builds keep their
  names: model fields inside the hash (`smooth`, `numericAxis`, `colorCustom`), style palette keys
  (`.dark` / `.light` hold colours, not booleans) and DOM properties (`hidden`, `checked`). Renaming
  those breaks shared links or stored data; renaming a localStorage settings key costs that one
  saved preference, which the guarded validators absorb.
- One name per concept: `fontSpec(style, role)` is the canvas font shorthand in both apps and in
  `@repo/svg`, `fontStack(...)` is the CSS family list — a different function, not a duplicate.
  `round2` is the only rounding helper; there is no bare `round` alias.
