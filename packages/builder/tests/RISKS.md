# Risks — builder (`builder`)

The shared builder contract: the `#p=` envelope, the JSON guard vocabulary and the shape-fill wire.
An app's own model parser, renderer and editor live in that app's ledger.

`RISK-pkg-builder-02` and `RISK-pkg-builder-03` are bundled rows kept only while their specs still
cite the ids; each is split per boundary or per clause into the rows that follow, and the rows are
deleted once the citations move (the notes on the two entries name the split).

Medium+ totals: 20 tested · 2 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                  | Tier   | Kind    | Status   |
| --------------------- | ------ | ------- | -------- |
| `RISK-pkg-builder-01` | medium | storage | tested   |
| `RISK-pkg-builder-02` | medium | model   | partial  |
| `RISK-pkg-builder-03` | medium | storage | partial  |
| `RISK-pkg-builder-04` | high   | storage | tested   |
| `RISK-pkg-builder-05` | low    | model   | low_risk |
| `RISK-pkg-builder-06` | medium | storage | tested   |
| `RISK-pkg-builder-07` | medium | model   | tested   |
| `RISK-pkg-builder-08` | medium | storage | tested   |
| `RISK-pkg-builder-09` | medium | model   | tested   |
| `RISK-pkg-builder-10` | medium | model   | tested   |
| `RISK-pkg-builder-11` | medium | model   | tested   |
| `RISK-pkg-builder-12` | medium | model   | tested   |
| `RISK-pkg-builder-13` | medium | model   | tested   |
| `RISK-pkg-builder-14` | medium | model   | tested   |
| `RISK-pkg-builder-15` | medium | model   | tested   |
| `RISK-pkg-builder-16` | medium | model   | tested   |
| `RISK-pkg-builder-17` | medium | model   | tested   |
| `RISK-pkg-builder-18` | medium | storage | tested   |
| `RISK-pkg-builder-19` | medium | storage | tested   |
| `RISK-pkg-builder-20` | medium | storage | tested   |
| `RISK-pkg-builder-21` | medium | storage | tested   |
| `RISK-pkg-builder-22` | medium | storage | tested   |
| `RISK-pkg-builder-23` | medium | model   | tested   |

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
| Verified     | read, 2026-12-11                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                  |

**Tests**

- unit — `packages/builder/tests/unit/payload.test.ts` — "RISK-pkg-builder-01 decodeHashPayload >
  rejects a string that is not base64url"
- unit — `packages/builder/tests/unit/payload.test.ts` — "RISK-pkg-builder-01 decodeHashPayload >
  rejects base64 that is not JSON in either form"

### RISK-pkg-builder-02 — A guard accepts a value outside its boundary, rejects a valid one, or throws

Split per boundary into `RISK-pkg-builder-09`–`RISK-pkg-builder-17` and `RISK-pkg-builder-23`: every
cited case reds its own clause mutation (probed red 2026-12-11, `builder-one-guard-en-cdbc98189e`),
and one row cannot name nine boundaries — the tenth, `isRecord`, was never in the bundle and is
`RISK-pkg-builder-23`. The row stays only because `packages/builder/tests/unit/guards.test.ts` still
cites this id; it is deleted once the citations move.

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
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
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

Split per clause into `RISK-pkg-builder-18`–`RISK-pkg-builder-21`: the four clauses each red their
own mutation (probed red 2026-12-11, `builder-the-fill-ent-ca2cce70f1`), and one row cannot name
four. The row stays only because `packages/builder/tests/unit/shape-fields.test.ts` still cites this
id; it is deleted once the citations move.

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
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                                          |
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
| Verified     | read, 2026-12-11                                                                                                                                                                              |
| Status       | low_risk                                                                                                                                                                                      |

**Tests**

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
| Verified     | probe (`pnpm exec vitest run --root tmp/probe-builder-06`, red at the legacy payload assertion), 2026-12-11                                            |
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
| Verified     | probe (`pnpm exec vitest run --root tmp/probe-builder-07`, red at all three cited cases), 2026-12-11                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                 |

**Tests**

- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  readShapeFillFields > accepts a shape with no fill overrides"
- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  readShapeFillFields > accepts every field the vocabulary defines"
- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  readShapeFillFields > ignores fields that belong to the builder, not the fill"

