# Model, URL state & shapes

Index and rules: `model-builders.md`.

## Model & URL state

- `layers[]` (index 0 = TOP, 1..20) plus `widths[]` (length layers+1, 0..100, one per horizontal
  edge) — a positional silhouette, trapezoids between edges rather than always a triangle, on
  purpose.
- Boot default is `PRESETS[2]` ("Better pyramid", the owner's 5-layer one); presets reference
  `PALETTE[i]` at load time so a palette swap propagates.
- State is DEFLATE'd JSON in `#p=`, style in `#s=` (omitted for classic), plus localStorage
  `model-builders:style` — precedence URL > stored > default, and the URL never overwrites the
  stored preference. An invalid hash shows `INVALID_HASH_MESSAGE` and the default model.
- **The `#p=` codec is shared:** URL-safe base64 of DEFLATE'd JSON (`encodeHashPayload` /
  `decodeHashPayload` in `@repo/builder`); compression is a stream, so both are async — always
  `await`.
- **The `#p=` decoder caps inflated output at 8 MiB.** `inflateCapped` in
  `packages/builder/src/payload.ts` reads the decompressed stream in chunks and cancels it once the
  total passes `MAX_INFLATED_BYTES`, so a small crafted link that DEFLATEs to gigabytes rejects
  instead of exhausting the tab; `decodeHashPayload` rethrows that breach rather than retrying the
  raw bytes as legacy JSON. Pinned by `RISK-pkg-builder-08` in
  `packages/builder/tests/unit/payload.test.ts`.
- **The shape fill wire vocabulary is one codec too** (`readShapeFillFields` / `shapeFillOverrides`,
  unit-tested): an absent field stays absent, one malformed field rejects the shape, and the encoder
  lower-cases colours, clamps a density and elides 1, writing a gradient direction only when stops
  exist and it is not the default. Opacity stays app-side — the pyramid elides its default, the
  graph always writes one.
- **A model colour is `#rrggbb`, either case.** `isHexColor` rejects three-digit shorthand and alpha
  suffixes (`packages/builder/src/guards.ts`, `COLOR_PATTERN`) because no writer emits them;
  `parseHex`'s `#rgb` support is the picker's input path, not a payload notation.
- **A model id is non-empty after `trim()`.** `isNonEmptyString` (`packages/builder/src/guards.ts`)
  rejects `''` and whitespace-only text as well as non-strings, which is why an empty or padded id
  from a hand-edited payload never reaches the mindsets parser; its boundary is pinned by the
  `RISK-pkg-builder-15`/`RISK-pkg-builder-16` describes in
  `packages/builder/tests/unit/guards.test.ts`.
- **Old links must keep opening.** `decodeHashPayload` owns the one _encoding_ fallback: compressed
  DEFLATE first, then the pre-DEFLATE base64url form. A pre-release _shape_ belongs to the app
  codec: the graph's `model/wire.ts` tells the compact wire from the explicit model by `phases`
  (strings on the wire, `{label}` in the model) and maps each to `parseModel`. The encoding fallback
  lives only in `decodeHashPayload`; an app codec owns only its payload shape.

## Shapes ('Apply shape…' select)

- `applyShape` samples `shapeProfile(shape, edge/layers)` into `widths[]` — pure data, sides stay
  straight segments. New shape = a `SHAPES` entry + `SHAPE_LABELS` + a `shapeProfile` case, plus a
  sample in `tests/unit/model.test.ts` (`shaped('hourglass')`), the label in
  `tests/e2e/toolbar.spec.ts`'s shape list, whose option assertion pins all eight labels in order,
  and the name in `REQ-app-pyr-02`'s `Apply shape…` list (`tests/REQUIREMENTS.md`) — leave one and
  it drifts.

## Naming rules

- **Every boolean name starts with a prefix — properties included** (`is`/`should`/`has`/`are`, as
  `unicorn/consistent-boolean-name` accepts), and the interface property conforms too: `isDark`,
  `shouldIncludeLegend`, `GestureState.hasMoved`.
- **The only exception is wire format:** keys serialized and read back by other builds keep their
  names (hash fields such as `smooth`/`numericAxis`/`colorCustom`, palette `.dark`/`.light`, DOM
  `hidden`/`checked`). Renaming a localStorage key costs one saved preference.
- One name per concept: `fontSpec(style, role)` is the canvas shorthand, `fontStack(...)` the CSS
  family list; `round2` is the only rounding helper.
