# Risks — builder (`builder`)

The shared builder contract: the `#p=` envelope, the JSON guard vocabulary and the shape-fill wire.
An app's own model parser, renderer and editor live in that app's ledger.

Medium+ totals: 4 tested · 2 partial · 1 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                  | Tier   | Kind    | Status   |
| --------------------- | ------ | ------- | -------- |
| `RISK-pkg-builder-01` | medium | storage | tested   |
| `RISK-pkg-builder-02` | medium | model   | partial  |
| `RISK-pkg-builder-03` | medium | storage | partial  |
| `RISK-pkg-builder-04` | high   | storage | tested   |
| `RISK-pkg-builder-05` | low    | model   | low_risk |
| `RISK-pkg-builder-06` | medium | storage | tested   |
| `RISK-pkg-builder-07` | medium | model   | tested   |
| `RISK-pkg-builder-08` | medium | storage | gap      |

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
| Mutation     | Wrap the body of `decodeHashPayload` in `try { … } catch { return {} }`, so both a non-base64url string and a legacy string of non-JSON text resolve instead of throwing.                               |
| Verified     | read, 2026-12-09                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                  |

**Tests**

- unit — `packages/builder/tests/unit/payload.test.ts` — "RISK-pkg-builder-01 decodeHashPayload >
  rejects a string that is not base64url"
- unit — `packages/builder/tests/unit/payload.test.ts` — "RISK-pkg-builder-01 decodeHashPayload >
  rejects base64 that is not JSON in either form"

### RISK-pkg-builder-02 — A guard accepts a value outside its boundary, rejects a valid one, or throws

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | A guard answers true for a three-digit colour, an alpha suffix, `NaN`, `Infinity`, a list of the wrong length or with a non-colour element, a non-array, a non-string optional field or an empty or whitespace-only string; or it rejects a valid upper-case `#rrggbb`; or it throws on `null` instead of answering false. A malformed payload then narrows into a model, or the parser crashes.                                                                                                                             |
| Impact       | 3 (Moderate): the drawing is visibly wrong, a field is ignored, or the link fails to load; reloading or re-editing recovers.                                                                                                                                                                                                                                                                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit only the accepted forms.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Requirements | `REQ-pkg-builder-02`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Red if       | (a) `isHexColor('#abc')` is true; (b) `isHexColor('#AABBCC')` is false; (c) `isFiniteNumber(NaN)` is true; (d) `isHexColorList(['#000000'], bounds)` is true; (e) `isHexColorList(['#000000', 'red'])` is true; (f) `isHexColorList(null, bounds)` throws; (g) `isNonEmptyString('   ')` is true; (h) `isNonEmptyString(null)` throws; or (i) `isOptionalString(null)` is true.                                                                                                                                              |
| Mutation     | One per clause: (a) widen `COLOR_PATTERN` to `/^#[0-9a-fA-F]{3,8}$/u`; (b) remove `A-F` from `COLOR_PATTERN`; (c) replace `Number.isFinite(value)` with `typeof value === 'number'`; (d) drop the two `value.length` comparisons from `isHexColorList`; (e) remove `value.every((entry) => isHexColor(entry))`; (f) drop the `Array.isArray(value)` short-circuit; (g) replace `value.trim() !== ''` with `value !== ''`; (h) drop the `typeof value === 'string'` short-circuit; (i) make `isOptionalString` accept `null`. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Status       | partial                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColor > rejects
  every other notation"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColor > accepts
  #rrggbb in either case"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColorList >
  rejects lists outside the bounds"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColorList >
  rejects a list with one bad entry"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColorList >
  rejects non-arrays"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isFiniteNumber >
  accepts finite numbers and rejects everything else"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isNonEmptyString >
  rejects an empty or whitespace-only string"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isNonEmptyString >
  rejects non-strings"
- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isOptionalString >
  rejects null and non-strings"

### RISK-pkg-builder-03 — A malformed fill field reaches the model, or a round-trip changes the fill