### RISK-pkg-builder-08 — A crafted `#p=` payload inflates without a size cap and kills the tab

| Field        | Value                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                             |
| Failure      | A small crafted `#p=` that inflates to gigabytes is piped into memory with no size ceiling, so the tab runs out of memory and the page never opens.                                 |
| Impact       | 4 (Major): the page never opens; the user must clear the hash, and the link cannot be opened at all.                                                                                |
| Likelihood   | 1 (Remote): needs a hand-crafted payload, and the browser URL ceiling caps the compressed size.                                                                                     |
| Tier         | medium                                                                                                                                                                              |
| Requirements | `REQ-pkg-builder-03`                                                                                                                                                                |
| Red if       | A `#p=` whose inflated JSON exceeds the 8 MiB ceiling resolves instead of rejecting.                                                                                                |
| Mutation     | Remove the `total > MAX_INFLATED_BYTES` throw from `inflateCapped` in `packages/builder/src/payload.ts`, so a payload that inflates past the ceiling resolves instead of rejecting. |
| Verified     | probe (`pnpm exec vitest run --root tmp/probe-builder`, cap removed, red at `rejects.toThrow`), 2026-12-11                                                                          |
| Status       | tested                                                                                                                                                                              |

**Tests**

- unit — `packages/builder/tests/unit/payload.test.ts` — "RISK-pkg-builder-08 decodeHashPayload >
  rejects a payload that inflates past the byte ceiling"

### RISK-pkg-builder-09 — `isHexColor` accepts a notation outside `#rrggbb`

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                            |
| Failure      | `isHexColor` answers true for a three-digit or alpha-suffixed colour, so a malformed payload narrows a notation the models' own writers never emit into a model. |
| Impact       | 3 (Moderate): the drawing is visibly wrong; reloading or re-editing recovers.                                                                                    |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit only `#rrggbb`.                                                                     |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-pkg-builder-02`                                                                                                                                             |
| Red if       | `isHexColor('#abc')` is true.                                                                                                                                    |
| Mutation     | Widen `COLOR_PATTERN` in `packages/builder/src/guards.ts` to `/^#[0-9a-fA-F]{3,8}$/u`.                                                                           |
| Verified     | read, 2026-12-11                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColor > rejects
  every other notation"

### RISK-pkg-builder-10 — `isHexColor` rejects a valid upper-case `#rrggbb`

| Field        | Value                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                            |
| Failure      | `isHexColor` rejects a valid upper-case `#rrggbb`, so a link carrying one fails to load instead of opening the model it carries. |
| Impact       | 3 (Moderate): the reader gets the default model; reloading the same link does not recover, a fresh link does.                    |
| Likelihood   | 2 (Unlikely): a hand-edited or foreign link carrying an upper-case colour; the shared encoder lower-cases what it writes.        |
| Tier         | medium                                                                                                                           |
| Requirements | `REQ-pkg-builder-02`                                                                                                             |
| Red if       | `isHexColor('#AABBCC')` is false.                                                                                                |
| Mutation     | Remove `A-F` from `COLOR_PATTERN` in `packages/builder/src/guards.ts`.                                                           |
| Verified     | read, 2026-12-11                                                                                                                 |
| Status       | tested                                                                                                                           |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColor > accepts
  #rrggbb in either case"

### RISK-pkg-builder-11 — `isFiniteNumber` accepts `NaN` or `Infinity`

| Field        | Value                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                   |
| Failure      | `isFiniteNumber` answers true for `NaN` or `Infinity`, so a malformed payload narrows a non-finite number into a model. |
| Impact       | 3 (Moderate): the drawing is visibly wrong or a field is ignored; reloading or re-editing recovers.                     |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit finite numbers.                            |
| Tier         | medium                                                                                                                  |
| Requirements | `REQ-pkg-builder-02`                                                                                                    |
| Red if       | `isFiniteNumber(NaN)` is true.                                                                                          |
| Mutation     | Replace `Number.isFinite(value)` with `typeof value === 'number'` in `packages/builder/src/guards.ts`.                  |
| Verified     | read, 2026-12-11                                                                                                        |
| Status       | tested                                                                                                                  |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isFiniteNumber >
  accepts finite numbers and rejects everything else"

