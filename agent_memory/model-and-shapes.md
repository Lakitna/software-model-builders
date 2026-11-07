# Model, URL state & shapes

Index and rules: `model-builders.md`.

## Model & URL state

- `layers[]` (index 0 = TOP, 1..20) plus `widths[]` (length layers+1, 0..100, one per horizontal
  edge) — a positional silhouette, trapezoids between edges rather than always a triangle, on
  purpose.
- Boot default is `PRESETS[2]` ("Better pyramid", the owner's 5-layer one); presets reference
  `PALETTE[i]` at load time so a palette swap propagates.
- State is base64url JSON in `#p=`, style in `#s=` (omitted for classic), plus localStorage
  `model-builders:style` — precedence URL > stored > default, and the URL never overwrites the
  stored preference. An invalid hash shows `INVALID_HASH_MESSAGE` and the default model.
- **The `#p=` codec is shared:** URL-safe base64 of DEFLATE'd JSON (`encodeHashPayload` /
  `decodeHashPayload` in `@repo/builder`); compression is a stream, so both are async — always
  `await`.
- **The shape fill wire vocabulary is one codec too** (`readShapeFillFields` / `shapeFillOverrides`,
  unit-tested): an absent field stays absent, one malformed field rejects the shape, and the encoder
  lower-cases colours, clamps a density and elides 1, writing a gradient direction only when stops
  exist and it is not the default. Opacity stays app-side — the pyramid elides its default, the
  graph always writes one.
- **Old links must keep opening.** The pyramid's pre-DEFLATE base64url and the graph's pre-release
  _explicit model shape_ are both handled inside `decodeHashPayload` (the graph tells them apart by
  `phases`: strings on the wire, `{label}` in the model). Never add a second fallback in an app's
  `url-state.ts`.

## Shapes ('Apply shape…' select)

- `applyShape` samples `shapeProfile(shape, edge/layers)` into `widths[]` — pure data, sides stay
  straight segments. New shape = a `SHAPES` entry + `SHAPE_LABELS` + a `shapeProfile` case, plus a
  sample in `tests/unit/model.test.ts` (`shaped('hourglass')`) and the label in
  `tests/e2e/toolbar.spec.ts`'s shape list; the unit test pins `SHAPES.length`.
- **If a feature fits an existing extension point, just add the case.** I once built a model `curve`
  field plus Bezier sampling; the owner added the profile instead.

## Naming rules

- **Every boolean name carries a prefix — properties included** (`is`/`should`/`has`/`are`, as
  `unicorn/consistent-boolean-name` accepts), and the interface property conforms too: `isDark`,
  `shouldIncludeLegend`, `GestureState.hasMoved`.
- **The only exception is wire format:** keys serialized and read back by other builds keep their
  names (hash fields such as `smooth`/`numericAxis`/`colorCustom`, palette `.dark`/`.light`, DOM
  `hidden`/`checked`). Renaming a localStorage key costs one saved preference.
- One name per concept: `fontSpec(style, role)` is the canvas shorthand, `fontStack(...)` the CSS
  family list; `round2` is the only rounding helper.
