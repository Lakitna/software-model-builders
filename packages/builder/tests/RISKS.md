# Risks — builder (`builder`)

The shared builder contract: the `#p=` envelope, the JSON guard vocabulary and the shape-fill wire.
An app's own model parser, renderer and editor live in that app's ledger.

Medium+ totals: 4 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                  | Tier   | Kind    | Status |
| --------------------- | ------ | ------- | ------ |
| `RISK-pkg-builder-01` | medium | storage | tested |
| `RISK-pkg-builder-02` | medium | model   | tested |
| `RISK-pkg-builder-03` | medium | storage | tested |
| `RISK-pkg-builder-04` | high   | storage | tested |
| `RISK-pkg-builder-05` | low    | model   | tested |

### RISK-pkg-builder-01 — A corrupt `#p=` payload is handed back as data instead of rejected

| Field        | Value                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                 |
| Failure      | A truncated, foreign or non-base64 `#p=` string decodes to some value instead of rejecting, so a caller's parser sees a payload it would never have accepted from a real link and may apply part of it. |
| Impact       | 3 (Moderate): the wrong model opens, or the app shows its default after a failed decode; reloading or clearing the hash recovers.                                                                       |
| Likelihood   | 2 (Unlikely): a hand-edited or truncated share link; every writer emits the compressed form.                                                                                                            |
| Tier         | medium                                                                                                                                                                                                  |
| Requirements | `REQ-pkg-builder-03`                                                                                                                                                                                    |
| Red if       | `decodeHashPayload('not base64!')` resolves, or a legacy base64 string of non-JSON text resolves instead of throwing.                                                                                   |
| Mutation     | In `decodeHashPayload`, replace both `JSON.parse` attempts with `return {}`.                                                                                                                            |
| Verified     | read, 2026-12-01                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                  |

**Tests**

- unit — `packages/builder/tests/unit/payload.test.ts` — "RISK-pkg-builder-01 decodeHashPayload >
  rejects a string that is not base64url"
- unit — `packages/builder/tests/unit/payload.test.ts` — "RISK-pkg-builder-01 decodeHashPayload >
  rejects base64 that is not JSON in either form"

### RISK-pkg-builder-02 — A guard accepts a value outside its stated boundary

| Field        | Value                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                               |
| Failure      | A guard answers true for a three-digit colour, an alpha suffix, `NaN`, `Infinity`, a non-array list, a non-string optional field or an empty or whitespace-only string, so a malformed payload narrows into a model and is painted. |
| Impact       | 3 (Moderate): the drawing is visibly wrong or a field is ignored; reloading the link recovers.                                                                                                                                      |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit only the accepted forms.                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                              |
| Requirements | `REQ-pkg-builder-02`                                                                                                                                                                                                                |
| Red if       | `isHexColor('#abc')` is true, `isFiniteNumber(NaN)` is true, `isHexColorList(['#000000'], bounds)` is true, `isOptionalString(null)` is true, or `isNonEmptyString('   ')` is true.                                                 |
| Mutation     | Widen `COLOR_PATTERN` to `/^#[0-9a-fA-F]{3,8}$/u`.                                                                                                                                                                                  |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                              |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColor > rejects
  every other notation"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isFiniteNumber >
  accepts finite numbers and rejects everything else"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColorList >
  rejects lists outside the bounds"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isOptionalString >
  rejects null and non-strings"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isNonEmptyString >
  rejects an empty or whitespace-only string"

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isRecord > rejects
  arrays, null and primitives"

### RISK-pkg-builder-03 — A malformed or non-canonical fill field reaches the model

| Field        | Value                                                                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                                                                         |
| Failure      | `readShapeFillFields` accepts a present field of the wrong type, or `shapeFillOverrides` stores an unclamped density, a default gradient direction or an upper-case colour, so a malformed payload narrows into a model or a round-tripped link changes the fill for no reason. |
| Impact       | 3 (Moderate): the fill is visibly wrong or a field is ignored; reloading or re-picking the fill recovers.                                                                                                                                                                       |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload, or a shape at a bound; the model writers emit only the accepted forms.                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-builder-04`                                                                                                                                                                                                                                                            |
| Red if       | `readShapeFillFields({ patternScale: '2' })` returns a fields object instead of `undefined`, or `shapeFillOverrides({ patternScale: 9 })` stores `9`, or a 135° direction is written.                                                                                           |
| Mutation     | Drop the `clampPatternScale` call from `shapeFillOverrides`.                                                                                                                                                                                                                    |
| Verified     | read, 2026-12-04                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  shapeFillOverrides > clamps the hatch density to the styled bounds"
- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  shapeFillOverrides > elides the default diagonal, which is what an old model already means"
- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  shapeFillOverrides > lower-cases the colours it stores"

- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  readShapeFillFields > rejects the whole shape when one present field is malformed"

### RISK-pkg-builder-04 — A note-heavy payload is truncated at the byte-to-string chunk boundary

| Field        | Value                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                                                                                                                                |
| Failure      | The byte-to-string conversion spreads too many bytes at once or loses a chunk, so a large note or label is cut off (or the encode throws) before base64 is written.                                                                                    |
| Impact       | 4 (Major): the share link is the save file; the recipient gets a model with missing text and a fresh link is needed.                                                                                                                                   |
| Likelihood   | 2 (Unlikely): needs a model large enough to cross the chunk boundary, which note-heavy presets reach.                                                                                                                                                  |
| Tier         | high                                                                                                                                                                                                                                                   |
| Requirements | `REQ-pkg-builder-03`                                                                                                                                                                                                                                   |
| Red if       | A payload whose compressed bytes exceed the engine's stack-bound `String.fromCodePoint` spread limit (a top-level probe threw first at ~124,900 args on Node 24, lower as the stack deepens) fails to round-trip, or the encode throws on that spread. |
| Mutation     | Replace the chunked loop in `toBinary` with one `String.fromCodePoint(...bytes)`.                                                                                                                                                                      |
| Verified     | probe (`toBinary` chunk loop replaced by one `String.fromCodePoint(...bytes)`, red `RangeError` in the new case), 2026-12-05                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                 |

**Tests**

- unit — `packages/builder/tests/unit/payload.test.ts` — "RISK-pkg-builder-04 encodeHashPayload >
  round-trips a payload whose compressed form exceeds the spread limit"

### RISK-pkg-builder-05 — `defineBuilder` changes the descriptor it is given

| Field        | Value                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                         |
| Failure      | The helper clones, merges or adds defaults to a builder descriptor, so the object an app ships is not the one it wrote and a field a caller reads from the definition disagrees with the app. |
| Impact       | 2 (Minor): a definition read back is not the object the app authored; no task changes, and the obvious workaround is to read the app's own value.                                             |
| Likelihood   | 1 (Remote): a deliberate edit to a one-line pass-through is the only path.                                                                                                                    |
| Tier         | low                                                                                                                                                                                           |
| Requirements | `REQ-pkg-builder-01`                                                                                                                                                                          |
| Red if       | `defineBuilder(descriptor)` is not the same object reference.                                                                                                                                 |
| Mutation     | Return `{ ...config }` from `defineBuilder`.                                                                                                                                                  |
| Verified     | read, 2026-12-03                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                        |

**Tests**

- unit — `packages/builder/tests/unit/builder.test.ts` — "RISK-pkg-builder-05 defineBuilder >
  returns the descriptor unchanged"