### RISK-pkg-builder-12 — `isHexColorList` ignores the bounds its caller passes in

| Field        | Value                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                     |
| Failure      | `isHexColorList` accepts a list of the wrong length, so a one-stop or oversized gradient list narrows into a model and the fill is wrong. |
| Impact       | 3 (Moderate): the fill is visibly wrong or the link fails to load; reloading or re-picking the fill recovers.                             |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit lists inside the bounds.                                     |
| Tier         | medium                                                                                                                                    |
| Requirements | `REQ-pkg-builder-02`                                                                                                                      |
| Red if       | `isHexColorList(['#000000'], bounds)` is true for `bounds = { min: 2, max: 8 }`.                                                          |
| Mutation     | Drop the two `value.length` comparisons from `isHexColorList` in `packages/builder/src/guards.ts`.                                        |
| Verified     | read, 2026-12-11                                                                                                                          |
| Status       | tested                                                                                                                                    |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColorList >
  rejects lists outside the bounds"

### RISK-pkg-builder-13 — `isHexColorList` accepts a list with a non-colour element

| Field        | Value                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                      |
| Failure      | `isHexColorList` accepts a list whose element is not a colour, so a malformed gradient narrows into a model and the fill is visibly wrong. |
| Impact       | 3 (Moderate): the fill is visibly wrong; reloading or re-picking the fill recovers.                                                        |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit colour lists only.                                            |
| Tier         | medium                                                                                                                                     |
| Requirements | `REQ-pkg-builder-02`                                                                                                                       |
| Red if       | `isHexColorList(['#000000', 'red'], bounds)` is true.                                                                                      |
| Mutation     | Remove `value.every((entry) => isHexColor(entry))` from `isHexColorList` in `packages/builder/src/guards.ts`.                              |
| Verified     | read, 2026-12-11                                                                                                                           |
| Status       | tested                                                                                                                                     |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColorList >
  rejects a list with one bad entry"

### RISK-pkg-builder-14 — `isHexColorList` throws on a non-array instead of answering false

| Field        | Value                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                       |
| Failure      | `isHexColorList` throws on a non-array instead of answering false, so the parser crashes on a malformed payload and the link fails to load. |
| Impact       | 3 (Moderate): the link fails to load; reloading or clearing the hash recovers.                                                              |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit arrays only.                                                   |
| Tier         | medium                                                                                                                                      |
| Requirements | `REQ-pkg-builder-02`                                                                                                                        |
| Red if       | `isHexColorList(null, bounds)` throws instead of returning false.                                                                           |
| Mutation     | Drop the `Array.isArray(value)` short-circuit from `isHexColorList` in `packages/builder/src/guards.ts`.                                    |
| Verified     | read, 2026-12-11                                                                                                                            |
| Status       | tested                                                                                                                                      |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isHexColorList >
  rejects non-arrays"

### RISK-pkg-builder-15 — `isNonEmptyString` accepts whitespace-only text

| Field        | Value                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                             |
| Failure      | `isNonEmptyString` answers true for whitespace-only text, so an empty or padded id or label narrows into a model. |
| Impact       | 3 (Moderate): a field is ignored or the link fails to load; reloading or re-editing recovers.                     |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit non-empty text only.                 |
| Tier         | medium                                                                                                            |
| Requirements | `REQ-pkg-builder-02`                                                                                              |
| Red if       | `isNonEmptyString('   ')` is true.                                                                                |
| Mutation     | Replace `value.trim() !== ''` with `value !== ''` in `packages/builder/src/guards.ts`.                            |
| Verified     | read, 2026-12-11                                                                                                  |
| Status       | tested                                                                                                            |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isNonEmptyString >
  rejects an empty or whitespace-only string"

### RISK-pkg-builder-16 — `isNonEmptyString` throws on a non-string instead of answering false