| Field        | Value                                                                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                                                                                                   |
| Failure      | `readShapeFillFields` accepts a present field of the wrong type, or `shapeFillOverrides` stores an unclamped density, writes the default gradient direction, or writes a direction without own stops, so a malformed payload narrows into a model or a round-tripped link changes the fill for no reason. |
| Impact       | 3 (Moderate): the fill is visibly wrong or a field is ignored; reloading or re-picking the fill recovers.                                                                                                                                                                                                 |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload, or a shape at a bound; the model writers emit only the accepted forms.                                                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-builder-04`                                                                                                                                                                                                                                                                                      |
| Red if       | (a) `readShapeFillFields({ patternScale: '2' })` returns a fields object instead of `undefined`; (b) `shapeFillOverrides({ patternScale: 9 })` stores `9`; (c) a 135° direction is written; or (d) a direction is written when the fields carry no `gradientColors`.                                      |
| Mutation     | One per clause: (a) remove the `patternScale` type check from `isMalformed`; (b) drop the `clampPatternScale` call; (c) drop the `gradientAngle !== DEFAULT_GRADIENT_ANGLE` guard; (d) move the `gradientAngle` block outside the `gradientColors` block.                                                 |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                          |
| Status       | partial                                                                                                                                                                                                                                                                                                   |

**Tests**

- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  readShapeFillFields > rejects the whole shape when one present field is malformed"
- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  shapeFillOverrides > clamps the hatch density to the styled bounds"
- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  shapeFillOverrides > elides the default diagonal, which is what an old model already means"
- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  shapeFillOverrides > writes a direction only when stops exist"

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
| Verified     | read, 2026-12-09                                                                                                                                                                              |
| Status       | low_risk                                                                                                                                                                                      |

**Tests**

- unit — `packages/builder/tests/unit/builder.test.ts` — "RISK-pkg-builder-05 defineBuilder >
  returns the descriptor unchanged" → remove

### RISK-pkg-builder-06 — A share link written before the compressed envelope opens no model

| Field        | Value                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                                |
| Failure      | A valid link written before the envelope was compressed fails to decode, so an old share link opens the default model instead of the model it carries. |
| Impact       | 3 (Moderate): the reader gets the default model; a fresh link from the author recovers, while reloading the same link does not.                        |
| Likelihood   | 2 (Unlikely): only links written before the compressed envelope; nothing writes the legacy form now.                                                   |
| Tier         | medium                                                                                                                                                 |
| Requirements | `REQ-pkg-builder-03`                                                                                                                                   |
| Red if       | A base64url JSON payload with no DEFLATE envelope resolves `undefined` or throws instead of resolving the payload it carries.                          |
| Mutation     | Replace the final fallback `JSON.parse` in `decodeHashPayload` with `return undefined`.                                                                |
| Verified     | read, 2026-12-09                                                                                                                                       |
| Status       | tested                                                                                                                                                 |

**Tests**

- unit — `packages/builder/tests/unit/payload.test.ts` — "RISK-pkg-builder-01 decodeHashPayload >
  still reads a payload written before the envelope was compressed"

### RISK-pkg-builder-07 — The fill validator rejects a valid shape, so its link opens no model

| Field        | Value                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                  |
| Failure      | `readShapeFillFields` treats a valid record as malformed — an empty record, a record using the vocabulary, or a record carrying only builder fields — so a link that carries the shape is rejected and opens no model. |
| Impact       | 4 (Major): every link carrying the shape is blocked; the author must ship a fix, and reloading or re-editing the link does not recover.                                                                                |
| Likelihood   | 1 (Remote): needs a deliberate validator edit; the model writers emit the accepted forms.                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                 |
| Requirements | `REQ-pkg-builder-04`                                                                                                                                                                                                   |
| Red if       | `readShapeFillFields({})`, a record using the full vocabulary, or a record carrying only builder fields returns `undefined`.                                                                                           |
| Mutation     | Return `undefined` from `readShapeFillFields` for every input.                                                                                                                                                         |
| Verified     | read, 2026-12-09                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                 |

**Tests**

- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  readShapeFillFields > accepts a shape with no fill overrides"
- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  readShapeFillFields > accepts every field the vocabulary defines"
- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  readShapeFillFields > ignores fields that belong to the builder, not the fill"

### RISK-pkg-builder-08 — A crafted `#p=` payload inflates without a size cap and kills the tab

| Field        | Value                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                             |
| Failure      | A small crafted `#p=` that inflates to gigabytes is piped into memory with no size ceiling, so the tab runs out of memory and the page never opens. |
| Impact       | 4 (Major): the page never opens; the user must clear the hash, and the link cannot be opened at all.                                                |
| Likelihood   | 1 (Remote): needs a hand-crafted payload, and the browser URL ceiling caps the compressed size.                                                     |
| Tier         | medium                                                                                                                                              |
| Requirements | `REQ-pkg-builder-03`                                                                                                                                |
| Red if       | A `#p=` whose inflated JSON exceeds a fixed byte ceiling resolves instead of rejecting.                                                             |
| Mutation     | Drop the inflated-size cap from `decodeHashPayload`; today it pipes the stream into `arrayBuffer()` with no ceiling at all.                         |
| Verified     | read, 2026-12-09                                                                                                                                    |
| Status       | gap                                                                                                                                                 |

**Tests**
