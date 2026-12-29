# Model, URL state and shapes

Index: `index.md`; rules: `process.md`, `model-builders.md`.

## Model and URL state

- `layers[]` (index 0 is the top layer, then 1 to 20) plus `widths[]` (length layers + 1, values 0
  to 100, one per horizontal edge) form a positional silhouette of trapezoids between edges, not
  always a triangle. That is deliberate.
- The boot default is `PRESETS[2]`. Presets reference `PALETTE[i]` at load time so a palette swap
  propagates.
- State lives in `#p=` as DEFLATE'd JSON and the style in `#s=` (omitted for classic), plus
  localStorage `model-builders:style`. Precedence is URL, then stored, then default, and the URL
  never overwrites the stored preference. An invalid hash shows `INVALID_HASH_MESSAGE` and the
  default model.
- The `#p=` codec is shared. It is URL-safe base64 of DEFLATE'd JSON (`encodeHashPayload` and
  `decodeHashPayload` in `@repo/builder`). Compression is a stream, so both are async; always
  `await` them.
- The `#p=` decoder caps inflated output at 8 MiB. `inflateCapped` in
  `packages/builder/src/payload.ts` reads the decompressed stream in chunks and cancels it once the
  total passes `MAX_INFLATED_BYTES`, so a crafted link rejects instead of exhausting the tab.
  `decodeHashPayload` rethrows that breach rather than retrying raw bytes as legacy JSON.
- The shape fill wire vocabulary is one codec too (`readShapeFillFields`, `shapeFillOverrides`),
  used by the pyramid, the graph and the mindsets. An absent field stays absent, one malformed field
  rejects the shape, and the encoder lower-cases colours, clamps a density and elides 1, writing a
  gradient direction only when stops exist and it is not the default. Opacity stays app-side: the
  pyramid elides its default, the graph always writes one, and the mindsets stores one only when
  present.
- A model colour is `#rrggbb` in either case. `isHexColor` rejects three-digit shorthand and alpha
  suffixes (`packages/builder/src/guards.ts`, `COLOR_PATTERN`) because no writer emits them.
  `parseHex`'s `#rgb` support is the picker's input path, not a payload notation.
- A model id is non-empty after `trim()`. `isNonEmptyString` (`packages/builder/src/guards.ts`)
  rejects `''`, whitespace-only text and non-strings, so an empty or padded id from a hand-edited
  payload never reaches the mindsets parser.
- Old links must keep opening. `decodeHashPayload` owns the one encoding fallback: compressed
  DEFLATE first, then the pre-DEFLATE base64url form. A pre-release shape belongs to the app codec.
  The graph's `model/wire.ts` tells the compact wire from the explicit model by `phases` (strings on
  the wire, `{label}` in the model) and maps each to `parseModel`. The encoding fallback lives only
  in `decodeHashPayload`; an app codec owns only its payload shape.

## Shapes ('Apply shape…' select)

- `applyShape` samples `shapeProfile(shape, edge/layers)` into `widths[]`. It is pure data, and
  sides stay straight segments. A new shape needs a `SHAPES` entry, a `SHAPE_LABELS` entry, a
  `shapeProfile` case, a sample in `tests/unit/model.test.ts` (`shaped('hourglass')`), the label in
  `tests/e2e/toolbar.spec.ts`'s shape list (whose option assertion pins all eight labels in order),
  and the name in `REQ-app-pyr-02`'s `Apply shape…` list in `tests/REQUIREMENTS.md`. Leave one out
  and it drifts.

## Naming rules

- Every boolean name starts with a prefix (`is`, `should`, `has` or `are`, as
  `unicorn/consistent-boolean-name` accepts), and interface properties conform too. Examples are
  `isDark`, `shouldIncludeLegend` and `GestureState.hasMoved`.
- The only exception is the wire format. Keys serialized and read back by other builds keep their
  names: hash fields such as `smooth`, `numericAxis` and `colorCustom`, palette `.dark` and
  `.light`, and DOM `hidden` and `checked`. Renaming a localStorage key costs one saved preference.
- Use one name per concept. `fontSpec(style, role)` is the canvas shorthand and `fontStack(...)` is
  the CSS family list. Use `@repo/svg`'s `round2` for render rounding; the mindsets model's
  `roundPoint` rounds stored model coordinates.