| Field        | Value                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                               |
| Failure      | `isNonEmptyString` throws on a non-string instead of answering false, so the parser crashes on a malformed payload. |
| Impact       | 3 (Moderate): the link fails to load; reloading or clearing the hash recovers.                                      |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit strings only.                          |
| Tier         | medium                                                                                                              |
| Requirements | `REQ-pkg-builder-02`                                                                                                |
| Red if       | `isNonEmptyString(null)` throws instead of returning false.                                                         |
| Mutation     | Drop the `typeof value === 'string'` short-circuit from `isNonEmptyString` in `packages/builder/src/guards.ts`.     |
| Verified     | read, 2026-12-11                                                                                                    |
| Status       | tested                                                                                                              |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isNonEmptyString >
  rejects non-strings"

### RISK-pkg-builder-17 — `isOptionalString` accepts `null`

| Field        | Value                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                        |
| Failure      | `isOptionalString` answers true for `null`, so a null optional field narrows into a model.                                                                   |
| Impact       | 3 (Moderate): a field is ignored or the link fails to load; reloading or re-editing recovers.                                                                |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit `undefined` or a string only.                                                   |
| Tier         | medium                                                                                                                                                       |
| Requirements | `REQ-pkg-builder-02`                                                                                                                                         |
| Red if       | `isOptionalString(null)` is true.                                                                                                                            |
| Mutation     | Make `isOptionalString` accept `null` (return `value === undefined \|\| value === null \|\| typeof value === 'string'`) in `packages/builder/src/guards.ts`. |
| Verified     | read, 2026-12-11                                                                                                                                             |
| Status       | tested                                                                                                                                                       |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isOptionalString >
  rejects null and non-strings"

### RISK-pkg-builder-18 — `readShapeFillFields` accepts a present field of the wrong type

| Field        | Value                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                      |
| Failure      | `readShapeFillFields` accepts a present field of the wrong type, so a malformed payload narrows into a model instead of rejecting the shape. |
| Impact       | 3 (Moderate): the fill is visibly wrong or a field is ignored; reloading or re-picking the fill recovers.                                    |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit only the accepted forms.                                        |
| Tier         | medium                                                                                                                                       |
| Requirements | `REQ-pkg-builder-04`                                                                                                                         |
| Red if       | `readShapeFillFields({ patternScale: '2' })` returns a fields object instead of `undefined`.                                                 |
| Mutation     | Remove the `patternScale` type check from `isMalformed` in `packages/builder/src/shape-fields.ts`.                                           |
| Verified     | read, 2026-12-11                                                                                                                             |
| Status       | tested                                                                                                                                       |

**Tests**

- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  readShapeFillFields > rejects the whole shape when one present field is malformed"

### RISK-pkg-builder-19 — `shapeFillOverrides` stores an unclamped hatch density

| Field        | Value                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                         |
| Failure      | `shapeFillOverrides` stores an unclamped hatch density, so a round-tripped link changes the fill for no reason. |
| Impact       | 3 (Moderate): the fill is visibly wrong; reloading or re-picking the fill recovers.                             |
| Likelihood   | 2 (Unlikely): a shape whose density sits outside the styled bounds; the model writers clamp what they write.    |
| Tier         | medium                                                                                                          |
| Requirements | `REQ-pkg-builder-04`                                                                                            |
| Red if       | `shapeFillOverrides({ patternScale: 9 })` stores `9` instead of the styled bound `3`.                           |
| Mutation     | Drop the `clampPatternScale` call in `shapeFillOverrides` (`packages/builder/src/shape-fields.ts`).             |
| Verified     | read, 2026-12-11                                                                                                |
| Status       | tested                                                                                                          |

**Tests**

- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  shapeFillOverrides > clamps the hatch density to the styled bounds"

### RISK-pkg-builder-20 — `shapeFillOverrides` writes the default diagonal

| Field        | Value                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                     |
| Failure      | `shapeFillOverrides` writes the default 135° direction, so a round-tripped link changes what an old model already means.    |
| Impact       | 3 (Moderate): the fill is visibly rotated on reload; re-picking the fill recovers.                                          |
| Likelihood   | 2 (Unlikely): a 135° direction must reach the encoder; the model writers elide the default.                                 |
| Tier         | medium                                                                                                                      |
| Requirements | `REQ-pkg-builder-04`                                                                                                        |
| Red if       | `shapeFillOverrides({ gradientColors: ['#000000', '#ffffff'], gradientAngle: 135 })` carries `gradientAngle`.               |
| Mutation     | Drop the `gradientAngle !== DEFAULT_GRADIENT_ANGLE` guard in `shapeFillOverrides` (`packages/builder/src/shape-fields.ts`). |
| Verified     | read, 2026-12-11                                                                                                            |
| Status       | tested                                                                                                                      |

**Tests**

- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  shapeFillOverrides > elides the default diagonal, which is what an old model already means"

### RISK-pkg-builder-21 — `shapeFillOverrides` writes a direction without stops

| Field        | Value                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                         |
| Failure      | `shapeFillOverrides` writes a direction when the fields carry no `gradientColors`, so the style's own gradient rotates on reload for no reason. |
| Impact       | 3 (Moderate): the fill is visibly rotated on reload; re-picking the fill recovers.                                                              |
| Likelihood   | 2 (Unlikely): needs a hand-edited or foreign payload; the model writers emit a direction only with stops.                                       |
| Tier         | medium                                                                                                                                          |
| Requirements | `REQ-pkg-builder-04`                                                                                                                            |
| Red if       | A direction is written when the fields carry no stops: `shapeFillOverrides({ gradientAngle: 90 })` is not `{}`.                                 |
| Mutation     | Move the `gradientAngle` block outside the `gradientColors` block in `shapeFillOverrides` (`packages/builder/src/shape-fields.ts`).             |
| Verified     | read, 2026-12-11                                                                                                                                |
| Status       | tested                                                                                                                                          |

**Tests**

- unit — `packages/builder/tests/unit/shape-fields.test.ts` — "RISK-pkg-builder-03
  shapeFillOverrides > writes a direction only when stops exist"

### RISK-pkg-builder-22 — A non-ASCII note or label is mangled through the `#p=` envelope

| Field        | Value                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                             |
| Failure      | A non-ASCII note or label is mangled through the `#p=` envelope, so a shared link hands the recipient garbled text.                                 |
| Impact       | 4 (Major): the share link is the save file; the recipient gets a model with garbled notes, and only a fixed build plus a fresh link recovers.       |
| Likelihood   | 1 (Remote): the encode and the decode are the same codec, so the failure needs a deliberate codec edit; no ordinary user path.                      |
| Tier         | medium                                                                                                                                              |
| Requirements | `REQ-pkg-builder-03`                                                                                                                                |
| Red if       | `decodeHashPayload(await encodeHashPayload({ note: 'héllo — ✓ 日本' }))` resolves to a note that is not the original text.                          |
| Mutation     | Decode the inflated bytes with `new TextDecoder('latin1')` instead of the default UTF-8 in `decodeHashPayload` (`packages/builder/src/payload.ts`). |
| Verified     | read, 2026-12-11                                                                                                                                    |
| Status       | tested                                                                                                                                              |

**Tests**

- unit — `packages/builder/tests/unit/payload.test.ts` — "RISK-pkg-builder-04 encodeHashPayload >
  keeps unicode text intact"

### RISK-pkg-builder-23 — `isRecord` answers true for `null` or an array

| Field        | Value                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                  |
| Failure      | `isRecord` answers true for `null` or an array, so a parser narrowing a top-level `null` or array payload trusts a record shape, mis-narrows and crashes, or accepts a payload the writers never emit. |
| Impact       | 3 (Moderate): the link fails to load or the drawing is wrong; reloading or clearing the hash recovers.                                                                                                 |
| Likelihood   | 2 (Unlikely): a hand-edited or foreign link whose top-level value is `null` or an array; the model writers emit objects only.                                                                          |
| Tier         | medium                                                                                                                                                                                                 |
| Requirements | `REQ-pkg-builder-02`                                                                                                                                                                                   |
| Red if       | `isRecord(null)` is true, or `isRecord([])` is true.                                                                                                                                                   |
| Mutation     | Replace the body of `isRecord` with `typeof value === 'object'` in `packages/builder/src/guards.ts`, so both `null` and an array answer true.                                                          |
| Verified     | probe (`pnpm exec vitest run --root tmp/probe-builder`, red at the `null` and `[]` assertions), 2026-12-11                                                                                             |
| Status       | tested                                                                                                                                                                                                 |

**Tests**

- unit — `packages/builder/tests/unit/guards.test.ts` — "RISK-pkg-builder-02 isRecord > rejects
  arrays, null and primitives"
