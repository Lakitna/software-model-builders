# Risks — test-automation-mindsets (`tam`)

The app's own model, renderer, editor and export. Shell and package contracts are cited, not
restated: a bare `REQ-NN` is the root shell file; this app’s ids are `REQ-app-tam-NN`. A risk lives
here when the failure is in this app's code, not in a shared package.

Medium+ totals: 132 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk               | Tier   | Kind    | Status   |
| ------------------ | ------ | ------- | -------- |
| `RISK-app-tam-01`  | medium | model   | tested   |
| `RISK-app-tam-02`  | medium | model   | tested   |
| `RISK-app-tam-03`  | medium | model   | tested   |
| `RISK-app-tam-04`  | medium | model   | tested   |
| `RISK-app-tam-05`  | medium | storage | tested   |
| `RISK-app-tam-06`  | medium | render  | tested   |
| `RISK-app-tam-07`  | medium | render  | tested   |
| `RISK-app-tam-08`  | medium | render  | tested   |
| `RISK-app-tam-09`  | medium | render  | tested   |
| `RISK-app-tam-10`  | medium | render  | tested   |
| `RISK-app-tam-11`  | medium | render  | tested   |
| `RISK-app-tam-12`  | medium | render  | tested   |
| `RISK-app-tam-13`  | medium | editor  | tested   |
| `RISK-app-tam-14`  | medium | editor  | tested   |
| `RISK-app-tam-15`  | medium | render  | tested   |
| `RISK-app-tam-16`  | medium | render  | tested   |
| `RISK-app-tam-17`  | medium | render  | tested   |
| `RISK-app-tam-18`  | medium | editor  | tested   |
| `RISK-app-tam-19`  | medium | a11y    | tested   |
| `RISK-app-tam-20`  | medium | a11y    | tested   |
| `RISK-app-tam-21`  | high   | export  | tested   |
| `RISK-app-tam-22`  | medium | export  | tested   |
| `RISK-app-tam-23`  | medium | export  | tested   |
| `RISK-app-tam-24`  | medium | export  | tested   |
| `RISK-app-tam-25`  | high   | export  | tested   |
| `RISK-app-tam-26`  | medium | export  | tested   |
| `RISK-app-tam-27`  | medium | export  | tested   |
| `RISK-app-tam-28`  | medium | editor  | tested   |
| `RISK-app-tam-29`  | medium | editor  | tested   |
| `RISK-app-tam-30`  | low    | editor  | low_risk |
| `RISK-app-tam-31`  | medium | editor  | tested   |
| `RISK-app-tam-32`  | medium | editor  | tested   |
| `RISK-app-tam-33`  | medium | render  | tested   |
| `RISK-app-tam-34`  | medium | editor  | tested   |
| `RISK-app-tam-35`  | medium | model   | tested   |
| `RISK-app-tam-36`  | medium | export  | tested   |
| `RISK-app-tam-37`  | medium | render  | tested   |
| `RISK-app-tam-38`  | medium | editor  | tested   |
| `RISK-app-tam-39`  | high   | editor  | tested   |
| `RISK-app-tam-40`  | high   | editor  | tested   |
| `RISK-app-tam-41`  | medium | render  | tested   |
| `RISK-app-tam-43`  | medium | model   | tested   |
| `RISK-app-tam-44`  | medium | render  | tested   |
| `RISK-app-tam-45`  | medium | render  | tested   |
| `RISK-app-tam-46`  | medium | model   | tested   |
| `RISK-app-tam-47`  | medium | a11y    | tested   |
| `RISK-app-tam-48`  | medium | render  | tested   |
| `RISK-app-tam-49`  | medium | render  | tested   |
| `RISK-app-tam-50`  | medium | render  | tested   |
| `RISK-app-tam-51`  | medium | render  | tested   |
| `RISK-app-tam-52`  | medium | editor  | tested   |
| `RISK-app-tam-53`  | medium | editor  | tested   |
| `RISK-app-tam-54`  | medium | visual  | tested   |
| `RISK-app-tam-55`  | medium | render  | tested   |
| `RISK-app-tam-56`  | medium | editor  | tested   |
| `RISK-app-tam-57`  | medium | model   | tested   |
| `RISK-app-tam-58`  | medium | render  | tested   |
| `RISK-app-tam-59`  | medium | render  | tested   |
| `RISK-app-tam-60`  | medium | render  | tested   |
| `RISK-app-tam-61`  | medium | render  | tested   |
| `RISK-app-tam-62`  | medium | render  | tested   |
| `RISK-app-tam-63`  | medium | render  | tested   |
| `RISK-app-tam-64`  | medium | render  | tested   |
| `RISK-app-tam-65`  | medium | render  | tested   |
| `RISK-app-tam-66`  | medium | render  | tested   |
| `RISK-app-tam-67`  | medium | render  | tested   |
| `RISK-app-tam-68`  | medium | render  | tested   |
| `RISK-app-tam-69`  | medium | render  | tested   |
| `RISK-app-tam-70`  | medium | a11y    | tested   |
| `RISK-app-tam-71`  | medium | a11y    | tested   |
| `RISK-app-tam-72`  | medium | editor  | tested   |
| `RISK-app-tam-73`  | medium | editor  | tested   |
| `RISK-app-tam-74`  | medium | editor  | tested   |
| `RISK-app-tam-75`  | medium | model   | tested   |
| `RISK-app-tam-76`  | medium | model   | tested   |
| `RISK-app-tam-77`  | medium | a11y    | tested   |
| `RISK-app-tam-78`  | medium | storage | tested   |
| `RISK-app-tam-79`  | medium | editor  | tested   |
| `RISK-app-tam-80`  | medium | a11y    | tested   |
| `RISK-app-tam-81`  | medium | a11y    | tested   |
| `RISK-app-tam-82`  | medium | a11y    | tested   |
| `RISK-app-tam-83`  | medium | a11y    | tested   |
| `RISK-app-tam-84`  | medium | a11y    | tested   |
| `RISK-app-tam-85`  | medium | visual  | tested   |
| `RISK-app-tam-86`  | medium | render  | tested   |
| `RISK-app-tam-87`  | medium | render  | tested   |
| `RISK-app-tam-88`  | medium | model   | tested   |
| `RISK-app-tam-89`  | medium | model   | tested   |
| `RISK-app-tam-90`  | high   | storage | tested   |
| `RISK-app-tam-91`  | medium | model   | tested   |
| `RISK-app-tam-92`  | medium | storage | tested   |
| `RISK-app-tam-93`  | medium | storage | tested   |
| `RISK-app-tam-94`  | medium | storage | tested   |
| `RISK-app-tam-95`  | medium | storage | tested   |
| `RISK-app-tam-96`  | medium | render  | tested   |
| `RISK-app-tam-97`  | medium | render  | tested   |
| `RISK-app-tam-98`  | medium | editor  | tested   |
| `RISK-app-tam-99`  | high   | export  | tested   |
| `RISK-app-tam-100` | high   | export  | tested   |
| `RISK-app-tam-101` | high   | export  | tested   |
| `RISK-app-tam-102` | high   | export  | tested   |
| `RISK-app-tam-103` | high   | export  | tested   |
| `RISK-app-tam-104` | medium | a11y    | tested   |
| `RISK-app-tam-105` | medium | render  | tested   |
| `RISK-app-tam-106` | medium | render  | tested   |
| `RISK-app-tam-107` | medium | render  | tested   |
| `RISK-app-tam-108` | medium | editor  | tested   |
| `RISK-app-tam-109` | medium | editor  | tested   |
| `RISK-app-tam-110` | medium | editor  | tested   |
| `RISK-app-tam-111` | medium | editor  | tested   |
| `RISK-app-tam-112` | medium | editor  | tested   |
| `RISK-app-tam-113` | medium | editor  | tested   |
| `RISK-app-tam-114` | medium | editor  | tested   |
| `RISK-app-tam-115` | medium | editor  | tested   |
| `RISK-app-tam-116` | medium | editor  | tested   |
| `RISK-app-tam-117` | low    | render  | low_risk |
| `RISK-app-tam-118` | medium | editor  | tested   |
| `RISK-app-tam-119` | medium | editor  | tested   |
| `RISK-app-tam-120` | medium | editor  | tested   |
| `RISK-app-tam-121` | medium | editor  | tested   |
| `RISK-app-tam-122` | low    | editor  | low_risk |
| `RISK-app-tam-123` | medium | editor  | tested   |
| `RISK-app-tam-124` | medium | a11y    | tested   |
| `RISK-app-tam-125` | medium | a11y    | tested   |
| `RISK-app-tam-126` | medium | a11y    | tested   |
| `RISK-app-tam-127` | medium | a11y    | tested   |
| `RISK-app-tam-128` | medium | a11y    | tested   |
| `RISK-app-tam-129` | medium | a11y    | tested   |
| `RISK-app-tam-130` | medium | model   | tested   |
| `RISK-app-tam-131` | medium | model   | tested   |
| `RISK-app-tam-132` | medium | model   | tested   |
| `RISK-app-tam-133` | medium | model   | tested   |
| `RISK-app-tam-134` | high   | storage | tested   |
| `RISK-app-tam-135` | high   | storage | tested   |
| `RISK-app-tam-136` | high   | storage | tested   |

### RISK-app-tam-01 — A malformed shared fill field is kept instead of rejecting the payload whole

| Field        | Value                                                                                                                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                                                      |
| Failure      | A share-link payload with one malformed shared fill field (an unknown `fillPattern`, a non-hex `patternColor`, a non-finite `patternScale` or `gradientAngle`, or a bad `gradientColors` entry) is repaired or kept instead of rejected whole, so the editor opens on a model the author never had instead of the default. |
| Impact       | 3 (Moderate): The wrong model replaces the default; the user can notice and clear the hash or reload.                                                                                                                                                                                                                      |
| Likelihood   | 2 (Unlikely): a corrupt payload needs a truncated or hand-edited link, but the parse gate is the only thing between it and the editor.                                                                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-app-tam-03`                                                                                                                                                                                                                                                                                                           |
| Red if       | A payload with one malformed shared fill field (an unknown `fillPattern` included) is handed back as a model with that fill kept instead of rejected whole.                                                                                                                                                                |
| Mutation     | In `parseShapeFill`, keep a fill whose shared `readShapeFillFields` answered `undefined` instead of returning `undefined`.                                                                                                                                                                                                 |
| Verified     | read, 2026-12-22                                                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-01 parseModel rejects malformed shared fill fields whole > rejects an unknown fillPattern on a region fill`
- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-01 parseModel rejects malformed shared fill fields whole > rejects an unknown fillPattern on a marker fill`
- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-01 parseModel rejects malformed shared fill fields whole > rejects a non-hex patternColor`
- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-01 parseModel rejects malformed shared fill fields whole > rejects a non-finite patternScale or gradientAngle`
- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-01 parseModel rejects malformed shared fill fields whole > rejects a gradientColors entry that is not a hex colour`
- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > RISK-app-tam-01 decodes a payload carrying an unknown pattern name to undefined`

### RISK-app-tam-02 — A future model version is accepted as today's model

| Field        | Value                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                           |
| Failure      | `parseModel` accepts a payload whose `version` is not `MODEL_VERSION`, so a newer link is read field by field as today's model. |
| Impact       | 3 (Moderate): The user sees a silently reinterpreted sheet and can save it back; another link or reload recovers.               |
| Likelihood   | 2 (Unlikely): needs a stale or newer link; version 1 is the only shipped version.                                               |
| Tier         | medium                                                                                                                          |
| Requirements | `REQ-app-tam-03`                                                                                                                |
| Red if       | A payload with `version: MODEL_VERSION + 1` is accepted as today's model.                                                       |
| Mutation     | Loosen `raw.version !== MODEL_VERSION` in `parseModel` to accept any number.                                                    |
| Verified     | read, 2026-12-01                                                                                                                |
| Status       | tested                                                                                                                          |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `parseModel > rejects anything that is not this builder’s model`

### RISK-app-tam-03 — A partial `view` block is half-defaulted instead of rejected

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                     |
| Failure      | A stored view block with only one of its two flags is accepted, so the missing toggle is silently defaulted and a tampered link paints a sheet the author did not choose. |
| Impact       | 3 (Moderate): The sheet shows the wrong avoid-zone or region-label state; a reload with a good link recovers.                                                             |
| Likelihood   | 2 (Unlikely): needs a hand-edited or partially written view block.                                                                                                        |
| Tier         | medium                                                                                                                                                                    |
| Requirements | `REQ-app-tam-14`                                                                                                                                                          |
| Red if       | `view: { avoidZones: true }` is accepted with its missing flag defaulted instead of rejected whole.                                                                       |
| Mutation     | In `parseView` (`src/model/parse.ts`), fill a missing flag from `DEFAULT_VIEW` instead of returning `undefined`, so a partial view block is accepted.                     |
| Verified     | read, 2026-12-30                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `view > rejects a partial view block rather than half-changing the sheet`

### RISK-app-tam-04 — Applying the default preset reuses the shared static model

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                         |
| Failure      | A fresh model shares its region or avoid objects with the shipped preset, so the first edit mutates the preset and the next default/application starts from the edited model. |
| Impact       | 3 (Moderate): The default is visibly wrong until reload; the user can reload or choose another preset.                                                                        |
| Likelihood   | 2 (Unlikely): needs apply, edit, then a fresh model or reapply.                                                                                                               |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-app-tam-06`                                                                                                                                                              |
| Red if       | Editing one default's region changes what the next default paints.                                                                                                            |
| Mutation     | Return `preset.params.regions` without `structuredClone` in `createPresetModel`.                                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `createDefaultModel > is stable: two defaults are equal and share nothing`

### RISK-app-tam-05 — An uppercase fill colour is not lower-cased on parse

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                          |
| Failure      | A shared link or payload restores a fill with its base `color` still upper-case instead of the normalised stored form, so the recipient edits a different model. |
| Impact       | 3 (Moderate): the shared model's fill differs from its normalised stored form, so the user notices a wrong fill on inspection; a fresh link or re-edit recovers. |
| Likelihood   | 2 (Unlikely): needs a hand-edited, foreign or older payload carrying a non-normalised fill; the editor writes the normalised form today.                         |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-app-tam-02`                                                                                                                                                 |
| Red if       | A valid `#p=` or `parseModel` fill comes back with its `color` still upper-case.                                                                                 |
| Mutation     | In `parseShapeFill` (`src/model/parse.ts`), store `color: value.color` without `.toLowerCase()`, so the normalised stored form keeps upper-case colours.         |
| Verified     | read, 2026-12-30                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-05 parseModel stores the normalised fill form > lower-cases an uppercase colour and the ramp stops`
- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > normalises an uppercase colour on the wire`

### RISK-app-tam-06 — The y axis is not logarithmic

| Field        | Value                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                       |
| Failure      | The people axis is mapped linearly, so halfway up is 500 people instead of `10^1.5`; every marker, region and tick sits at the wrong height. |
| Impact       | 3 (Moderate): The whole sheet's vertical reading is wrong; a reload cannot recover it.                                                       |
| Likelihood   | 2 (Unlikely): needs a mapping change; the axis is one function.                                                                              |
| Tier         | medium                                                                                                                                       |
| Requirements | `REQ-app-tam-07`                                                                                                                             |
| Red if       | `toScreenY(10 ** 1.5)` is not the vertical midpoint, or the inverse does not return every tick.                                              |
| Mutation     | Replace the `Math.log10` ratio in `toScreenY` with a linear `(y - min) / (max - min)`.                                                       |
| Verified     | read, 2026-12-01                                                                                                                             |
| Status       | tested                                                                                                                                       |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/geometry.test.ts` —
  `axes > maps x linearly and y logarithmically, and the inverse lands on every tick`

### RISK-app-tam-07 — The regions and avoid zones do not tile the plane

| Field        | Value                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                         |
| Failure      | A point falls in no region and no avoid zone, or in both, so a press selects nothing or a marker's region colour is ambiguous. |
| Impact       | 3 (Moderate): A press or a marker paints the wrong thing; the user can pick another point but the sheet is lying.              |
| Likelihood   | 2 (Unlikely): needs a preset boundary edit; the two presets' polygons are hand-written.                                        |
| Tier         | medium                                                                                                                         |
| Requirements | `REQ-app-tam-08`, `REQ-app-tam-09`                                                                                             |
| Red if       | A sampled point is in both a region and an avoid zone, or in neither.                                                          |
| Mutation     | Make `isPointInPolygon` return true for the first region for every point, or change a preset boundary.                         |
| Verified     | read, 2026-12-01                                                                                                               |
| Status       | tested                                                                                                                         |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/geometry.test.ts` —
  `mindsetAt > tiles the plane: every point is in exactly one region or one avoid zone`

### RISK-app-tam-08 — The grid omits the logarithmic subdivisions

| Field        | Value                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                   |
| Failure      | The y grid draws only the labelled ticks instead of every 1–9, 10–90, 100–900 and 1000 rule, so the axis no longer reads as a log scale. |
| Impact       | 3 (Moderate): The scale is misread; the user cannot estimate between ticks, and the error is visible.                                    |
| Likelihood   | 2 (Unlikely): needs a `yGridValues` change; the function is pure and one place.                                                          |
| Tier         | medium                                                                                                                                   |
| Requirements | `REQ-app-tam-07`                                                                                                                         |
| Red if       | The grid values are only `AXIS_Y.ticks`, or a decade contributes fewer than nine subdivisions.                                           |
| Mutation     | Return `AXIS_Y.ticks` from `yGridValues` instead of the `steps × decades` list.                                                          |
| Verified     | read, 2026-12-01                                                                                                                         |
| Status       | tested                                                                                                                                   |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/geometry.test.ts` —
  `yGridValues > covers every log subdivision inside the axis, sorted`

### RISK-app-tam-09 — The title's 28 px top blank drifts on a title-role size change

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                    |
| Failure      | The title's ink top is not the sheet's padding, so a title size change opens a dead band or clips the title.                                                              |
| Impact       | 3 (Moderate): The frame visibly does not hug the sheet; every style can drift.                                                                                            |
| Likelihood   | 2 (Unlikely): needs a layout/title-role edit; the fixed band is the guard.                                                                                                |
| Tier         | medium                                                                                                                                                                    |
| Requirements | `REQ-app-tam-11`                                                                                                                                                          |
| Red if       | A style's title ink top is not 28 px below the frame.                                                                                                                     |
| Mutation     | In `titleBaseline` (`src/render/layout.ts`), replace `band * TITLE_INK_TOP + size * INK_ASCENT` with a fixed baseline, so the top blank no longer follows the title size. |
| Verified     | read, 2026-12-30                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > puts the top blank at the sheet’s padding for every role size`
- gui — `apps/test-automation-mindsets/tests/e2e/layout.spec.ts` —
  `RISK-app-tam-09 the frame keeps its padding > the frame keeps its padding above the title`

### RISK-app-tam-10 — The sheet width depends on the model

| Field        | Value                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                              |
| Failure      | A wider model or a different preset changes the sheet's width or plot, so the export and the canvas stop being one fixed drawing.                   |
| Impact       | 3 (Moderate): The drawing and the export drift; every style's layout assumptions break.                                                             |
| Likelihood   | 2 (Unlikely): needs a layout edit; the width is model-independent by construction.                                                                  |
| Tier         | medium                                                                                                                                              |
| Requirements | `REQ-app-tam-11`                                                                                                                                    |
| Red if       | Full and Simplified, or a six-region model and the default, produce different widths or plot boxes.                                                 |
| Mutation     | Add `model.regions.length` or the first region's second boundary x (`model.regions[0].boundary[1].x`) to `layoutSheet`'s width.                     |
| Verified     | probe (pnpm --filter @repo/app-test-automation-mindsets exec vitest run tests/unit/render.test.ts -t "layoutSheet", red on both halves), 2026-12-04 |
| Status       | tested                                                                                                                                              |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > is a fixed drawing: the width does not depend on the model`
- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > is a fixed drawing: a six-region model does not widen the sheet`

### RISK-app-tam-11 — A region fills with the style ramp instead of the author's colour

| Field        | Value                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                            |
| Failure      | A region with a stored custom colour paints the style's ramp at its index, so the author's picked colour disappears on the canvas and the export. |
| Impact       | 3 (Moderate): The region is visibly wrong; the user can re-pick the colour.                                                                       |
| Likelihood   | 3 (Possible): every region with an override passes through this resolution.                                                                       |
| Tier         | medium                                                                                                                                            |
| Requirements | `REQ-app-tam-19`                                                                                                                                  |
| Red if       | A region with `fills[id].colorCustom` paints the style's ramp colour.                                                                             |
| Mutation     | Make `regionShape` ignore `model.fills` and always return the ramp colour.                                                                        |
| Verified     | read, 2026-12-01                                                                                                                                  |
| Status       | tested                                                                                                                                            |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `paint > lets an author’s colour win outright`

### RISK-app-tam-12 — A region's fill alpha is not written to the fill

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                               |
| Failure      | The picker's alpha is not written as the region path's `fill-opacity`, so the fill stays opaque instead of the stored alpha.                         |
| Impact       | 3 (Moderate): The region is visibly wrong; the user can re-pick the alpha.                                                                           |
| Likelihood   | 2 (Unlikely): needs an override with an `opacity` value.                                                                                             |
| Tier         | medium                                                                                                                                               |
| Requirements | `REQ-app-tam-19`                                                                                                                                     |
| Red if       | A region with stored `opacity: 0.4` paints at `fill-opacity` other than `0.4`.                                                                       |
| Mutation     | In `appendRegions` (`src/render/regions.ts`), write the region's opacity as `stroke-opacity` instead of `fill-opacity`, so `fill-opacity` is absent. |
| Verified     | read, 2026-12-30                                                                                                                                     |
| Status       | tested                                                                                                                                               |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `RISK-app-tam-12 a region paints at the alpha the picker stored`

### RISK-app-tam-13 — A fill picked on one region is committed to the selected region

| Field        | Value                                                                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                      |
| Failure      | A colour or fill picked on region A is written to whatever is selected when the picker closes, so a press on region B to dismiss the picker repaints B and leaves A unchanged.                                                                              |
| Impact       | 3 (Moderate): The wrong region is repainted; the author has to find the right one and re-pick.                                                                                                                                                              |
| Likelihood   | 3 (Possible): picking a fill and dismissing the picker with a press on another region is an ordinary editing sequence.                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                      |
| Requirements | `REQ-app-tam-19`                                                                                                                                                                                                                                            |
| Red if       | After choosing a colour on region A and pressing region B to dismiss, B carries the colour and A does not.                                                                                                                                                  |
| Mutation     | In `select()`, replace the `syncDraft()` call with `if (state.draft === undefined) syncDraft(); else state.draftTarget = next;`, so a dismissing press keeps the in-flight draft and retargets it, and the deferred commit writes it to the pressed region. |
| Verified     | probe (pnpm --filter @repo/app-test-automation-mindsets exec playwright test tests/e2e/fills.spec.ts -g "the dismissing press commits to the region it opened on", red), 2026-12-03                                                                         |
| Status       | tested                                                                                                                                                                                                                                                      |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `RISK-app-tam-13 the dismissing press commits to the region it opened on`

### RISK-app-tam-14 — A gradient picked for a region never paints it

| Field        | Value                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                                             |
| Failure      | Choosing the Gradient tab and a custom gradient for a region leaves the region on the style's solid paint, or drops the stops on the next reselect, because the region path is wired only for a colour or a hatch. |
| Impact       | 3 (Moderate): The chosen fill is visibly missing; the author can re-pick or choose a solid.                                                                                                                        |
| Likelihood   | 3 (Possible): the Gradient tab is offered for a region, so a user who wants a ramp reaches it.                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                             |
| Requirements | `REQ-app-tam-19`                                                                                                                                                                                                   |
| Red if       | After choosing Gradient and a custom gradient, the region's `fill` is not `url(#tam-grad-…)`, or no matching `linearGradient` def exists.                                                                          |
| Mutation     | In `regionPaint`, spread `regionShape(model, style, region, index, isDark)` with `gradientColors: undefined`, so the region keeps the style's solid paint.                                                         |
| Verified     | probe (pnpm --filter @repo/app-test-automation-mindsets exec playwright test tests/e2e/fills.spec.ts -g "a region takes a custom gradient", red), 2026-12-03                                                       |
| Status       | tested                                                                                                                                                                                                             |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `RISK-app-tam-14 a region takes a custom gradient`

### RISK-app-tam-15 — A marker plate is not clamped to the sheet

| Field        | Value                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                             |
| Failure      | A marker near the right or bottom edge draws its plate past the SVG, so part of the text is outside the drawing and the export clips it.                                           |
| Impact       | 3 (Moderate): The marker is partly unreadable; the author can drag it back.                                                                                                        |
| Likelihood   | 2 (Unlikely): needs a marker at an edge with a long label.                                                                                                                         |
| Tier         | medium                                                                                                                                                                             |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                   |
| Red if       | A plate's `x + width` or `y + height` is past the SVG's bounds.                                                                                                                    |
| Mutation     | Remove `clampBox` from `measureMarker`; the plate then leaves the sheet at both the right and bottom edges.                                                                        |
| Verified     | probe (pnpm --filter @repo/app-test-automation-mindsets exec vitest run tests/unit/marker-layout.test.ts -t "clamps the plate inside the SVG at the bottom edge", red), 2026-12-04 |
| Status       | tested                                                                                                                                                                             |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `measureMarker > clamps the plate inside the SVG at the bottom edge, not the plot`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-15 keeps a long plate inside the SVG at the right edge`

### RISK-app-tam-16 — A long marker label overflows its plate

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                             |
| Failure      | The measured text wraps to more than three lines or never ellipsises, so the words spill past the plate or the plate grows past its maximum width. |
| Impact       | 3 (Moderate): The marker overlaps its neighbours and is hard to read; the author can shorten it.                                                   |
| Likelihood   | 3 (Possible): a long suite name is an ordinary marker.                                                                                             |
| Tier         | medium                                                                                                                                             |
| Requirements | `REQ-app-tam-10`                                                                                                                                   |
| Red if       | A long label yields more than three lines, no trailing ellipsis, or a plate wider than the documented maximum.                                     |
| Mutation     | Return every wrapped line from `measureLines` without the three-line/ellipsis branch.                                                              |
| Verified     | read, 2026-12-01                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `measureMarker > wraps to three lines and ellipsises the overflow`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-16 a long suite name stays one bounded plate and is announced`

### RISK-app-tam-17 — A default marker paints the ink instead of its region's colour

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                               |
| Failure      | A marker with no fill of its own paints the canvas ink instead of the colour of the region its centre sits in, so all default markers look the same. |
| Impact       | 3 (Moderate): The marker loses its region identity; the author can pick a colour by hand.                                                            |
| Likelihood   | 3 (Possible): every default marker passes through this resolution.                                                                                   |
| Tier         | medium                                                                                                                                               |
| Requirements | `REQ-app-tam-10`                                                                                                                                     |
| Red if       | A default marker in `cherry-pick` paints the ink or another region's colour.                                                                         |
| Mutation     | Make `markerGroundColor` return `palette.markerInk` unconditionally.                                                                                 |
| Verified     | read, 2026-12-01                                                                                                                                     |
| Status       | tested                                                                                                                                               |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `markerColors > paints a marker with no fill on its region's colour`

### RISK-app-tam-18 — The marker picker offers Pattern and its scale control

| Field        | Value                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                         |
| Failure      | The marker picker offers Pattern (and a pattern scale control), so a pick writes a field the plate never paints and the marker does not change.                                                |
| Impact       | 3 (Moderate): The pick looks applied but the plate stays the same; the author has to work around it.                                                                                           |
| Likelihood   | 3 (Possible): a marker in a pattern-mode style or a stored legacy hatch reaches it.                                                                                                            |
| Tier         | medium                                                                                                                                                                                         |
| Requirements | `REQ-app-tam-10`, `REQ-app-tam-19`                                                                                                                                                             |
| Red if       | The marker picker shows a Pattern tab or hands back the pattern scale control.                                                                                                                 |
| Mutation     | In `markerPickerFills` (`src/editor/domain/marker.ts`), return `fills` unchanged instead of clearing `patterns` and dropping `pattern`, so the Pattern tab and scale control reach the picker. |
| Verified     | read, 2026-12-30                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                         |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-18 the marker picker offers Colour and Gradient but never Pattern`
- unit — `apps/test-automation-mindsets/tests/unit/marker-fills.test.ts` —
  `RISK-app-tam-18 the marker fill policy > hands the marker picker no pattern scale control`

### RISK-app-tam-19 — A marker's text falls below 4.5:1 on its plate

| Field        | Value                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                      |
| Failure      | The plate's ink is chosen without the contrast guard, so a default or dark author's fill leaves the words below 4.5:1 and a reader cannot read the suite. |
| Impact       | 3 (Moderate): The marker's text is unreadable for a low-vision reader; the author can pick a lighter fill.                                                |
| Likelihood   | 2 (Unlikely): needs a style whose own pair fails or an author's dark fill.                                                                                |
| Tier         | medium                                                                                                                                                    |
| Requirements | `REQ-app-tam-10`, `REQ-app-tam-22`                                                                                                                        |
| Red if       | A default plate's ink/ground pair is below 4.5:1 in any style/theme, or a dark author's fill keeps a dark text.                                           |
| Mutation     | Make `pickInk` return the first candidate without the `contrastRatio` check.                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                          |
| Status       | tested                                                                                                                                                    |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `markerColors > gives every style's default plate a ≥ 4.5:1 pair in both themes`
- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `flips the ink for a dark picked fill`

### RISK-app-tam-20 — A region icon is invisible on its fill in a dark style

| Field        | Value                                                                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                                                                         |
| Failure      | A grounded region label's icon is painted in the plane's ink (or directly on the region's fill) instead of the label's own ground, so in a dark style whose fill is cream or yellow the glyph vanishes and the region loses its second name. |
| Impact       | 3 (Moderate): A region is identified by its icon and its name; the icon is gone until the style or theme changes, so the second name is lost until a code fix.                                                                               |
| Likelihood   | 2 (Unlikely): every grounded style seats its icon on a chip-coloured disc in the label's text colour today (`iconSeat`); a renderer or label-style edit is needed to remove the seat or paint the plane ink again.                           |
| Tier         | medium                                                                                                                                                                                                                                       |
| Requirements | `REQ-app-tam-20`, `REQ-app-tam-22`, `REQ-pkg-styles-07`                                                                                                                                                                                      |
| Red if       | A grounded region label's glyph is painted in the plane's `regionLabel`/ink instead of the label's text colour (whether the seat is missing or the glyph ignores `textColor`), so it falls below 3:1 on a cream or yellow dark fill.         |
| Mutation     | Make `iconSeat` return `undefined` for every style, so the grounded glyph paints the plane's `regionLabel` on the fill.                                                                                                                      |
| Verified     | read, 2026-12-03                                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                                       |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/style.test.ts` —
  `RISK-app-tam-20 seats every grounded icon on its label ground`
- gui — `apps/test-automation-mindsets/tests/e2e/icons.spec.ts` —
  `RISK-app-tam-20 the de-stijl dark icon takes the words colour on its seat`

### RISK-app-tam-21 — Editing flags leak into the exported SVG

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                             |
| Failure      | The download renders with `isEditing` on, so the `editable-text` class or an empty-field editing hint lands in the downloaded file.                |
| Impact       | 4 (Major): The shared file contains editing UI the user cannot remove from the image; a fresh export is needed.                                    |
| Likelihood   | 2 (Unlikely): the export path calls a fresh `renderSheet` with editing off; a leak needs an editing flag to be passed through.                     |
| Tier         | high                                                                                                                                               |
| Requirements | `REQ-app-tam-04`, `REQ-app-tam-10`, `REQ-app-tam-16`                                                                                               |
| Red if       | A downloaded SVG contains `class="editable-text` or an editing hint (`empty-hint`).                                                                |
| Mutation     | In `src/builder.ts`'s `exportSheet.render`, pass `isEditing: true` to `renderSheet`, so the export carries the editing class and empty-field hint. |
| Verified     | read, 2026-12-30                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-21 the SVG export carries no editing overlay`

### RISK-app-tam-22 — The exported SVG omits the attribution URL

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                         |
| Failure      | The download carries no builder URL, so the exported file cannot lead a viewer back to the app and the root export contract's attribution promise is broken on every download. |
| Impact       | 3 (Moderate): The downloaded artifact is missing its credit; the user notices only on inspection and needs a fresh export.                                                     |
| Likelihood   | 2 (Unlikely): the renderer appends the attribution on every flagged export and the loader sets that flag, so a missing URL needs a code edit or a dropped flag.                |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-06`                                                                                                                                                                       |
| Red if       | A downloaded SVG carries no builder URL.                                                                                                                                       |
| Mutation     | Make `appendAttribution` return early.                                                                                                                                         |
| Verified     | read, 2026-12-02                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-22 / RISK-app-tam-27 / RISK-app-tam-36 the export carries its attribution and every text names its face`

### RISK-app-tam-23 — The dark export colour mode never reaches the file

| Field        | Value                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                   |
| Failure      | The dialog's Dark choice changes the checkbox but not the produced file, so a user who asked for a dark export receives the light sheet. |
| Impact       | 3 (Moderate): The wrong output is noticed on inspection; a fresh export is needed.                                                       |
| Likelihood   | 2 (Unlikely): needs the option to be chosen and the request to be dropped between the dialog and the render.                             |
| Tier         | medium                                                                                                                                   |
| Requirements | `REQ-06`                                                                                                                                 |
| Red if       | A downloaded file produced with the dark option is identical to the light one.                                                           |
| Mutation     | Pass `isDark: false` unconditionally from `exportSheet.render`.                                                                          |
| Verified     | read, 2026-12-02                                                                                                                         |
| Status       | tested                                                                                                                                   |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-23 / RISK-app-tam-24 the downloaded file honours the colour mode and the transparent background`

### RISK-app-tam-24 — The transparent background option never reaches the file

| Field        | Value                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                        |
| Failure      | The dialog's Transparent choice changes the checkbox but not the produced file, so a user who asked for a transparent export receives the style's background. |
| Impact       | 3 (Moderate): The wrong output is noticed on inspection; a fresh export is needed.                                                                            |
| Likelihood   | 2 (Unlikely): needs the option to be chosen and the request to be dropped between the dialog and the render.                                                  |
| Tier         | medium                                                                                                                                                        |
| Requirements | `REQ-06`                                                                                                                                                      |
| Red if       | A downloaded file produced with the transparent option still paints the style's background.                                                                   |
| Mutation     | Pass `isTransparent: false` unconditionally from `exportSheet.render`.                                                                                        |
| Verified     | read, 2026-12-02                                                                                                                                              |
| Status       | tested                                                                                                                                                        |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-23 / RISK-app-tam-24 the downloaded file honours the colour mode and the transparent background`

### RISK-app-tam-25 — A hidden title still appears in the export

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                         |
| Failure      | Unchecking "Include title" leaves the title in the downloaded SVG or PNG, or leaves its band so the sheet does not shrink.                     |
| Impact       | 4 (Major): The downloaded sheet contains text the user removed and notices on inspection; a fresh export is needed.                            |
| Likelihood   | 3 (Possible): both options are on by default in both dialogs.                                                                                  |
| Tier         | high                                                                                                                                           |
| Requirements | `REQ-app-tam-24`                                                                                                                               |
| Red if       | A hidden title still appears in the downloaded file, or the sheet keeps its title band.                                                        |
| Mutation     | In `layoutSheet` (`src/render/layout.ts`), ignore `shouldIncludeTitle` in `hasTitle`, so an unchecked title still reserves and draws its band. |
| Verified     | read, 2026-12-30                                                                                                                               |
| Status       | tested                                                                                                                                         |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-25 hiding the title drops it from the SVG and PNG exports`

### RISK-app-tam-26 — The PNG size hint disagrees with the downloaded file

| Field        | Value                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                   |
| Failure      | The dialog promises one size but the PNG's `IHDR` carries another, so a user sizing a slide around the hint gets a different image.      |
| Impact       | 3 (Moderate): The output does not fit its planned space; a fresh export at the right width is needed.                                    |
| Likelihood   | 2 (Unlikely): needs a `measure`/render divergence; both read the same layout.                                                            |
| Tier         | medium                                                                                                                                   |
| Requirements | `REQ-06`                                                                                                                                 |
| Red if       | The PNG's width or height differs from the size hint.                                                                                    |
| Mutation     | Add `measure: () => ({ width: 1200, height: 800 })` to the `exportSheet` block in `src/builder.ts`, so the hint and the render disagree. |
| Verified     | read, 2026-12-04                                                                                                                         |
| Status       | tested                                                                                                                                   |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-26 the PNG is exactly the size the dialog promised`

### RISK-app-tam-27 — A non-region text node in the export names no face

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                        |
| Failure      | The downloaded SVG carries a title, axis, marker or legend text without a `font-family`, so a viewer with no page to inherit from paints it in a fallback serif and the file looks different from the editor. |
| Impact       | 4 (Major): The export is wrong in a way the user notices on inspection; a fresh export is needed.                                                                                                             |
| Likelihood   | 1 (Remote): needs a text node to lose its face in a code change; the region-label case would stay green.                                                                                                      |
| Tier         | medium                                                                                                                                                                                                        |
| Requirements | `REQ-app-tam-16`, `REQ-06`                                                                                                                                                                                    |
| Red if       | Any `<text>` tag in the downloaded SVG has no `font-family`.                                                                                                                                                  |
| Mutation     | Drop the `font-family` from `appendTitle`'s `font` spread.                                                                                                                                                    |
| Verified     | read, 2026-12-02                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                        |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-22 / RISK-app-tam-27 / RISK-app-tam-36 the export carries its attribution and every text names its face`

### RISK-app-tam-28 — A committed region name does not survive the share round-trip

| Field        | Value                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                 |
| Failure      | Editing a region's name in place writes the old label or only the rendered text, so a reload restores the preset's name and the author loses the edit. |
| Impact       | 3 (Moderate): The edit is visibly lost; the author retypes it.                                                                                         |
| Likelihood   | 3 (Possible): every region rename takes this path.                                                                                                     |
| Tier         | medium                                                                                                                                                 |
| Requirements | `REQ-app-tam-21`                                                                                                                                       |
| Red if       | After renaming a region and reloading its share link, the old label returns.                                                                           |
| Mutation     | Make the `region-label` writer a no-op in `createInlineEditing`.                                                                                       |
| Verified     | read, 2026-12-01                                                                                                                                       |
| Status       | tested                                                                                                                                                 |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-28 a region name is editable and survives the round trip`

### RISK-app-tam-29 — A marker edited down to nothing is kept

| Field        | Value                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                      |
| Failure      | A marker placed and left blank, or an existing marker whose text is cleared, stays on the sheet as an empty suite instead of being dropped. |
| Impact       | 3 (Moderate): The model carries a marker the author does not want; the next export/share shows an empty plate.                              |
| Likelihood   | 3 (Possible): a placement is typed into, and a clear-to-blank edit is ordinary.                                                             |
| Tier         | medium                                                                                                                                      |
| Requirements | `REQ-app-tam-10`                                                                                                                            |
| Red if       | A blank marker survives a commit (placement or edit-down-to-nothing).                                                                       |
| Mutation     | Remove the blank-marker sweep from `createInlineEditing`'s `render`/`onCommit`.                                                             |
| Verified     | read, 2026-12-01                                                                                                                            |
| Status       | tested                                                                                                                                      |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-29 editing an existing marker down to nothing drops it`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-29 a second placement drops a blank first marker and centres the second`

### RISK-app-tam-30 — A press on another field leaves the open marker editor uncommitted

| Field        | Value                                                                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                                                                                                                                                   |
| Failure      | With a marker's inline editor open and text typed, a press on another editable field (the title) leaves the second field's editor closed: the press does not commit the first editor before dispatch, and the shared editor's start is a no-op while one is active; the author has to press again after the blur commit. |
| Impact       | 2 (Minor): The title editor does not open on the press, so the author has to press again; the first edit commits on blur and nothing is lost.                                                                                                                                                                            |
| Likelihood   | 3 (Possible): a second edit made while a marker's editor is open is a normal but uncommon sequence.                                                                                                                                                                                                                      |
| Tier         | low                                                                                                                                                                                                                                                                                                                      |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                                                                                                                                                         |
| Red if       | Pressing another editable field while a marker's editor is open leaves no second editor open on that press.                                                                                                                                                                                                              |
| Mutation     | Remove the editor.commitActive() call from didDeferPressToEditor (packages/ui/src/canvas-pointer/dispatch.ts:78), so the open marker editor is not committed before dispatch and the second field's start no-ops while the first editor stays active.                                                                    |
| Verified     | probe (pnpm --filter @repo/app-test-automation-mindsets exec playwright test tests/e2e/markers.spec.ts, red), 2026-12-22                                                                                                                                                                                                 |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                 |

**Tests**

### RISK-app-tam-31 — A repaint inside a repaint leaves the editor on a detached sheet

| Field        | Value                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                                                               |
| Failure      | A commit fired by the open editor's removal triggers a second paint from inside the first; the outer paint lands last and `state.svg` names a sheet that is no longer on the page, so every later press maps through a stale matrix. |
| Impact       | 3 (Moderate): Clicks stop landing on the sheet; a reload recovers the page but loses the edit context.                                                                                                                               |
| Likelihood   | 2 (Unlikely): needs a repaint during an open editor, such as a hashchange.                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                               |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                                                                     |
| Red if       | After a repaint that lands while the sheet is being replaced, the next press does not land a marker at the pointer.                                                                                                                  |
| Mutation     | Remove the `isRendering`/`isDirty` guard from `createRenderer.render`.                                                                                                                                                               |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                               |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-31 a repaint that lands inside a repaint keeps the sheet on the page`

### RISK-app-tam-32 — The colour picker holds the canvas hostage after a fill

| Field        | Value                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                          |
| Failure      | After a fill is picked and the picker dismissed, a press on another region no longer changes the selection because a picker "open" guard still withholds every canvas press; the editor stays on the first region until reload. |
| Impact       | 3 (Moderate): The editor stops selecting; the author loses the in-progress work and reloads.                                                                                                                                    |
| Likelihood   | 2 (Unlikely): needs a guard to survive the picker's close; the current pointer path has none.                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                          |
| Requirements | `REQ-app-tam-19`                                                                                                                                                                                                                |
| Red if       | After a fill has been picked and dismissed, a press on another region leaves the selection on the first region instead of selecting the pressed one.                                                                            |
| Mutation     | In `onPointerDown`, return early whenever `state.draft !== undefined` (a guard that withholds canvas presses once the picker holds a draft), so every press after a fill is swallowed.                                          |
| Verified     | read, 2026-12-03                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                          |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `RISK-app-tam-32 the canvas still selects after the picker has been used`

### RISK-app-tam-33 — The selection outline is invisible in an ink-outlined style

| Field        | Value                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                           |
| Failure      | The selected region's dashed ink line is drawn directly on a style whose region border is the same ink, so the selection has no visible outline. |
| Impact       | 3 (Moderate): The author cannot tell which region is selected and edits the wrong one.                                                           |
| Likelihood   | 2 (Unlikely): needs an ink-outlined style and a selected region.                                                                                 |
| Tier         | medium                                                                                                                                           |
| Requirements | `REQ-app-tam-08`                                                                                                                                 |
| Red if       | A selected region in an ink-outlined style draws no `data-selection-halo` casing under the dashed line.                                          |
| Mutation     | Remove the `data-selection-halo` path from `appendRegions`.                                                                                      |
| Verified     | read, 2026-12-01                                                                                                                                 |
| Status       | tested                                                                                                                                           |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `RISK-app-tam-33 / RISK-app-tam-59 a region takes a custom hatch (classic)`

### RISK-app-tam-34 — A view toggle does not travel in the share link

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                        |
| Failure      | The avoid-zone or region-label toggle changes the current canvas but not the stored model, so a copied link reopens on the defaults and the recipient sees a different sheet. |
| Impact       | 3 (Moderate): The shared link does not reproduce the author's view; a fresh link is needed.                                                                                   |
| Likelihood   | 3 (Possible): every toggle use reaches it.                                                                                                                                    |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-app-tam-14`                                                                                                                                                              |
| Red if       | After toggling and copying the link, a reload loses the toggle.                                                                                                               |
| Mutation     | Store the toggles in session state instead of `model.view` in `setView`.                                                                                                      |
| Verified     | read, 2026-12-01                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/toolbar.spec.ts` —
  `RISK-app-tam-34 both toggles travel in the share link`
- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `view > RISK-app-tam-34 merges one toggle at a time into the payload`

### RISK-app-tam-35 — A six-region model is rejected or truncated

| Field        | Value                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                       |
| Failure      | The requirements promise a model with six regions still parses and answers, but the parse or the render assumes the five shipped regions, so a custom link loses its sixth. |
| Impact       | 4 (Major): The custom model is rejected or partly drawn, so the author cannot share it; a fresh link or manual repair is needed.                                            |
| Likelihood   | 1 (Remote): only a hand-crafted or future link carries six regions; the editor cannot add one.                                                                              |
| Tier         | medium                                                                                                                                                                      |
| Requirements | `REQ-app-tam-08`                                                                                                                                                            |
| Red if       | A six-region model fails `parseModel` or renders five regions.                                                                                                              |
| Mutation     | In `parseRegions`, reject when `regions.length > 5` (or slice the render's region list to five).                                                                            |
| Verified     | read, 2026-12-03                                                                                                                                                            |
| Status       | tested                                                                                                                                                                      |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` — "RISK-app-tam-35 a six-region
  model still parses and still answers > keeps the sixth region through parseModel and answers it
  from mindsetAt"
- gui — `apps/test-automation-mindsets/tests/e2e/smoke.spec.ts` — "RISK-app-tam-35 a six-region
  model draws six regions, labels and paint defs"

### RISK-app-tam-36 — The export's attribution caption is clipped out of the file

| Field        | Value                                                                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                      |
| Failure      | The export reserves no strip below the frame, or the caption's baseline moves past the strip, so the builder URL is outside the `viewBox` and the visible download carries no credit even though the text is in the markup. |
| Impact       | 3 (Moderate): The downloaded artifact is missing its credit; the user notices only on inspection and needs a fresh export after the geometry is fixed.                                                                      |
| Likelihood   | 2 (Unlikely): the strip is one layout constant and the caption one offset; a layout or attribution edit is needed to move either.                                                                                           |
| Tier         | medium                                                                                                                                                                                                                      |
| Requirements | `REQ-06`, `REQ-app-tam-11`                                                                                                                                                                                                  |
| Red if       | The flagged layout's `height - frameHeight` is not `18`, or the exported caption's `y` is not `viewBoxHeight - 6` / is not inside the `viewBox`, so the URL is clipped from the visible file.                               |
| Mutation     | In `layoutSheet`, change `contentHeight + (options.shouldDrawAttribution === true ? 18 : 0)` to `contentHeight` (or `? 0 : 0`), so the export reserves no strip and the caption falls outside the `viewBox`.                |
| Verified     | read, 2026-12-03                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                      |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > reserves an 18 px strip for the attribution and leaves the frame height alone`
- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-22 / RISK-app-tam-27 / RISK-app-tam-36 the export carries its attribution and every text names its face`

### RISK-app-tam-37 — A stored marker opacity outside the shared bounds erases or overpaints the plate

| Field        | Value                                                                                                                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                     |
| Failure      | A marker fill stored with `opacity: 0` paints the plate fully transparent (a gradient `fill-opacity` of `0`, or a solid composite equal to the paper), and a value above `1` reaches the gradient attribute raw, so a crafted or foreign share link loses the marker body. |
| Impact       | 3 (Moderate): The marker's body is visibly wrong or missing; the author can re-pick the fill or reopen a good link.                                                                                                                                                        |
| Likelihood   | 2 (Unlikely): the picker writes a bounded value, but the parser stores any finite one, so a hand-edited or foreign share link reaches it.                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-app-tam-19`, `REQ-pkg-styles-03`                                                                                                                                                                                                                                      |
| Red if       | A marker fill with stored `opacity: 0` paints the body at `0` (gradient `fill-opacity="0"` or a solid ground equal to the paper), or a stored `5` paints raw `5`, instead of the shared `0.05`–`1` bounds.                                                                 |
| Mutation     | Make `markerOpacity` return `marker.fill?.opacity ?? 1` instead of routing the stored fill through `shapeOpacity(marker.fill, 1)`, so the raw value reaches both plate shapes.                                                                                             |
| Verified     | read, 2026-12-03                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `clamps a marker’s stored fill opacity to the shared bounds (RISK-app-tam-37)`
- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `clamps a stored zero opacity before compositing the solid plate`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-37 a stored marker opacity is clamped on the gradient plate`

### RISK-app-tam-38 — Deleting the selected marker while its colour picker is open leaves the picker on a dead target

| Field        | Value                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                    |
| Failure      | Pressing `Delete`/`Backspace` on the selected marker while its colour picker is open removes the marker but leaves the picker and the colour trigger mounted on the deleted target, so the close-time commit and every later edit are written to nothing. |
| Impact       | 3 (Moderate): The picker shows a target that is gone and silently drops edits; the author can click away or reload, but the editing session is interrupted.                                                                                               |
| Likelihood   | 3 (Possible): deleting a marker while its colour picker is open is a normal but uncommon tool sequence.                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                    |
| Requirements | `REQ-app-tam-19`                                                                                                                                                                                                                                          |
| Red if       | After deleting the selected marker with its picker open, the marker is gone but the popover and the colour trigger remain.                                                                                                                                |
| Mutation     | Remove the `syncDraft()` call from `deleteSelected` (`src/editor/selection.ts:172`), so the deleted target keeps the in-flight draft and `syncToolbar` leaves the picker open.                                                                            |
| Verified     | read, 2026-12-03                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                    |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `RISK-app-tam-38 deleting the selected marker while its picker is open leaves no draft`

### RISK-app-tam-39 — Undo leaves the colour picker's draft on the undone value

| Field        | Value                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                               |
| Failure      | After an authored fill edit, undo restores the model but not the picker's draft: the sheet paints the restored colour while the colour trigger and the next picker close still carry the undone fill, so the undo is written back as a new override. |
| Impact       | 3 (Moderate): The undone edit reappears and the region is frozen to an override; the author can undo again or re-pick.                                                                                                                               |
| Likelihood   | 4 (Likely): pressing undo after a colour edit is an ordinary path.                                                                                                                                                                                   |
| Tier         | high                                                                                                                                                                                                                                                 |
| Requirements | `REQ-app-tam-19`                                                                                                                                                                                                                                     |
| Red if       | After undo, the sheet paints the pre-edit colour while the colour trigger still shows the undone fill, or reopening and closing the picker writes that fill back.                                                                                    |
| Mutation     | Remove the `if (model() !== renderedModel) { … }` rebuild from `createEditor`'s `render`, so the model is replaced but `state.draft` is not cleared and reseeded.                                                                                    |
| Verified     | read, 2026-12-03                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                               |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `RISK-app-tam-39 undo rebuilds the picker draft and the next close does not restore the undone fill`

### RISK-app-tam-40 — A style or theme switch leaves the colour picker on the previous ramp

| Field        | Value                                                                                                                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                                                                                             |
| Failure      | With a region selected and no fill override, switching style or theme repaints the sheet but leaves the picker's pristine draft seeded from the previous style's ramp; the trigger and the picker show the old colour, and pressing Enter writes that old ramp as an override, so the region stops following later style switches. |
| Impact       | 3 (Moderate): The trigger and picker disagree with the sheet, and a commit freezes the region on the wrong colour; the author can re-pick or undo.                                                                                                                                                                                 |
| Likelihood   | 4 (Likely): selecting a region and switching style or theme is an ordinary path.                                                                                                                                                                                                                                                   |
| Tier         | high                                                                                                                                                                                                                                                                                                                               |
| Requirements | `REQ-app-tam-19`                                                                                                                                                                                                                                                                                                                   |
| Red if       | After selecting a no-override region and switching style or theme, the colour trigger or the opened picker still shows the previous ramp while the region paints the new one.                                                                                                                                                      |
| Mutation     | Remove `selection.syncChrome();` from `createEditor`'s `render` (`src/editor/compose.ts:24`, call at `:30`), so the pristine draft survives the style/theme switch and `syncToolbar` seeds the trigger from the old ramp.                                                                                                          |
| Verified     | read, 2026-12-03                                                                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                                                                             |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `RISK-app-tam-40 a style or theme switch re-seeds a pristine region draft`

### RISK-app-tam-41 — The sheet boots without its avoid zones or vector icons

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                         |
| Failure      | A boot-time render skips the avoid-zone pass or draws an icon as a character, so a fresh page shows fewer than three avoid zones and an emoji where the sheet promises a path. |
| Impact       | 3 (Moderate): the first screen is missing named regions or an icon is unreadable; toggling the zones on again or reloading does not recover until the renderer is fixed.       |
| Likelihood   | 2 (Unlikely): only an edit to the renderer reaches it; the default sheet draws both today.                                                                                     |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-app-tam-01`                                                                                                                                                               |
| Red if       | A fresh sheet with `Show avoid zones` on draws fewer than three avoid zones.                                                                                                   |
| Mutation     | Change `if (view.avoidZones)` to `if (false && view.avoidZones)` in `renderSheet`.                                                                                             |
| Verified     | read, 2026-12-03                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/smoke.spec.ts` — "RISK-app-tam-41 boots and renders
  the sheet"

### RISK-app-tam-43 — A shipped style id is renamed or reordered

| Field        | Value                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                    |
| Failure      | The app's registry stops following the shared seven-id menu, so a stored preference or `#s=` written by another builder opens a different look or falls back to classic. |
| Impact       | 3 (Moderate): the wrong look opens from a shared link or the viewer's saved preference; picking the intended style again recovers.                                       |
| Likelihood   | 2 (Unlikely): only an edit to the app's registry map reaches it; the shared menu still names all seven ids.                                                              |
| Tier         | medium                                                                                                                                                                   |
| Requirements | `REQ-app-tam-05`                                                                                                                                                         |
| Red if       | The app's registry ids or their order differ from the seven public ids.                                                                                                  |
| Mutation     | Reverse the array in the app's `defineStyleRegistry` call (`[...STYLE_MENU].reverse().map(...)`).                                                                        |
| Verified     | read, 2026-12-03                                                                                                                                                         |
| Status       | tested                                                                                                                                                                   |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/style.test.ts` — "ships exactly these ids"

### RISK-app-tam-44 — A style ships a region ramp shorter than its mindsets

| Field        | Value                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                      |
| Failure      | A style's light or dark region ramp drops below five colours, so a model with five mindsets cycles two regions onto one colour or paints an undefined fill. |
| Impact       | 3 (Moderate): two regions share a colour, or a region is unpainted; the style or theme switch does not recover.                                             |
| Likelihood   | 2 (Unlikely): only a palette edit reaches it; every style ships five or more today.                                                                         |
| Tier         | medium                                                                                                                                                      |
| Requirements | `REQ-app-tam-12`                                                                                                                                            |
| Red if       | Any style has fewer than five region colours in either theme.                                                                                               |
| Mutation     | Remove one colour from `classicPalette.regions.light`.                                                                                                      |
| Verified     | read, 2026-12-03                                                                                                                                            |
| Status       | tested                                                                                                                                                      |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/style.test.ts` — "gives every style a ramp of at
  least five colours in both themes"

### RISK-app-tam-45 — The theme toggle changes the chrome but not the sheet

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                           |
| Failure      | Flipping the theme updates the button and the chrome tokens but never repaints the editor, so the canvas keeps the light ground while the page switches to dark. |
| Impact       | 3 (Moderate): the sheet and the chrome disagree; the next edit or reload repaints, but the current view is wrong.                                                |
| Likelihood   | 2 (Unlikely): only an edit to the theme callback reaches it; the full render runs today.                                                                         |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-app-tam-13`                                                                                                                                                 |
| Red if       | After a toggle to dark, the sheet's ground rectangle still carries the light background.                                                                         |
| Mutation     | Delete the `editor.render()` call from the theme toggle's `onChange` in `createBuilderApp`.                                                                      |
| Verified     | read, 2026-12-03                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/theme.spec.ts` — "RISK-app-tam-45 the theme toggle
  repaints the sheet and stays out of the payload"

### RISK-app-tam-46 — The Simplified preset paints the Full preset's shapes

| Field        | Value                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                  |
| Failure      | The Simplified preset is wired to the Full parameter block, so choosing it leaves the curved regions and three avoid zones on screen while the picker says Simplified. |
| Impact       | 3 (Moderate): the preset visibly does not do what it says; choosing Full or reloading recovers the intended sheet.                                                     |
| Likelihood   | 2 (Unlikely): only an edit to the preset table reaches it; the two parameter blocks are distinct today.                                                                |
| Tier         | medium                                                                                                                                                                 |
| Requirements | `REQ-app-tam-15`                                                                                                                                                       |
| Red if       | After choosing Simplified, the first region's path is still a curve, or the sheet still shows three avoid zones.                                                       |
| Mutation     | Set `SIMPLIFIED_PRESET.params` to `FULL`.                                                                                                                              |
| Verified     | read, 2026-12-03                                                                                                                                                       |
| Status       | tested                                                                                                                                                                 |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/geometry.test.ts` — "differ only in their mindset
  parameters, and keep the five ids"
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` — "RISK-app-tam-46 the Simplified
  preset swaps the mindset parameters"

### RISK-app-tam-47 — The sheet has no accessible image role

| Field        | Value                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                        |
| Failure      | The rendered SVG loses its image role, so a screen reader cannot treat the drawing as an image with a name. |
| Impact       | 3 (Moderate): a screen-reader user cannot reach the sheet's content; reloading does not recover.            |
| Likelihood   | 2 (Unlikely): only an edit to the SVG root reaches it; the role ships today.                                |
| Tier         | medium                                                                                                      |
| Requirements | `REQ-app-tam-17`                                                                                            |
| Red if       | The canvas SVG has no `img` role.                                                                           |
| Mutation     | In `renderSheet` (`src/render/index.ts`), drop `role: 'img'` from the SVG root's attributes.                |
| Verified     | read, 2026-12-30                                                                                            |
| Status       | tested                                                                                                      |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/a11y.spec.ts` —
  `RISK-app-tam-47 the sheet exposes the image role`

### RISK-app-tam-48 — An empty description band collapses while it is being edited

| Field        | Value                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                |
| Failure      | The layout reserves the description band only when text exists, so clicking into an empty description drops its band and the page jumps while typing. |
| Impact       | 3 (Moderate): the page jumps while the author types; a reload or a re-render may recover the geometry but the edit is disrupted.                      |
| Likelihood   | 2 (Unlikely): only an edit to the layout's band rule reaches it; the editing flag keeps the band today.                                               |
| Tier         | medium                                                                                                                                                |
| Requirements | `REQ-app-tam-18`                                                                                                                                      |
| Red if       | An empty description has no band while editing.                                                                                                       |
| Mutation     | In `layoutSheet` (`src/render/layout.ts`), drop `options.isEditing \|\|` from `hasDescriptor`, so an empty description has no band while editing.     |
| Verified     | read, 2026-12-30                                                                                                                                      |
| Status       | tested                                                                                                                                                |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > keeps an empty description band while editing`

### RISK-app-tam-49 — A chip or plate edge disappears into its ground

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                  |
| Failure      | A boxed label's edge is painted in the label's own ground, so a chip or plate has no visible boundary and a low-vision reader cannot separate the label from the sheet. |
| Impact       | 3 (Moderate): the label boundary is lost; a style or theme switch may recover, but the shipped look is wrong until the palette is fixed.                                |
| Likelihood   | 2 (Unlikely): only a palette edit reaches it; every boxed style clears 3:1 today.                                                                                       |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-app-tam-23`                                                                                                                                                        |
| Red if       | A chip or plate's `chipStroke` is below 3:1 against its `chip` in either theme.                                                                                         |
| Mutation     | Derive `chipStroke` from `seed.paper` in `mindsetsCanvas`.                                                                                                              |
| Verified     | read, 2026-12-03                                                                                                                                                        |
| Status       | tested                                                                                                                                                                  |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/style.test.ts` — "RISK-app-tam-49 keeps every
  boxed label edge visible on its plate, in both themes"

### RISK-app-tam-50 — A narrow window scales the sheet instead of scrolling the frame

| Field        | Value                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                             |
| Failure      | At a window narrower than the fixed canvas column the editor paints the sheet below its viewBox width, so on-screen text no longer matches the export and the frame never scrolls. |
| Impact       | 3 (Moderate): The canvas stops being WYSIWYG; widening the window or reloading restores the 1:1 view.                                                                              |
| Likelihood   | 2 (Unlikely): The column width and the sheet width are the only guards; a stylesheet edit reaches it.                                                                              |
| Tier         | medium                                                                                                                                                                             |
| Requirements | `REQ-08`                                                                                                                                                                           |
| Red if       | At a 600 px viewport the rendered sheet width is below its viewBox width, or the `.layout` frame has no horizontal overflow.                                                       |
| Mutation     | Set `--canvas-column-width: 600px` in `apps/test-automation-mindsets/src/styles.css`.                                                                                              |
| Verified     | read, 2026-12-03                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                             |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/layout.spec.ts` — "RISK-app-tam-50 canvas sizing >
  shows the sheet at its intrinsic size and scrolls instead of scaling"

### RISK-app-tam-51 — The canvas column stops matching the drawing

| Field        | Value                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                    |
| Failure      | `--canvas-column-width` drifts from the sheet width plus the card padding and border, so the card no longer hugs the drawing or clips it. |
| Impact       | 3 (Moderate): The frame floats inside the card or the sheet is cut off; a CSS edit repairs it.                                            |
| Likelihood   | 2 (Unlikely): An edit to the drawing width or the card chrome reaches it.                                                                 |
| Tier         | medium                                                                                                                                    |
| Requirements | `REQ-pkg-styles-02`                                                                                                                       |
| Red if       | The `:root` `--canvas-column-width` is not `SHEET_WIDTH` plus 12 px padding and 1 px border on each side.                                 |
| Mutation     | Set `--canvas-column-width: 1200px` in `apps/test-automation-mindsets/src/styles.css`.                                                    |
| Verified     | read, 2026-12-03                                                                                                                          |
| Status       | tested                                                                                                                                    |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/column-width.test.ts` — "RISK-app-tam-51 the
  canvas column width > pins --canvas-column-width to the drawing plus the card chrome"

### RISK-app-tam-52 — A press or double-click on the plane places no marker

| Field        | Value                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                           |
| Failure      | A press on the armed Add marker control or a double-click on the plane fails to add a marker at the pointer, so the author cannot author suites. |
| Impact       | 3 (Moderate): Marker authoring is blocked until the page is reloaded; the pointer path is the core editing flow.                                 |
| Likelihood   | 3 (Possible): Every marker placement starts with one of these presses.                                                                           |
| Tier         | medium                                                                                                                                           |
| Requirements | `REQ-app-tam-10`                                                                                                                                 |
| Red if       | A press on the armed control or a double-click on the plane leaves no marker at the press point.                                                 |
| Mutation     | In `placeMarker` (`src/editor/pointer.ts`), return before `current.markers.push(marker)` (`:76`), so no marker is added.                         |
| Verified     | read, 2026-12-30                                                                                                                                 |
| Status       | tested                                                                                                                                           |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 places, edits, drags and deletes a marker`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 double-clicking the plane places a marker at the pointer`

### RISK-app-tam-53 — Dragging a marker's leader leaves its target unwritten or unmoved

| Field        | Value                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                               |
| Failure      | Dragging the plate border band, the arrow control or the tip handle fails to write or move the leader's target, so the marker never points at what the author drags. |
| Impact       | 3 (Moderate): The leader is missing or stale; the author can re-drag it or reload the page.                                                                          |
| Likelihood   | 3 (Possible): The band drag, arrow control and tip handle are the documented leader gestures.                                                                        |
| Tier         | medium                                                                                                                                                               |
| Requirements | `REQ-app-tam-10`                                                                                                                                                     |
| Red if       | A leader drag (border band, arrow control or tip handle) leaves no `[data-marker-leader]` line or leaves its line unmoved.                                           |
| Mutation     | In `createDrag`'s `onPointerMove` (`src/editor/drag.ts`), return from the leader branch before `gesture.marker.target = point`, so no leader drag writes the tip.    |
| Verified     | read, 2026-12-30                                                                                                                                                     |
| Status       | tested                                                                                                                                                               |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 dragging the border band pulls a leader with an arrowhead`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 a press on the painted outer border pulls a leader, not a region`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 a band press inside the double-click window still pulls a leader`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 a band press inside the double-click window pulls an existing leader again`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 dragging the arrow control pulls the leader`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 dragging the tip handle moves the leader`

### RISK-app-tam-54 — A style or theme's visual signature changes without a baseline move

| Field        | Value                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | visual                                                                                                                                                             |
| Failure      | A style's fills, label treatment, frame or sparkles change while the committed screenshot stays green, so the app's look drifts without the change being compared. |
| Impact       | 3 (Moderate): The on-canvas and exported identity of a style is visibly wrong; reseeding the baseline is the repair.                                               |
| Likelihood   | 2 (Unlikely): A style edit is a normal refactor target.                                                                                                            |
| Tier         | medium                                                                                                                                                             |
| Requirements | `REQ-app-tam-11`, `REQ-app-tam-12`                                                                                                                                 |
| Red if       | A changed style or theme renders a different structural signature than its committed screenshot.                                                                   |
| Mutation     | Change classic's recipe from `contrast` to `toon` in `src/styles/classic.ts` without reseeding the baseline.                                                       |
| Verified     | read, 2026-12-03                                                                                                                                                   |
| Status       | tested                                                                                                                                                             |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/visual.spec.ts` —
  `RISK-app-tam-54 preset Full in light and dark`
- gui — `apps/test-automation-mindsets/tests/e2e/visual.spec.ts` —
  `RISK-app-tam-54 preset Simplified in light and dark`
- gui — `apps/test-automation-mindsets/tests/e2e/visual.spec.ts` — `style classic in light and dark`
- gui — `apps/test-automation-mindsets/tests/e2e/visual.spec.ts` —
  `style draftsman in light and dark`
- gui — `apps/test-automation-mindsets/tests/e2e/visual.spec.ts` —
  `style contrast in light and dark`
- gui — `apps/test-automation-mindsets/tests/e2e/visual.spec.ts` — `style toon in light and dark`
- gui — `apps/test-automation-mindsets/tests/e2e/visual.spec.ts` —
  `style de-stijl in light and dark`
- gui — `apps/test-automation-mindsets/tests/e2e/visual.spec.ts` — `style unicorn in light and dark`
- gui — `apps/test-automation-mindsets/tests/e2e/visual.spec.ts` — `style bartosz in light and dark`

### RISK-app-tam-55 — The shared shell chrome is not applied to the page

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                           |
| Failure      | The app stops applying the shared chrome, so the header, toolbar, share button or dialog render as bare browser widgets while the canvas baseline stays perfect. |
| Impact       | 3 (Moderate): The page frame is visibly broken in this builder; a shared-chrome import or token repair recovers.                                                 |
| Likelihood   | 2 (Unlikely): Only a stylesheet import or token edit reaches it; the shared sheet ships today.                                                                   |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-07`, `REQ-app-tam-11`                                                                                                                                       |
| Red if       | `body` has a non-zero margin, `.app-header` is not flex, `.canvas-column` has no fixed max-width, or the share button has no radius.                             |
| Mutation     | Set `body { margin: 8px }` in `apps/test-automation-mindsets/src/styles.css`, overriding the shared frame.                                                       |
| Verified     | read, 2026-12-03                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/shell.spec.ts` — "RISK-app-tam-55 the shared shell
  chrome is applied"

### RISK-app-tam-56 — The toolbar controls are out of the documented order

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                        |
| Failure      | The toolbar groups are reordered, so undo/redo no longer leads and the author has to hunt for history on every edit.                                                          |
| Impact       | 3 (Moderate): The toolbar stops matching the documented order; the author adapts or reloads.                                                                                  |
| Likelihood   | 2 (Unlikely): A toolbar layout edit reaches it; the order ships today.                                                                                                        |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-app-tam-14`                                                                                                                                                              |
| Red if       | Undo/redo is not the first toolbar group (before the preset).                                                                                                                 |
| Mutation     | In `createToolbar` (`packages/ui/src/toolbar.ts`), append the divider and preset before `element.append(controls.undo, controls.redo)`, so the history group no longer leads. |
| Verified     | read, 2026-12-30                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/toolbar.spec.ts` —
  `RISK-app-tam-56 the toolbar leads with undo and redo`

### RISK-app-tam-57 — The default view turns avoid zones on or region labels off

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                   |
| Failure      | The default view differs from the documented mind-sets-only default, so every fresh sheet and every link without `view` opens with the wrong avoid-zone or label state. |
| Impact       | 3 (Moderate): Every new visitor sees the wrong default; a code fix or a good link recovers.                                                                             |
| Likelihood   | 2 (Unlikely): A `DEFAULT_VIEW` edit reaches it.                                                                                                                         |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-app-tam-14`                                                                                                                                                        |
| Red if       | `createDefaultModel().view` is not absent or `{ avoidZones: false, regionLabels: true }`.                                                                               |
| Mutation     | Set `DEFAULT_VIEW.avoidZones = true` in `src/model/types.ts`.                                                                                                           |
| Verified     | read, 2026-12-03                                                                                                                                                        |
| Status       | tested                                                                                                                                                                  |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` — "RISK-app-tam-57 defaults to the
  mindsets alone, with their names on"

### RISK-app-tam-58 — The rotated y name is not set one clearance left of the tick words

| Field        | Value                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                             |
| Failure      | The rotated y name is placed at a fixed offset instead of a measured clearance from the widest tick word, so a wider tick word is overlapped or a dead band opens beside the axis. |
| Impact       | 3 (Moderate): The axis name is clipped or the plot shifts on a style switch; another style or a reload recovers.                                                                   |
| Likelihood   | 2 (Unlikely): An edit to the one function reaches it.                                                                                                                              |
| Tier         | medium                                                                                                                                                                             |
| Requirements | `REQ-app-tam-07`                                                                                                                                                                   |
| Red if       | `yAxisTitleX` is not the widest tick word's left edge minus the style's one clearance, or does not move right of the old fixed 136 px offset.                                      |
| Mutation     | Return a fixed `plot.x - 28` from `yAxisTitleX` in `src/render/axes.ts`.                                                                                                           |
| Verified     | read, 2026-12-03                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                             |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` — "yAxisTitleX
  (RISK-app-tam-58) > hugs the widest tick word, one measured clearance left of it"

### RISK-app-tam-59 — A region's picked hatch is repainted or lost on reselect

| Field        | Value                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                   |
| Failure      | A region's picked hatch is painted as the style's solid fill, or disappears when the picker is dismissed and the region reselected, so the author's fill choice is lost. |
| Impact       | 3 (Moderate): The region is visibly wrong; re-picking the fill recovers.                                                                                                 |
| Likelihood   | 3 (Possible): Every custom-hatch pick on a region passes through this path.                                                                                              |
| Tier         | medium                                                                                                                                                                   |
| Requirements | `REQ-app-tam-19`                                                                                                                                                         |
| Red if       | After a hatch pick, the region path has no `url(#tam-pattern-…)` fill, or the hatch is gone after reselecting and dismissing the picker.                                 |
| Mutation     | Make `regionPaint` spread `regionShape(...)` with `fillPattern: undefined`, so the region keeps the style's solid paint.                                                 |
| Verified     | read, 2026-12-03                                                                                                                                                         |
| Status       | tested                                                                                                                                                                   |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` — "RISK-app-tam-33 / RISK-app-tam-59
  a region takes a custom hatch (classic)"
- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` — "RISK-app-tam-59 a region keeps
  its hatch when reselected and the picker is dismissed"

### RISK-app-tam-60 — A y tick is labelled with the wrong unit, plural or organization name

| Field        | Value                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                      |
| Failure      | A y tick is labelled with the wrong unit or plural — `10` reads as people or `1000` as a bare number — so the logarithmic scale is read in the wrong units. |
| Impact       | 3 (Moderate): The axis's units are wrong whenever the sheet is read; a reload cannot recover it.                                                            |
| Likelihood   | 2 (Unlikely): Needs an edit to `yTickLabel`; the label table ships correct today.                                                                           |
| Tier         | medium                                                                                                                                                      |
| Requirements | `REQ-app-tam-07`                                                                                                                                            |
| Red if       | A documented tick's label is not `person`/`people`, `team`/`teams`, `department`/`departments` or `Organization` — `1000` reads `1000`.                     |
| Mutation     | Change the `value >= 1000` guard in `yTickLabel` (src/model/geometry.ts) to `value > 1000`, so `1000` falls through to `String(value)`.                     |
| Verified     | read, 2026-12-05                                                                                                                                            |
| Status       | tested                                                                                                                                                      |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/geometry.test.ts` —
  `axes > names its y ticks in people, teams, departments and the organization`

### RISK-app-tam-61 — A region's label anchor falls outside its own polygon

| Field        | Value                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                        |
| Failure      | A preset's label anchor sits in another region or an avoid zone, so the mindset's name and icon are drawn in a region they do not belong to.  |
| Impact       | 3 (Moderate): The label is misplaced or the region appears unnamed; a reload does not move it, only a code fix does.                          |
| Likelihood   | 2 (Unlikely): Needs a preset anchor or boundary edit; every anchor sits inside its polygon today.                                             |
| Tier         | medium                                                                                                                                        |
| Requirements | `REQ-app-tam-08`                                                                                                                              |
| Red if       | A region's label anchor does not hit-test to that same region, for any region in either preset.                                               |
| Mutation     | Move `cherry-pick`'s anchor to `point(30, 5)` (inside `everything`, clear of every avoid zone) in `FULL_REGIONS` (`src/model/regions.ts:92`). |
| Verified     | read, 2026-12-05                                                                                                                              |
| Status       | tested                                                                                                                                        |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/geometry.test.ts` —
  `mindsetAt > finds every region at its own label anchor`

### RISK-app-tam-62 — An empty title keeps a dead band in the export

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                                     |
| Failure      | The layout reserves the title band even when the title is empty, so an export carries a dead strip above the plot and a shorter title is not reserved at all.                              |
| Impact       | 3 (Moderate): The exported sheet is taller than its content and the plot sits low; a fresh export after a fix is needed.                                                                   |
| Likelihood   | 2 (Unlikely): Needs a `hasTitle` edit in `layoutSheet`; the text check ships today.                                                                                                        |
| Tier         | medium                                                                                                                                                                                     |
| Requirements | `REQ-app-tam-11`, `REQ-app-tam-18`                                                                                                                                                         |
| Red if       | An empty title still reserves a band on an export, or a written title's band is dropped, so the sheet's height no longer follows the text.                                                 |
| Mutation     | In `layoutSheet` (src/render/layout.ts), replace `&& title !== ''` with `&& title !== undefined` in `hasTitle` (always true for the trimmed string), so an empty export reserves the band. |
| Verified     | read, 2026-12-05                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                     |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > reserves the title band for a written title and drops it for an empty one`

### RISK-app-tam-63 — An empty title's band collapses while it is being edited

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                               |
| Failure      | The layout reserves the title band only when text exists, so clicking into an empty title drops its band and the sheet jumps while it is typed into. |
| Impact       | 3 (Moderate): The page moves under the pointer while typing; a reload or a re-render may recover the geometry but disrupts the edit.                 |
| Likelihood   | 2 (Unlikely): Needs the editing flag to be ignored in `layoutSheet`; it keeps the band today.                                                        |
| Tier         | medium                                                                                                                                               |
| Requirements | `REQ-app-tam-11`, `REQ-app-tam-18`                                                                                                                   |
| Red if       | An empty title has no band while it is being edited.                                                                                                 |
| Mutation     | In `layoutSheet` (src/render/layout.ts), drop `options.isEditing \|\|` from `hasTitle`, so an empty title has no band while editing.                 |
| Verified     | read, 2026-12-05                                                                                                                                     |
| Status       | tested                                                                                                                                               |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > keeps an empty title’s band while editing`

### RISK-app-tam-64 — A style overrides the shared margin or title band

| Field        | Value                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                           |
| Failure      | A style carries its own margin or title band, so switching style moves the plot or reopens the dead band while the sheet keeps its fixed width.  |
| Impact       | 3 (Moderate): The plot jumps and the frame stops hugging the sheet on that style; the other styles stay correct, so the drift is easy to miss.   |
| Likelihood   | 2 (Unlikely): Needs a style seed to add a layout override; every style inherits the one base today.                                              |
| Tier         | medium                                                                                                                                           |
| Requirements | `REQ-app-tam-11`                                                                                                                                 |
| Red if       | Any shipped style's margin, title band, or plot box differs from classic's.                                                                      |
| Mutation     | Give `draftsmanStyle`'s seed its own `layout.titleSpace` (e.g. `titleSpace: 40`) in src/styles/draftsman.ts, so its band differs from classic's. |
| Verified     | read, 2026-12-05                                                                                                                                 |
| Status       | tested                                                                                                                                           |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > no style overrides the margin or the band`

### RISK-app-tam-65 — A region's path omits a corner or its closing segment

| Field        | Value                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                  |
| Failure      | A region's outline drops a point or its closing segment, so it is not the closed polygon the model describes and one edge is unstroked. |
| Impact       | 3 (Moderate): The region is drawn with a missing edge or a misordered corner; a fresh export shows the same wrong shape.                |
| Likelihood   | 2 (Unlikely): Needs an edit to `polygonPath`; every preset closes its ring today.                                                       |
| Tier         | medium                                                                                                                                  |
| Requirements | `REQ-app-tam-08`, `REQ-app-tam-11`                                                                                                      |
| Red if       | A region's outline is not a closed path with one command per corner, ended by a final close command.                                    |
| Mutation     | In `polygonPath` (src/render/regions.ts), return `${commands.join(' ')}` without the trailing `' Z'`.                                   |
| Verified     | read, 2026-12-05                                                                                                                        |
| Status       | tested                                                                                                                                  |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `polygonPath > maps a rectangle to its four corners and closes the ring`

### RISK-app-tam-66 — A polygon coordinate is NaN or Infinity

| Field        | Value                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                 |
| Failure      | A preset boundary carries a non-finite coordinate, so `polygonPath` emits an invalid path and the region disappears from the canvas and the export.                    |
| Impact       | 3 (Moderate): The region is missing or malformed in a visible output; a code fix is needed.                                                                            |
| Likelihood   | 2 (Unlikely): Needs a preset boundary edit; every shipped coordinate is finite today.                                                                                  |
| Tier         | medium                                                                                                                                                                 |
| Requirements | `REQ-app-tam-11`                                                                                                                                                       |
| Red if       | A region's or avoid zone's outline contains `NaN` or `Infinity` for either preset.                                                                                     |
| Mutation     | Set a `FULL_REGIONS` boundary coordinate to `Number.NaN` (e.g. `point(2, 1)` → `point(Number.NaN, 1)` in `cherry-pick`) in `src/model/regions.ts:92` (`FULL_REGIONS`). |
| Verified     | read, 2026-12-05                                                                                                                                                       |
| Status       | tested                                                                                                                                                                 |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `polygonPath > never emits a NaN or Infinity coordinate for any preset`

### RISK-app-tam-67 — A region with no fill override does not paint the style's ramp

| Field        | Value                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                                                       |
| Failure      | A region with no stored fill paints something other than the style's ramp at its index — an undefined colour or another slot — so an untouched region is visibly wrong.                                      |
| Impact       | 3 (Moderate): The region is painted the wrong colour; re-picking a fill recovers but the default sheet is wrong.                                                                                             |
| Likelihood   | 2 (Unlikely): Needs a `regionShape`/`regionPaint` edit; every unoverridden region uses the ramp today.                                                                                                       |
| Tier         | medium                                                                                                                                                                                                       |
| Requirements | `REQ-app-tam-19`                                                                                                                                                                                             |
| Red if       | A region with no stored fill is not painted the style's ramp colour at its index.                                                                                                                            |
| Mutation     | In `regionPaint` (`src/render/paint.ts:75-82`), pass `index: 0` to `fillForShape` instead of `index`, so an unoverridden region paints ramp slot 0 and the cited case (index 2) reds at its expected colour. |
| Verified     | read, 2026-12-30                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                       |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `paint > paints a region with the style’s ramp at its index`

### RISK-app-tam-68 — A marker plate ignores its measured text width

| Field        | Value                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                           |
| Failure      | A marker's plate keeps its minimum width whatever its label, so a longer one-line label spills past the plate's edge instead of widening it.                                     |
| Impact       | 3 (Moderate): the words overflow the plate and overlap their neighbours; the author can shorten the label.                                                                       |
| Likelihood   | 2 (Unlikely): needs a measurement edit; the plate is sized from the text today.                                                                                                  |
| Tier         | medium                                                                                                                                                                           |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                 |
| Red if       | A plate is not its measured text width plus its padding — a 20-character label still gets the 48 px minimum — so its words overflow the plate.                                   |
| Mutation     | In `measureMarker` (`src/render/marker-layout.ts`), set `const contentWidth = 0;` instead of the widest line's `textWidth`, so every plate's width comes from the minimum clamp. |
| Verified     | read, 2026-12-05                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                           |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `keeps a single long line under the maximum text width`

### RISK-app-tam-69 — A marker inside an avoid zone paints the paper, not the ink

| Field        | Value                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                    |
| Failure      | A marker whose centre falls in an avoid zone paints the sheet's paper as its body instead of the marker ink, so it vanishes into the background.          |
| Impact       | 3 (Moderate): the marker's body is invisible on the sheet; the author can drag it into a region or re-pick a fill.                                        |
| Likelihood   | 2 (Unlikely): every marker placed in an avoid zone reaches it; needs the fallback edit.                                                                   |
| Tier         | medium                                                                                                                                                    |
| Requirements | `REQ-app-tam-10`, `REQ-app-tam-19`                                                                                                                        |
| Red if       | A marker whose centre is in an avoid zone paints the paper (or any colour other than the marker ink) as its ground.                                       |
| Mutation     | In `markerGroundColor` (`src/render/paint.ts`), return `paletteOf(style, isDark).markerGround` instead of `markerInk` when no region contains the marker. |
| Verified     | read, 2026-12-05                                                                                                                                          |
| Status       | tested                                                                                                                                                    |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `paints the ink for a marker inside an avoid zone`

### RISK-app-tam-70 — A two-stop gradient marker is painted as a solid plate

| Field        | Value                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                            |
| Failure      | A marker whose fill carries a two-stop gradient is not treated as a gradient, so it is painted as a solid colour with no inset paper pad and its words are chosen as if the surface were solid. |
| Impact       | 3 (Moderate): the words can fall below 4.5:1 on part of the ramp; the author can pick a solid fill or another gradient.                                                                         |
| Likelihood   | 2 (Unlikely): needs the gradient test to change; every two-stop gradient reaches it.                                                                                                            |
| Tier         | medium                                                                                                                                                                                          |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                                |
| Red if       | A marker with two or more gradient stops is not a gradient and has no paper text pad, so its text ground is the solid paint instead of the paper.                                               |
| Mutation     | In `isGradientMarker` (`src/render/paint.ts`), change `marker.fill.gradientColors.length >= 2` to `> 2`, so a two-stop gradient is treated as solid.                                            |
| Verified     | read, 2026-12-05                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                          |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `gives a gradient marker a paper text pad`

### RISK-app-tam-71 — A marker's border vanishes into its own plate

| Field        | Value                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                |
| Failure      | The plate's border is painted in the region's colour even when that colour is below 3:1 against the body it frames, so the marker has no boundary.                  |
| Impact       | 3 (Moderate): the boundary is lost for a low-vision reader; a style or fill re-pick may recover, but the plate is wrong until then.                                 |
| Likelihood   | 2 (Unlikely): needs the contrast guard to be dropped; an author's light fill reaches it.                                                                            |
| Tier         | medium                                                                                                                                                              |
| Requirements | `REQ-app-tam-10`, `REQ-app-tam-19`                                                                                                                                  |
| Red if       | A marker's ring is its region colour when that colour is under 3:1 against the plate, instead of falling back to the ink.                                           |
| Mutation     | In `markerColors` (`src/render/paint.ts`), return `region` unconditionally as `accent` instead of the `contrastRatio(...) >= 3 ? region : palette.markerInk` guard. |
| Verified     | read, 2026-12-05                                                                                                                                                    |
| Status       | tested                                                                                                                                                              |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `falls back to ink when the region colour would disappear on the plate`

### RISK-app-tam-72 — An unselected marker answers the arrow control's disc

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                     |
| Failure      | The selected-only arrow disc is hit-tested even while the marker is unselected, so a press where the invisible control would be arms an arrow instead of selecting or dragging the marker. |
| Impact       | 3 (Moderate): a press on the sheet is swallowed or arms a leader on a marker the author did not select; they can press again to recover.                                                   |
| Likelihood   | 2 (Unlikely): the control is drawn only when selected, so its exact invisible spot must be pressed; needs the selection gate to be dropped.                                                |
| Tier         | medium                                                                                                                                                                                     |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                           |
| Red if       | An unselected marker still reports the arrow control's disc from its hit test.                                                                                                             |
| Mutation     | In `markerHit` (`src/render/marker-hit.ts:41`), replace the arrow branch's `isSelected &&` (`:48`) with `!isSelected \|\|` so an unselected marker reports the disc too.                   |
| Verified     | read, 2026-12-05                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                     |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `reports the arrow control only on a selected marker`

### RISK-app-tam-73 — The arrow control overlaps the plate it belongs to

| Field        | Value                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                           |
| Failure      | The selected marker's arrow control is drawn over the plate instead of beside it, so a press on the plate's right side arms an arrow rather than moving or typing on the marker. |
| Impact       | 3 (Moderate): the marker's own body stops dragging near its right edge; the author can press elsewhere or reselect.                                                              |
| Likelihood   | 2 (Unlikely): needs the placement formula to change; the gap keeps it clear today.                                                                                               |
| Tier         | medium                                                                                                                                                                           |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                 |
| Red if       | The arrow control's centre is not one gap and one radius to the right of the plate's edge, so its disc overlaps the plate.                                                       |
| Mutation     | In `arrowButtonOf` (`src/render/marker-layout.ts`), set `const right = box.x + box.width - radius;` so the disc sits over the plate's right edge.                                |
| Verified     | read, 2026-12-05                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                           |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `sits just right of the plate and inside the sheet`

### RISK-app-tam-74 — The arrow control is drawn off the sheet's edge

| Field        | Value                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                              |
| Failure      | A selected marker near the sheet's right edge draws its arrow control off the sheet instead of mirroring it left or clamping it inside, so the control is clipped and cannot be pressed.            |
| Impact       | 3 (Moderate): the leader gesture is out of reach for a marker at the edge; the author can drag the marker inward.                                                                                   |
| Likelihood   | 2 (Unlikely): needs the mirror or clamp to be dropped; a plate near the edge reaches it.                                                                                                            |
| Tier         | medium                                                                                                                                                                                              |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                                    |
| Red if       | The control's box leaves the sheet at the right edge (no mirror) or when the plate spans both edges (no clamp).                                                                                     |
| Mutation     | In `arrowButtonOf` (`src/render/marker-layout.ts`), force `isRoomRight` true and `isRoomLeft` false so the control always takes the right-hand spot, with neither the mirror nor the clamp applied. |
| Verified     | read, 2026-12-05                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                              |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `mirrors to the left of a plate clamped at the right edge`
- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `clamps inside the sheet when the plate spans both edges`

### RISK-app-tam-75 — The default sheet is not the Full preset

| Field        | Value                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                     |
| Failure      | `createDefaultModel` returns a model that is not the Full preset's shape — a different region or avoid-zone id set, or a stray marker — so a fresh page and every invalid link open on a sheet the author did not choose. |
| Impact       | 3 (Moderate): every new visitor sees the wrong default; choosing Full or reloading a good link recovers.                                                                                                                  |
| Likelihood   | 2 (Unlikely): only an edit to the preset selection or the default's marker list reaches it; the default ships the Full preset today.                                                                                      |
| Tier         | medium                                                                                                                                                                                                                    |
| Requirements | `REQ-app-tam-06`                                                                                                                                                                                                          |
| Red if       | `createDefaultModel()` carries a marker, fewer than five regions, or an avoid-zone id set other than the Full preset's three bands.                                                                                       |
| Mutation     | In `createDefaultModel` (src/model/index.ts), return `createPresetModel(1)` so the default is the Simplified preset (`grid` as its only avoid zone) instead of Full.                                                      |
| Verified     | read, 2026-12-05                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                    |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `is the Full preset: five mindsets, three avoid zones, no markers`

### RISK-app-tam-76 — A placed marker reuses an existing marker id

| Field        | Value                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                    |
| Failure      | `nextMarkerId` returns an id already in the model (an off-by-one, or a malformed id counted as the highest), so two markers share an id and selection, drag, edit and the share round-trip target the wrong one — or `parseModel` rejects the whole link as a duplicate. |
| Impact       | 3 (Moderate): the wrong marker is edited or the shared link fails to open; deleting the duplicate or re-placing recovers, but the authored model is ambiguous until then.                                                                                                |
| Likelihood   | 2 (Unlikely): only an edit to the helper reaches it; every placement asks it for the next id.                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                   |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                                                                                                         |
| Red if       | `nextMarkerId` returns `m0` for an empty list, or an id already present for a non-empty one, instead of the next free id.                                                                                                                                                |
| Mutation     | In `nextMarkerId` (src/model/index.ts), return `m${String(highest)}` instead of `m${String(highest + 1)}`, so the next placement duplicates the highest id (or yields `m0` for an empty list).                                                                           |
| Verified     | read, 2026-12-05                                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                   |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `continues the highest numeric id and ignores anything else`

### RISK-app-tam-77 — A mindsets style falls below the shared contrast claim

| Field        | Value                                                                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                                                                        |
| Failure      | A mindsets style seed drops a fill below 3:1 against the sheet ground on a flat, unoutlined style, or the `contrast` style's text below 7:1, so the shipped look paints an unreadable pairing even though the shared audit would report it. |
| Impact       | 3 (Moderate): a low-vision reader cannot read the pair or see the boundary; switching style or theme recovers, but the shipped look is wrong.                                                                                               |
| Likelihood   | 2 (Unlikely): only a palette edit introduces it; every shipped style passes today.                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                      |
| Requirements | `REQ-app-tam-12`                                                                                                                                                                                                                            |
| Red if       | `validateAllStyles()` returns an issue for a shipped style in either theme — a flat fill below 3:1 against its ground, or the `contrast` style's text below 7:1.                                                                            |
| Mutation     | In `contrastStyle` (src/styles/contrast.ts), set the light `ink` to `canvas.light.background`, so the `contrast` style's title-on-ground ratio falls to 1:1 and the audit reports it.                                                       |
| Verified     | read, 2026-12-05                                                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                                                      |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/style.test.ts` —
  `passes the shared contrast check in both themes`

### RISK-app-tam-78 — A corrupt share link rejects instead of opening the default

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                       |
| Failure      | `decodeModel` lets `decodeHashPayload`'s throw escape instead of returning `undefined`, so a truncated or hand-edited `#p=` payload rejects the hash load and the page never falls back to the default model. |
| Impact       | 3 (Moderate): the sheet does not render from a bad link; the user must clear the hash or reload to recover.                                                                                                   |
| Likelihood   | 2 (Unlikely): needs a corrupt link; every writer emits a well-formed payload.                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                        |
| Requirements | `REQ-app-tam-02`                                                                                                                                                                                              |
| Red if       | `decodeModel('')` or `decodeModel('not-base64!!')` rejects instead of resolving `undefined`.                                                                                                                  |
| Mutation     | Remove the `try`/`catch` from `decodeModel` in src/model/wire.ts, returning `parseModel(await decodeHashPayload(encoded))` directly, so a decode throw escapes.                                               |
| Verified     | read, 2026-12-05                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                        |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `returns undefined for junk instead of throwing`

### RISK-app-tam-79 — A style or theme switch reseeds over the author's in-flight draft

| Field        | Value                                                                                                                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                                           |
| Failure      | With a colour typed but not yet committed, a style or theme switch reseeds the picker's draft from the new style's ramp, so the reopened picker shows a colour the author never picked and the next close writes that seed as an override, freezing the region.                  |
| Impact       | 3 (Moderate): The picker disagrees with the sheet and a close writes the wrong override; re-picking or undo recovers.                                                                                                                                                            |
| Likelihood   | 2 (Unlikely): needs the picker open with an uncommitted fill when the style or theme is switched — an ordinary but uncommon sequence.                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                           |
| Requirements | `REQ-app-tam-19`                                                                                                                                                                                                                                                                 |
| Red if       | After a style or theme switch with an authored draft in flight, the reopened picker does not show the colour the author typed.                                                                                                                                                   |
| Mutation     | In `syncChrome` (`src/editor/draft.ts:81`, fed `colorPicker.isOpen()` by `src/editor/selection.ts:143-145`), remove the `if (isDraftDirty \|\| isPickerOpen) { return; }` guard (`:89-91`), so the dirty or open-picker in-flight draft is reseeded from the new style or theme. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                           |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/draft.test.ts` —
  `RISK-app-tam-79 the chrome switch leaves an in-flight draft alone > keeps a dirty draft in flight across a style switch`
- unit — `apps/test-automation-mindsets/tests/unit/draft.test.ts` —
  `RISK-app-tam-79 the chrome switch leaves an in-flight draft alone > keeps an open picker draft across a theme switch`

### RISK-app-tam-80 — The hidden inventory goes silent on the suites

| Field        | Value                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                       |
| Failure      | The visually hidden inventory stops naming the test suites, so a screen-reader user cannot read the markers the canvas draws.                              |
| Impact       | 3 (Moderate): The sheet's content is unreachable for assistive technology; only a code fix recovers.                                                       |
| Likelihood   | 2 (Unlikely): needs an edit to the inventory builder; it lists them today.                                                                                 |
| Tier         | medium                                                                                                                                                     |
| Requirements | `REQ-app-tam-17`                                                                                                                                           |
| Red if       | The `[data-marker-summary]` inventory omits the suite list and its marker names.                                                                           |
| Mutation     | In `sheetInventory` (`src/editor/render.ts`), return `wrapper` before the `if (current.markers.length > 0)` block (`:81`), so no suite names are appended. |
| Verified     | read, 2026-12-30                                                                                                                                           |
| Status       | tested                                                                                                                                                     |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/a11y.spec.ts` —
  `RISK-app-tam-80 every suite is listed beside the image`

### RISK-app-tam-81 — A static toolbar control loses its role or name

| Field        | Value                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                              |
| Failure      | A toolbar button or view toggle loses its accessible role or name, so a screen-reader user can no longer tell the tool apart or reach it.                         |
| Impact       | 3 (Moderate): The tool is unreachable for assistive technology; a code fix recovers.                                                                              |
| Likelihood   | 2 (Unlikely): needs an edit to the toolbar section or the shared control; every control carries a name today.                                                     |
| Tier         | medium                                                                                                                                                            |
| Requirements | `REQ-app-tam-17`                                                                                                                                                  |
| Red if       | A static toolbar control no longer exposes its role and name.                                                                                                     |
| Mutation     | In `createToolbarSection` (`src/editor/toolbar.ts`), replace the placement button's `label: 'Add marker'` with `label: ''`, so the button has no accessible name. |
| Verified     | read, 2026-12-30                                                                                                                                                  |
| Status       | tested                                                                                                                                                            |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/a11y.spec.ts` —
  `RISK-app-tam-81 every toolbar control has a role and a name`

### RISK-app-tam-82 — A region label draws no vector icon

| Field        | Value                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | a11y                                                                                                                           |
| Failure      | A region label stops drawing its vector icon (or an emoji character returns), so the region loses its second, non-colour name. |
| Impact       | 3 (Moderate): The region is identified by colour alone; a code fix recovers.                                                   |
| Likelihood   | 2 (Unlikely): needs an edit to the label renderer or the icon set; every label draws one today.                                |
| Tier         | medium                                                                                                                         |
| Requirements | `REQ-app-tam-20`                                                                                                               |
| Red if       | A region label has no drawn vector icon (or carries a text character instead of drawn shapes).                                 |
| Mutation     | In `appendIconLabel` (`src/render/labels.ts`), skip the `appendIcon(...)` calls so no icon group is drawn for a label.         |
| Verified     | read, 2026-12-30                                                                                                               |
| Status       | tested                                                                                                                         |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/icons.spec.ts` —
  `RISK-app-tam-82 every region label carries a drawn icon`

### RISK-app-tam-83 — The words on a region's chip fall below 4.5:1

| Field        | Value                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                   |
| Failure      | A style seed drops the region chip's text below 4.5:1 against its own ground in one theme, so the mindset name is hard to read on the shipped look.                    |
| Impact       | 3 (Moderate): A low-vision reader cannot read the label on that style; a style or theme switch may dodge it, but the shipped look is wrong until the palette is fixed. |
| Likelihood   | 2 (Unlikely): only a palette edit introduces it; every chip pair passes today.                                                                                         |
| Tier         | medium                                                                                                                                                                 |
| Requirements | `REQ-app-tam-22`                                                                                                                                                       |
| Red if       | A region label's `chipText`-on-`chip` ratio is below 4.5 in any style or theme.                                                                                        |
| Mutation     | In `mindsetsCanvas` (`src/vocabulary.ts`), derive `chipText` from `seed.ink` unconditionally, so the styles whose ink misses on the chip fall below 4.5.               |
| Verified     | read, 2026-12-11                                                                                                                                                       |
| Status       | tested                                                                                                                                                                 |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/style.test.ts` —
  `keeps every region label legible on its chip, in both themes`

### RISK-app-tam-84 — An avoid label's words fall below 4.5:1 on a boxed ground

| Field        | Value                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                   |
| Failure      | The words on a boxed avoid label drop below 4.5:1 against the ground they are drawn on, so the warning reads poorly.                                                                   |
| Impact       | 3 (Moderate): The avoid zone's name is unreadable for a low-vision reader; a style or theme switch may dodge it, but the shipped look is wrong.                                        |
| Likelihood   | 2 (Unlikely): only a palette or label-colour edit introduces it; every pair passes today.                                                                                              |
| Tier         | medium                                                                                                                                                                                 |
| Requirements | `REQ-app-tam-20`, `REQ-app-tam-22`                                                                                                                                                     |
| Red if       | A boxed avoid label's words are below 4.5:1 on their chip ground in any style or theme.                                                                                                |
| Mutation     | In `avoidTextColor` (`src/render/labels.ts`), return `palette.avoid` for the boxed treatments (drop the `palette.chipText` branch), so the avoid words use the danger ink on the chip. |
| Verified     | read, 2026-12-30                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                 |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/style.test.ts` —
  `RISK-app-tam-84 keeps every boxed avoid label legible on its ground, in both themes`

### RISK-app-tam-85 — The selected marker's affordances drift without a baseline move

| Field        | Value                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | visual                                                                                                                                                                                       |
| Failure      | The selected marker's arrow control or leader-tip handle changes its look while the committed capture stays green, so the affordances the owner judges legible drift unreviewed.             |
| Impact       | 3 (Moderate): The affordances' look is wrong in a way only inspection catches; reseeding the baseline is the repair.                                                                         |
| Likelihood   | 2 (Unlikely): needs an edit to the affordance drawing; the capture is the only selected-marker baseline.                                                                                     |
| Tier         | medium                                                                                                                                                                                       |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                             |
| Red if       | The selected marker's affordances render differently from the committed capture.                                                                                                             |
| Mutation     | Change `MARKER_ARROW_BUTTON_RADIUS` in `src/render/marker-layout.ts` (painted as the control's `r` in `src/render/markers.ts`), or the grip circle's `r: 6`, without reseeding the baseline. |
| Verified     | read, 2026-12-11                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                       |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/visual.spec.ts` —
  `RISK-app-tam-54 a selected marker in dark mode`

### RISK-app-tam-86 — A marker with a stored colour paints the fallback instead

| Field        | Value                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                           |
| Failure      | A marker's stored fill colour is ignored and the plate paints the region's colour (or the ink), so every picked marker colour silently disappears from the sheet and the export. |
| Impact       | 3 (Moderate): The plate is visibly wrong; the author can re-pick.                                                                                                                |
| Likelihood   | 2 (Unlikely): needs an edit to the plate's paint rule; every stored fill passes through it.                                                                                      |
| Tier         | medium                                                                                                                                                                           |
| Requirements | `REQ-app-tam-10`, `REQ-app-tam-19`                                                                                                                                               |
| Red if       | A marker with `fill: { color: '#1f4e79', colorCustom: true }` paints any colour other than `#1f4e79`.                                                                            |
| Mutation     | In `solidGroundOf` (`src/render/paint.ts`), use the `fallback` instead of `marker.fill?.color`, so a stored colour never reaches the plate.                                      |
| Verified     | read, 2026-12-11                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                           |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `puts a solid marker on its own colour`

### RISK-app-tam-87 — A stored legacy hatch paints the marker as a pattern

| Field        | Value                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                               |
| Failure      | A marker whose stored fill still carries a legacy `fillPattern` is treated as patterned, so the plate paints a hatch (or a pattern colour) instead of the solid colour the marker policy guarantees. |
| Impact       | 3 (Moderate): The plate reads as noise or the wrong colour; the author can re-pick.                                                                                                                  |
| Likelihood   | 2 (Unlikely): needs a stored or foreign fill that still carries a legacy hatch; the picker never writes one.                                                                                         |
| Tier         | medium                                                                                                                                                                                               |
| Requirements | `REQ-app-tam-10`, `REQ-app-tam-19`                                                                                                                                                                   |
| Red if       | A marker with a stored `fillPattern` does not paint as the solid colour the policy guarantees.                                                                                                       |
| Mutation     | In `isGradientMarker` (`src/render/paint.ts`), add `\|\| marker.fill?.fillPattern !== undefined`, so a stored hatch is treated as a gradient and the plate paints a ramp.                            |
| Verified     | read, 2026-12-11                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                               |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `treats a legacy hatch as a solid colour (Pattern is not offered)`

### RISK-app-tam-88 — A non-object region entry is skipped instead of rejecting the payload

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                      |
| Failure      | A share-link payload with one non-object region is repaired (the bad entry skipped) instead of rejected whole, so the editor opens on a model the author never had instead of the default. |
| Impact       | 3 (Moderate): the wrong model replaces the default; the user can notice and clear the hash or reload.                                                                                      |
| Likelihood   | 2 (Unlikely): a corrupt payload needs a truncated or hand-edited link, but the parse gate is the only thing between it and the editor.                                                     |
| Tier         | medium                                                                                                                                                                                     |
| Requirements | `REQ-app-tam-03`                                                                                                                                                                           |
| Red if       | A payload with one non-object region is handed back as a model with that entry skipped instead of rejected whole.                                                                          |
| Mutation     | In `parseRegions` (`src/model/parse.ts`), skip a non-record entry with `continue` before `parseRegion` instead of returning `undefined`, so the payload is accepted without it.            |
| Verified     | read, 2026-12-30                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                     |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `parseModel > rejects a non-object region`

### RISK-app-tam-89 — A malformed app-side fill colour or opacity is accepted instead of rejected whole

| Field        | Value                                                                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                |
| Failure      | A share-link payload whose fill carries a malformed app-side field (a non-hex `color` or a present non-finite `opacity`) is accepted or repaired instead of rejecting the payload whole, so the editor opens on a model the author never had instead of the default. |
| Impact       | 3 (Moderate): the wrong model replaces the default; the user can notice and clear the hash or reload.                                                                                                                                                                |
| Likelihood   | 2 (Unlikely): a corrupt payload needs a truncated or hand-edited link, but the parse gate is the only thing between it and the editor.                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                               |
| Requirements | `REQ-app-tam-03`                                                                                                                                                                                                                                                     |
| Red if       | A payload with a non-hex fill `color` or a present malformed `opacity` is handed back as a model instead of rejected whole.                                                                                                                                          |
| Mutation     | In `parseShapeFill`, drop the app-side validation of `color` (`isHexColor`) and present `opacity` (`isFiniteNumber`), accepting the raw values, so `parseModel` and `decodeModel` return a model for a malformed colour or opacity.                                  |
| Verified     | read, 2026-12-22                                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                               |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-01 parseModel rejects a malformed app-side fill colour or opacity whole > rejects a non-hex color on a region fill`
- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-01 parseModel rejects a malformed app-side fill colour or opacity whole > rejects a non-hex color on a marker fill`
- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-01 parseModel rejects a malformed app-side fill colour or opacity whole > rejects a present malformed opacity on a region or marker fill`
- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > RISK-app-tam-01 decodes a payload carrying a malformed color or opacity to undefined`

### RISK-app-tam-90 — A valid `#p=` link loses a marker's leader target

| Field        | Value                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                   |
| Failure      | A shared link restores the markers but loses a leader target, so the recipient edits a different model.                                   |
| Impact       | 4 (Major): the shared model is wrong in a way the user notices on inspection; a fresh link or manual repair is needed.                    |
| Likelihood   | 3 (Possible): any shared link that carries a marker with a leader reaches it.                                                             |
| Tier         | high                                                                                                                                      |
| Requirements | `REQ-app-tam-02`                                                                                                                          |
| Red if       | A valid `#p=` link comes back with a marker `target` missing.                                                                             |
| Mutation     | In `parseMarker` (`src/model/parse.ts`), stop reading `value.target` (leave `target` undefined), so a valid link's leader target is lost. |
| Verified     | read, 2026-12-30                                                                                                                          |
| Status       | tested                                                                                                                                    |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > round-trips a marker leader target`

### RISK-app-tam-91 — A non-boolean `view` flag is accepted

| Field        | Value                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                  |
| Failure      | A stored view block whose flag is not a boolean (e.g. `{ avoidZones: 'yes', regionLabels: true }`) is accepted instead of rejected whole, so a tampered link paints a sheet the author did not choose. |
| Impact       | 3 (Moderate): The sheet shows the wrong avoid-zone or region-label state; a reload with a good link recovers.                                                                                          |
| Likelihood   | 2 (Unlikely): needs a hand-edited or partially written view block.                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                 |
| Requirements | `REQ-app-tam-14`                                                                                                                                                                                       |
| Red if       | A payload with a non-boolean view flag is accepted instead of rejected whole.                                                                                                                          |
| Mutation     | In `parseView` (`src/model/parse.ts`), require only that each flag is present (`!== undefined`) instead of a boolean, so `{ avoidZones: 'yes', regionLabels: true }` is accepted.                      |
| Verified     | read, 2026-12-30                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                 |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `view > rejects a non-boolean view flag`

### RISK-app-tam-92 — A fill's out-of-band density is not clamped or elided at 1

| Field        | Value                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                                                                          |
| Failure      | A shared link or payload restores a fill with an out-of-band `patternScale` unclamped or a density of 1 stored, instead of the normalised stored form, so the recipient edits a different model. |
| Impact       | 3 (Moderate): the shared model's fill differs from its normalised stored form, so the user notices a wrong fill on inspection; a fresh link or re-edit recovers.                                 |
| Likelihood   | 2 (Unlikely): needs a hand-edited, foreign or older payload carrying a non-normalised fill; the editor writes the normalised form today.                                                         |
| Tier         | medium                                                                                                                                                                                           |
| Requirements | `REQ-app-tam-02`                                                                                                                                                                                 |
| Red if       | A valid fill comes back with a density outside 0.5–3, or with `patternScale: 1` retained.                                                                                                        |
| Mutation     | In `shapeFillOverrides` (`packages/builder/src/shape-fields.ts`), store `fields.patternScale` raw instead of clamping it and eliding 1, so 9 stays 9 and 1 is stored.                            |
| Verified     | read, 2026-12-30                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                           |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-05 parseModel stores the normalised fill form > clamps an out-of-band density and elides a density of 1`
- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > clamps and elides density on the wire`

### RISK-app-tam-93 — A default gradient direction is stored on the fill

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                          |
| Failure      | A shared link or payload restores a fill with its gradient direction kept at the default diagonal instead of elided, so the recipient edits a different model.   |
| Impact       | 3 (Moderate): the shared model's fill differs from its normalised stored form, so the user notices a wrong fill on inspection; a fresh link or re-edit recovers. |
| Likelihood   | 2 (Unlikely): needs a hand-edited, foreign or older payload carrying a non-normalised fill; the editor writes the normalised form today.                         |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-app-tam-02`                                                                                                                                                 |
| Red if       | A fill with stops and the default gradient direction comes back with `gradientAngle` present.                                                                    |
| Mutation     | In `shapeFillOverrides` (`packages/builder/src/shape-fields.ts`), drop the `gradientAngle !== DEFAULT_GRADIENT_ANGLE` check so the default diagonal is stored.   |
| Verified     | read, 2026-12-30                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-05 parseModel stores the normalised fill form > drops the default gradient direction`
- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > drops the default gradient direction on the wire`

### RISK-app-tam-94 — A gradient direction with no stops is stored on the fill

| Field        | Value                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                     |
| Failure      | A shared link or payload restores a fill with a gradient direction kept without any gradient stops, so the recipient edits a different model.                                                               |
| Impact       | 3 (Moderate): the shared model's fill differs from its normalised stored form, so the user notices a wrong fill on inspection; a fresh link or re-edit recovers.                                            |
| Likelihood   | 2 (Unlikely): needs a hand-edited, foreign or older payload carrying a non-normalised fill; the editor writes the normalised form today.                                                                    |
| Tier         | medium                                                                                                                                                                                                      |
| Requirements | `REQ-app-tam-02`                                                                                                                                                                                            |
| Red if       | A fill with `gradientAngle` and no `gradientColors` comes back with `gradientAngle` present.                                                                                                                |
| Mutation     | In `shapeFillOverrides` (`packages/builder/src/shape-fields.ts`), evaluate the `gradientAngle` elision outside the `if (fields.gradientColors !== undefined)` block so a direction with no stops is stored. |
| Verified     | read, 2026-12-30                                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                                      |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-05 parseModel stores the normalised fill form > drops a gradient direction with no stops`

### RISK-app-tam-95 — A valid stored opacity is dropped on parse

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                       |
| Failure      | A shared link or payload restores a fill with a valid present `opacity` dropped, so the recipient edits a different model.                                                    |
| Impact       | 3 (Moderate): the shared model's fill differs from its normalised stored form, so the user notices a wrong fill on inspection; a fresh link or re-edit recovers.              |
| Likelihood   | 2 (Unlikely): needs a hand-edited, foreign or older payload carrying a non-normalised fill; the editor writes the normalised form today.                                      |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-app-tam-02`                                                                                                                                                              |
| Red if       | A valid fill with a stored `opacity` comes back without it.                                                                                                                   |
| Mutation     | In `parseShapeFill` (`src/model/parse.ts`), return `Object.assign(shapeFillOverrides(fields), base)` without the `{ opacity }` branch, so a present valid opacity is dropped. |
| Verified     | read, 2026-12-30                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `RISK-app-tam-05 parseModel stores the normalised fill form > keeps a valid present opacity`
- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > keeps a valid present opacity on the wire`

### RISK-app-tam-96 — The rotated y name's left blank drops below the sheet's padding

| Field        | Value                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                      |
| Failure      | The rotated y name's left blank is below the sheet's padding, so the y name sits closer than 28 px from the frame or clips the widest tick.                                 |
| Impact       | 3 (Moderate): The frame visibly does not hug the sheet; every style can drift.                                                                                              |
| Likelihood   | 2 (Unlikely): needs a layout/title-role edit; the fixed band is the guard.                                                                                                  |
| Tier         | medium                                                                                                                                                                      |
| Requirements | `REQ-app-tam-11`                                                                                                                                                            |
| Red if       | A style's y-name blank is below 28 px.                                                                                                                                      |
| Mutation     | In `yAxisTitleX` (`src/render/axes.ts`), drop the `- pad` term (`return plot.x - style.layout.tickGap - widest`), so the y name moves left and its blank falls below 28 px. |
| Verified     | read, 2026-12-30                                                                                                                                                            |
| Status       | tested                                                                                                                                                                      |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/layout.spec.ts` —
  `RISK-app-tam-09 the frame keeps its padding > the frame keeps its padding left of the y name`

### RISK-app-tam-97 — A region's alpha reaches its border

| Field        | Value                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                     |
| Failure      | The picker's alpha is applied to the region's border (`stroke-opacity`) or changes its stroke or weight, so the border fades with the fill instead of staying the style's. |
| Impact       | 3 (Moderate): The region is visibly wrong; the user can re-pick the alpha.                                                                                                 |
| Likelihood   | 2 (Unlikely): needs an override with an `opacity` value.                                                                                                                   |
| Tier         | medium                                                                                                                                                                     |
| Requirements | `REQ-app-tam-19`                                                                                                                                                           |
| Red if       | A region with stored `opacity: 0.4` has a `stroke-opacity`, or its `stroke` or `stroke-width` changes.                                                                     |
| Mutation     | In `appendRegions` (`src/render/regions.ts`), write the region's opacity as `stroke-opacity` instead of `fill-opacity`, so the border fades with the picker's alpha.       |
| Verified     | read, 2026-12-30                                                                                                                                                           |
| Status       | tested                                                                                                                                                                     |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `RISK-app-tam-12 a region’s alpha never reaches its border`

### RISK-app-tam-98 — The marker draft keeps a legacy hatch the plate cannot paint

| Field        | Value                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                    |
| Failure      | A marker with a stored legacy `fillPattern`, `patternColor` or `patternScale` keeps that hatch in the picker draft, so a choice writes the hatch colour and the plate stays on its old colour.                            |
| Impact       | 3 (Moderate): The pick looks applied but the plate stays the same; the author has to work around it.                                                                                                                      |
| Likelihood   | 3 (Possible): a marker in a pattern-mode style or a stored legacy hatch reaches it.                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                    |
| Requirements | `REQ-app-tam-10`, `REQ-app-tam-19`                                                                                                                                                                                        |
| Red if       | A colour picked on a marker with a stored `fillPattern` leaves the plate on the old colour, or the draft keeps the legacy hatch fields.                                                                                   |
| Mutation     | In `markerDraft` (`src/editor/domain/marker.ts`), keep the copied fill's `fillPattern`, `patternColor` and `patternScale` instead of deleting them, so the picker treats the marker as hatched and writes `patternColor`. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                    |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-fills.test.ts` —
  `RISK-app-tam-18 the marker fill policy > hands a stored fill to the picker as a solid fill, dropping a legacy hatch`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-18 picking a colour on a legacy-hatch marker paints the picked colour`

### RISK-app-tam-99 — Editing selection outline leaks into the exported SVG

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                           |
| Failure      | The download renders with the live selection, so a region's selection outline (`data-selection`) lands in the downloaded file.                                   |
| Impact       | 4 (Major): The shared file contains editing UI the user cannot remove from the image; a fresh export is needed.                                                  |
| Likelihood   | 2 (Unlikely): the export path calls a fresh `renderSheet` with nothing selected; a leak needs the live selection to be passed through.                           |
| Tier         | high                                                                                                                                                             |
| Requirements | `REQ-app-tam-04`, `REQ-app-tam-10`, `REQ-app-tam-16`                                                                                                             |
| Red if       | A downloaded SVG contains `data-selection`.                                                                                                                      |
| Mutation     | In `src/render/index.ts`, default `selectedRegionId` to `model.regions[0]?.id` when `options.selected` is undefined, so an export carries the selection outline. |
| Verified     | read, 2026-12-30                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-21 the SVG export carries no editing overlay`

### RISK-app-tam-100 — Marker affordances leak into the exported SVG

| Field        | Value                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                              |
| Failure      | The download renders with a selected marker, so the arrow control (`data-marker-arrow-arm`) or tip grip (`data-marker-leader-grip`) lands in the downloaded file.                   |
| Impact       | 4 (Major): The shared file contains editing UI the user cannot remove from the image; a fresh export is needed.                                                                     |
| Likelihood   | 2 (Unlikely): the export path calls a fresh `renderSheet` with nothing selected; a leak needs the live selection to be passed through.                                              |
| Tier         | high                                                                                                                                                                                |
| Requirements | `REQ-app-tam-04`, `REQ-app-tam-10`, `REQ-app-tam-16`                                                                                                                                |
| Red if       | A downloaded SVG contains `data-marker-arrow-arm` or `data-marker-leader-grip`.                                                                                                     |
| Mutation     | In `src/render/index.ts`, default `selectedMarkerId` to `model.markers[0]?.id` when `options.selected` is undefined, so an export of a model with a marker carries its affordances. |
| Verified     | read, 2026-12-30                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                              |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-21 an exported SVG carries no marker affordances`

### RISK-app-tam-101 — The downloaded SVG is not a standalone document

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                         |
| Failure      | The download is wrapped in an HTML page instead of an SVG root, so the exported file is not a standalone SVG document a viewer can open as the sheet.                          |
| Impact       | 4 (Major): The shared file cannot be opened as the exported sheet; a fresh export after a fix is needed.                                                                       |
| Likelihood   | 2 (Unlikely): the exporter serialises the fresh SVG root; a wrapper needs the export path to change.                                                                           |
| Tier         | high                                                                                                                                                                           |
| Requirements | `REQ-app-tam-04`, `REQ-app-tam-10`, `REQ-app-tam-16`                                                                                                                           |
| Red if       | The downloaded file's trimmed content does not start with the `<svg>` root (after an optional XML declaration).                                                                |
| Mutation     | In `packages/ui/src/sheet-export.ts`'s `buildPngSheet`, wrap `serializeSvg(sheet.svg, …)` in `<html><body>…</body></html>`, so the exported string has no standalone SVG root. |
| Verified     | read, 2026-12-30                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-21 the SVG export is a standalone document`

### RISK-app-tam-102 — A hidden description still appears in the export

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                          |
| Failure      | Unchecking "Include description" leaves the description in the downloaded SVG, or leaves its band so the sheet does not shrink.                                 |
| Impact       | 4 (Major): The downloaded sheet contains text the user removed and notices on inspection; a fresh export is needed.                                             |
| Likelihood   | 3 (Possible): both options are on by default in both dialogs.                                                                                                   |
| Tier         | high                                                                                                                                                            |
| Requirements | `REQ-app-tam-24`                                                                                                                                                |
| Red if       | A hidden description still appears in the downloaded file, or the sheet keeps its description band.                                                             |
| Mutation     | In `layoutSheet` (`src/render/layout.ts`), ignore `shouldIncludeDescription` in `hasDescriptor`, so an unchecked description still reserves and draws its band. |
| Verified     | read, 2026-12-30                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-25 hiding the description drops its band from the SVG export`

### RISK-app-tam-103 — An export dialog omits a title or description option

| Field        | Value                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                       |
| Failure      | A dialog omits the Include title or Include description option, so the user cannot hide that field from an export.           |
| Impact       | 4 (Major): The downloaded sheet contains text the user cannot remove from the dialog; a code fix is needed.                  |
| Likelihood   | 2 (Unlikely): needs an edit to the app's export options; both ship today.                                                    |
| Tier         | high                                                                                                                         |
| Requirements | `REQ-app-tam-24`                                                                                                             |
| Red if       | The SVG or PNG dialog omits the Include title or Include description checkbox.                                               |
| Mutation     | In `src/export-options.ts`, drop the description entry from `EXPORT_OPTIONS`, so both dialogs lose the description checkbox. |
| Verified     | read, 2026-12-30                                                                                                             |
| Status       | tested                                                                                                                       |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `RISK-app-tam-25 both dialogs offer title and description defaults in order`

### RISK-app-tam-104 — The sheet's accessible name is missing or wrong

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                               |
| Failure      | The rendered SVG loses its title-derived accessible name (falls back to a fixed label), so a screen reader announces the wrong name for the sheet. |
| Impact       | 3 (Moderate): a screen-reader user cannot reach the sheet's content; reloading does not recover.                                                   |
| Likelihood   | 2 (Unlikely): only an edit to the SVG root reaches it; the name ships today.                                                                       |
| Tier         | medium                                                                                                                                             |
| Requirements | `REQ-app-tam-17`                                                                                                                                   |
| Red if       | The canvas SVG's accessible name is not the model's title.                                                                                         |
| Mutation     | In `renderSheet` (`src/render/index.ts`), set the SVG root's `aria-label` to the fixed `'Sheet'` instead of the title.                             |
| Verified     | read, 2026-12-30                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/a11y.spec.ts` —
  `RISK-app-tam-47 the sheet is an image with its title as its name`

### RISK-app-tam-105 — A multi-line description is not split at its newlines

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                        |
| Failure      | The layout collapses the description's explicit line breaks, so a multi-line description wraps as one line and its band height is wrong.                                      |
| Impact       | 3 (Moderate): the description runs past the sheet or loses its lines; the next render or export may recover the geometry but the edit is disrupted.                           |
| Likelihood   | 2 (Unlikely): only an edit to the layout's description rule reaches it; the split ships today.                                                                                |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-app-tam-18`                                                                                                                                                              |
| Red if       | A multi-line description is not split at its newlines.                                                                                                                        |
| Mutation     | In `layoutSheet` (`src/render/layout.ts`), collapse whitespace by passing `descriptor.replace(/\s+/gu, ' ')` to `wrapToWidth`, so a multi-line description wraps as one line. |
| Verified     | read, 2026-12-30                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > breaks the description on explicit newlines`

### RISK-app-tam-106 — A long description line is not wrapped below the chart

| Field        | Value                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                          |
| Failure      | A long description line is kept on one line instead of wrapping below the chart, so it runs past the sheet.                                     |
| Impact       | 3 (Moderate): the description runs past the sheet; the next render or export may recover the geometry but the edit is disrupted.                |
| Likelihood   | 2 (Unlikely): only an edit to the layout's description rule reaches it; the wrap ships today.                                                   |
| Tier         | medium                                                                                                                                          |
| Requirements | `REQ-app-tam-18`                                                                                                                                |
| Red if       | A long description line is not split into wrapped lines.                                                                                        |
| Mutation     | In `layoutSheet` (`src/render/layout.ts`), replace `wrapToWidth(descriptor, …)` with `descriptor.split('\n')`, so a long line is never wrapped. |
| Verified     | read, 2026-12-30                                                                                                                                |
| Status       | tested                                                                                                                                          |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > wraps a long description line`

### RISK-app-tam-107 — An empty description keeps a dead band in the export

| Field        | Value                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                |
| Failure      | The layout reserves the description band even when the description is empty, so an export carries a dead strip below the plot and the sheet is taller than its content.               |
| Impact       | 3 (Moderate): The exported sheet is taller than its content; a fresh export after a fix is needed.                                                                                    |
| Likelihood   | 2 (Unlikely): needs a `hasDescriptor` edit in `layoutSheet`; the text check ships today.                                                                                              |
| Tier         | medium                                                                                                                                                                                |
| Requirements | `REQ-app-tam-11`, `REQ-app-tam-18`                                                                                                                                                    |
| Red if       | An empty description still reserves a band on an export.                                                                                                                              |
| Mutation     | In `layoutSheet` (`src/render/layout.ts`), change `descriptorLines.length > 0` to `descriptorLines.length >= 0` in `hasDescriptor`, so an empty export reserves the description band. |
| Verified     | read, 2026-12-30                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > drops an empty description band on an export`

### RISK-app-tam-108 — A placed marker does not keep the press point over an axis or the margin

| Field        | Value                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                   |
| Failure      | A press or double-click past the plot edge is clamped to the plot, so a marker placed over an axis or the margin lands away from the press point.                                        |
| Impact       | 3 (Moderate): the marker appears displaced; the author can re-place or drag it back.                                                                                                     |
| Likelihood   | 2 (Unlikely): needs a placement-mapping edit; the sheet clamp ships today.                                                                                                               |
| Tier         | medium                                                                                                                                                                                   |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                         |
| Red if       | A marker placed over an axis or the margin is not centred on the press point.                                                                                                            |
| Mutation     | In `placementPointOf` (`src/editor/geometry.ts`), return `toModelOf(state, model, event)` instead of mapping against the sheet bounds, so a press on the margin clamps to the plot edge. |
| Verified     | read, 2026-12-30                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 a placed marker keeps the press point, over an axis or the margin too`

### RISK-app-tam-109 — A second press on a marker fails to open its field before release

| Field        | Value                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                            |
| Failure      | The first press selects a marker but the second press of the pair does not open its inline field on pointerdown, so a quick double-click relies on the later dblclick event and a drifting second press drags the marker instead. |
| Impact       | 3 (Moderate): the quick edit gesture is unreliable; the author can click the marker again or reload.                                                                                                                              |
| Likelihood   | 3 (Possible): double-clicking a marker is an ordinary edit gesture.                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                            |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                                                                  |
| Red if       | A second press on the same marker within the double-press window leaves the inline field closed while the pointer is still down.                                                                                                  |
| Mutation     | In `pressMarker` (`src/editor/pointer.ts:161`), skip `dependencies.inlineEditor.start(element)` at `:179` in the double-press branch, so the second press opens no field before release.                                          |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                            |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 the second press on a marker opens its field before release`

### RISK-app-tam-110 — A press on an unselected marker does not select it

| Field        | Value                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                          |
| Failure      | A press on an unselected marker leaves it unselected, so its selection ring and arrow affordances never appear and its field opens on no press. |
| Impact       | 3 (Moderate): marker editing is blocked until the page is reloaded; selecting a marker starts every edit.                                       |
| Likelihood   | 3 (Possible): every marker edit starts with selecting an unselected marker.                                                                     |
| Tier         | medium                                                                                                                                          |
| Requirements | `REQ-app-tam-10`                                                                                                                                |
| Red if       | A press on an unselected marker leaves it unselected.                                                                                           |
| Mutation     | In `pressMarker` (`src/editor/pointer.ts`), remove `state.selected = { marker: hit.marker.id }`, so a press never selects the marker.           |
| Verified     | read, 2026-12-30                                                                                                                                |
| Status       | tested                                                                                                                                          |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 right-clicking an arrow handle keeps the author's arrow colour`

### RISK-app-tam-111 — A stationary press on a selected marker fails to open its field

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                     |
| Failure      | A stationary press on an already-selected marker does not open its inline field on release, so clicking a selected marker to retype it does nothing.                                       |
| Impact       | 3 (Moderate): retyping a marker is blocked; the author can deselect and reselect or reload.                                                                                                |
| Likelihood   | 3 (Possible): re-typing a selected marker is an ordinary edit step.                                                                                                                        |
| Tier         | medium                                                                                                                                                                                     |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                           |
| Red if       | A stationary press on a selected marker leaves its inline field closed.                                                                                                                    |
| Mutation     | In `createDrag`'s `onPointerUp` (`src/editor/drag.ts`), remove the click-to-type `dependencies.inlineEditor.start(group)` call, so a stationary press on a selected marker opens no field. |
| Verified     | read, 2026-12-30                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                     |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 clicking a selected marker types on it again`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 a stationary band press on a selected marker opens the field`

### RISK-app-tam-112 — Dragging a marker's body leaves it in place

| Field        | Value                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                    |
| Failure      | A drag started on a marker's plate does not move the marker, so the author cannot reposition a suite marker.                                                                              |
| Impact       | 3 (Moderate): the marker stays put; the author can reload the page and loses the edit.                                                                                                    |
| Likelihood   | 3 (Possible): dragging the plate is the documented move gesture.                                                                                                                          |
| Tier         | medium                                                                                                                                                                                    |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                          |
| Red if       | A body drag leaves the marker's plate at its previous position.                                                                                                                           |
| Mutation     | In `createDrag`'s `onPointerMove` (`src/editor/drag.ts`), return from the `mode === 'body'` branch before assigning `gesture.marker.at = clampMarkerAt(...)`, so the plate does not move. |
| Verified     | read, 2026-12-30                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                    |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 dragging never selects the text on the sheet`

### RISK-app-tam-113 — Arrow keys fail to nudge the selected marker

| Field        | Value                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                            |
| Failure      | Pressing an arrow key with a marker selected leaves it in place, so keyboard nudging does not move the marker.                                    |
| Impact       | 3 (Moderate): keyboard nudging is blocked; the author can drag the marker instead.                                                                |
| Likelihood   | 2 (Unlikely): needs an edit to `nudge`; the keymap wires it today.                                                                                |
| Tier         | medium                                                                                                                                            |
| Requirements | `REQ-app-tam-10`                                                                                                                                  |
| Red if       | An arrow-key press leaves the selected marker's position unchanged.                                                                               |
| Mutation     | In `selection.nudge` (`src/editor/selection.ts`), set `x: marker.at.x` instead of `marker.at.x + deltaX`, so ArrowRight does not move the marker. |
| Verified     | read, 2026-12-30                                                                                                                                  |
| Status       | tested                                                                                                                                            |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 the arrow keys nudge the selected marker`

### RISK-app-tam-114 — A double-click on a marker nudges it while opening its field

| Field        | Value                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                           |
| Failure      | The second press of a double-click lands on the plate's body and starts a body drag instead of opening the field, so a double-click with a small pointer drift moves the marker. |
| Impact       | 3 (Moderate): the marker visibly shifts; recoverable by dragging it back or undo.                                                                                                |
| Likelihood   | 3 (Possible): double-clicking a marker is an ordinary edit gesture and small drift is common.                                                                                    |
| Tier         | medium                                                                                                                                                                           |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                 |
| Red if       | A double-click on a marker with a 6 px drift moves the plate while opening its editor.                                                                                           |
| Mutation     | In `pressMarker` (`src/editor/pointer.ts:161-182`), remove the double-press branch so the second press of a pair starts a body drag; the 6 px drift moves the marker.            |
| Verified     | read, 2026-12-30                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                           |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 a double-click on a marker opens its editor and does not nudge it`

### RISK-app-tam-115 — A double-click on a marker's plate also places a new marker

| Field        | Value                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                    |
| Failure      | A double-click on a marker's plate (with its editor open) also places a second marker under the pointer, leaving an extra marker on the sheet.                                            |
| Impact       | 3 (Moderate): editing a marker adds an unintended marker; the author has to delete it; recoverable by delete or undo.                                                                     |
| Likelihood   | 3 (Possible): double-clicking a marker is an ordinary edit gesture.                                                                                                                       |
| Tier         | medium                                                                                                                                                                                    |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                          |
| Red if       | A double-click on a marker adds a second marker.                                                                                                                                          |
| Mutation     | In `onDoubleClick` (`src/editor/pointer.ts`), remove `dependencies.inlineEditor.hasActive() \|\|` from the early return, so a double-click on an open marker editor also places a marker. |
| Verified     | read, 2026-12-30                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                    |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 double-clicking a marker keeps its click and adds nothing`

### RISK-app-tam-116 — The marker editor centres on the leader instead of the plate

| Field        | Value                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                                                   |
| Failure      | The inline editor hook wraps the marker's plate and its leader, so the editor input centres on the combined plate-and-leader box instead of the plate's words when the marker has a leader.                              |
| Impact       | 3 (Moderate): the editing field appears away from the marker words; the author notices and re-edits.                                                                                                                     |
| Likelihood   | 2 (Unlikely): needs an edit to the render/editor hook; the hook wraps only the plate today.                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                   |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                                                         |
| Red if       | The inline editor's centre is not within 3 px of the plate's centre (it sits on the plate-plus-leader box).                                                                                                              |
| Mutation     | In `appendMarker` (`src/render/markers.ts`), append the `[data-marker-leader]` group inside the `[data-marker-text]` plate group instead of the outer `[data-marker]` group, so the editor hook measures plate ∪ leader. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 the marker editor centres on the plate, not the leader`

### RISK-app-tam-117 — A short marker label's plate shrinks below its minimum size

| Field        | Value                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                    |
| Failure      | The plate's 48×40 minimum is dropped, so a short label's plate shrinks below the documented minimum hit and reading size. |
| Impact       | 2 (Minor): the marker is slightly smaller and harder to grab and read; no task is blocked.                                |
| Likelihood   | 2 (Unlikely): needs an edit to the minimum constants; they ship today.                                                    |
| Tier         | low                                                                                                                       |
| Requirements | `REQ-app-tam-10`                                                                                                          |
| Red if       | A short label's plate is smaller than 48 px wide or 40 px tall.                                                           |
| Mutation     | In `src/render/marker-layout.ts`, set `MARKER_MIN_WIDTH = 0`, so a short label's plate shrinks below 48 px.               |
| Verified     | read, 2026-12-30                                                                                                          |
| Status       | low_risk                                                                                                                  |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-52 a short label gets the minimum plate` → remove

### RISK-app-tam-118 — A no-move press on the arrow control fails to arm the leader tip

| Field        | Value                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                   |
| Failure      | A press on the selected marker's arrow control that never moves does not arm the next sheet press as the leader tip, so the two-press arrow gesture draws no leader.                     |
| Impact       | 3 (Moderate): the leader cannot be drawn with the arrow control; the author can drag the band instead or reload.                                                                         |
| Likelihood   | 3 (Possible): the arrow control is the documented leader gesture.                                                                                                                        |
| Tier         | medium                                                                                                                                                                                   |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                         |
| Red if       | After a stationary press on the arrow control, the next press on the sheet leaves no `[data-marker-leader]`.                                                                             |
| Mutation     | In `createDrag`'s `onPointerUp` (`src/editor/drag.ts`), skip `state.armedLeader = gesture.marker.id` in the `fromArrowControl` branch, so a stationary arrow-control press arms nothing. |
| Verified     | read, 2026-12-30                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 the arrow control arms the press that sets the tip`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 a double-click with an armed arrow sets the tip and does not open the field`

### RISK-app-tam-119 — An armed arrow survives a selection change

| Field        | Value                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                            |
| Failure      | A selection change (a placement or a preset pick) leaves the armed arrow live, so the next plain sheet press writes a stale leader instead of selecting a region. |
| Impact       | 3 (Moderate): a press does the wrong thing; the author can undo or reload.                                                                                        |
| Likelihood   | 3 (Possible): arming an arrow then changing selection is an ordinary sequence.                                                                                    |
| Tier         | medium                                                                                                                                                            |
| Requirements | `REQ-app-tam-10`                                                                                                                                                  |
| Red if       | After a selection change an armed arrow is still live, so the next sheet press writes a leader or is swallowed.                                                   |
| Mutation     | In `selection.select` (`src/editor/selection.ts`), remove `state.armedLeader = undefined;`, so a selection change leaves the armed arrow live.                    |
| Verified     | read, 2026-12-30                                                                                                                                                  |
| Status       | tested                                                                                                                                                            |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 an armed arrow is abandoned by a placement`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 a preset pick abandons an armed arrow`

### RISK-app-tam-120 — An armed placement loses a press on the arrow control

| Field        | Value                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                   |
| Failure      | With Add marker armed, a press on a selected marker's arrow control starts an arrow gesture instead of placing the marker at the control, so the armed placement is lost.                                |
| Impact       | 3 (Moderate): the placement is lost; the author has to arm again and press the sheet.                                                                                                                    |
| Likelihood   | 3 (Possible): Add marker armed then pressing over a selected marker's control is an ordinary placement.                                                                                                  |
| Tier         | medium                                                                                                                                                                                                   |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                                         |
| Red if       | With Add marker armed, a press on the arrow control places no marker and arms an arrow instead.                                                                                                          |
| Mutation     | In the `candidates` list (`src/editor/pointer.ts`), place the `hitArrowArm` candidate before `hitArmedPlacement`, so an armed press on the control starts the arrow gesture instead of placing a marker. |
| Verified     | read, 2026-12-30                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 an armed placement wins a press on the arrow control`

### RISK-app-tam-121 — Right-clicking an arrow handle leaves the leader in place

| Field        | Value                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                              |
| Failure      | A secondary click on the selected marker's arrow handle suppresses the menu but leaves the leader in place, so the author cannot remove the leader from its handle. |
| Impact       | 3 (Moderate): the leader stays; the author can reload the page to lose it.                                                                                          |
| Likelihood   | 3 (Possible): right-clicking the handle is the documented leader delete.                                                                                            |
| Tier         | medium                                                                                                                                                              |
| Requirements | `REQ-app-tam-10`                                                                                                                                                    |
| Red if       | Right-clicking an arrow handle leaves the marker's `[data-marker-leader]` present.                                                                                  |
| Mutation     | In `onContextMenu` (`src/editor/pointer.ts`), return before `marker.target = undefined` (`:312`), so a right-click on an arrow handle leaves the leader in place.   |
| Verified     | read, 2026-12-30                                                                                                                                                    |
| Status       | tested                                                                                                                                                              |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 right-clicking an arrow handle removes the leader`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 right-clicking an arrow handle keeps the author's arrow colour`

### RISK-app-tam-122 — The arrow affordances show no pointer cursor

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                     |
| Failure      | Hovering the selected marker's arrow control or tip handle leaves the default cursor, so the affordances give no pointer feedback that they are clickable.                                 |
| Impact       | 1 (Cosmetic): no task is blocked; the control is still drawn and clickable; nothing to recover.                                                                                            |
| Likelihood   | 2 (Unlikely): needs an edit to the hover cursor rule; it ships today.                                                                                                                      |
| Tier         | low                                                                                                                                                                                        |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                           |
| Red if       | Hovering an arrow affordance does not set the container's cursor to `pointer`.                                                                                                             |
| Mutation     | In `createDrag`'s `onPointerMove` (`src/editor/drag.ts`), set `canvas.style.cursor = ''` even while an arrow affordance is under the pointer, so the hover cursor never becomes `pointer`. |
| Verified     | read, 2026-12-30                                                                                                                                                                           |
| Status       | low_risk                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `RISK-app-tam-53 the arrow affordances show the pointer cursor` → remove

### RISK-app-tam-123 — Undo or redo is missing from the toolbar

| Field        | Value                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                     |
| Failure      | One of the two history buttons is dropped from the shared leading append, so the author cannot undo or redo an edit.                                       |
| Impact       | 3 (Moderate): history control is lost; the author has to reload and loses later edits.                                                                     |
| Likelihood   | 2 (Unlikely): needs an edit to the shared append; both ship today.                                                                                         |
| Tier         | medium                                                                                                                                                     |
| Requirements | `REQ-app-tam-14`                                                                                                                                           |
| Red if       | The toolbar has no Undo or no Redo button.                                                                                                                 |
| Mutation     | In `createToolbar` (`packages/ui/src/toolbar.ts`), drop `controls.redo` from `element.append(controls.undo, controls.redo)`, so the Redo button is absent. |
| Verified     | read, 2026-12-30                                                                                                                                           |
| Status       | tested                                                                                                                                                     |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/toolbar.spec.ts` —
  `RISK-app-tam-56 undo and redo are both present and control the history`

### RISK-app-tam-124 — The hidden inventory omits the region names

| Field        | Value                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                   |
| Failure      | The visually hidden inventory stops naming the mindsets regions, so a screen-reader user cannot read the regions the sheet draws.      |
| Impact       | 3 (Moderate): The sheet's content is unreachable for assistive technology; only a code fix recovers.                                   |
| Likelihood   | 2 (Unlikely): needs an edit to the inventory builder; it lists them today.                                                             |
| Tier         | medium                                                                                                                                 |
| Requirements | `REQ-app-tam-17`                                                                                                                       |
| Red if       | The `[data-marker-summary]` inventory omits a region name.                                                                             |
| Mutation     | In `sheetInventory` (`src/editor/render.ts`), skip appending the `Mindsets` heading and region list, so the inventory names no region. |
| Verified     | read, 2026-12-30                                                                                                                       |
| Status       | tested                                                                                                                                 |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/a11y.spec.ts` —
  `RISK-app-tam-80 the inventory names the regions the sheet draws`

### RISK-app-tam-125 — The hidden inventory omits the shown avoid zones

| Field        | Value                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                          |
| Failure      | The visually hidden inventory stops naming the shown avoid zones, so a screen-reader user cannot read the avoid bands the sheet draws.                                                        |
| Impact       | 3 (Moderate): The sheet's content is unreachable for assistive technology; only a code fix recovers.                                                                                          |
| Likelihood   | 2 (Unlikely): needs an edit to the inventory builder; it lists them today.                                                                                                                    |
| Tier         | medium                                                                                                                                                                                        |
| Requirements | `REQ-app-tam-17`                                                                                                                                                                              |
| Red if       | The `[data-marker-summary]` inventory omits the shown avoid zones.                                                                                                                            |
| Mutation     | In `sheetInventory` (`src/editor/render.ts`), remove the `wrapper.append(heading('Avoid zones'), listOf(...))` call inside `if (view.avoidZones)`, so the shown avoid zones are never listed. |
| Verified     | read, 2026-12-30                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                        |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/a11y.spec.ts` —
  `RISK-app-tam-80 the inventory names the shown avoid zones`

### RISK-app-tam-126 — The contextual colour control loses its name

| Field        | Value                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | a11y                                                                                                                                                                                                               |
| Failure      | The colour trigger loses its documented accessible name once a region is selected, so a screen-reader user can no longer tell the contextual control apart or reach it.                                            |
| Impact       | 3 (Moderate): The tool is unreachable for assistive technology; a code fix recovers.                                                                                                                               |
| Likelihood   | 2 (Unlikely): needs an edit to the toolbar section or the shared control; every control carries a name today.                                                                                                      |
| Tier         | medium                                                                                                                                                                                                             |
| Requirements | `REQ-app-tam-17`                                                                                                                                                                                                   |
| Red if       | The colour button no longer exposes the name `Colour` once a region is selected.                                                                                                                                   |
| Mutation     | In `syncToolbar` (`src/editor/toolbar.ts`), set the colour trigger's `aria-label` to a fixed `'Region fill'` instead of `shapeFill.label()`, so the contextual colour control no longer exposes the name `Colour`. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                             |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/a11y.spec.ts` —
  `RISK-app-tam-81 the colour control has a role and a name once a region is selected`

### RISK-app-tam-127 — A `plain-halo` label draws a seat circle

| Field        | Value                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                        |
| Failure      | A `plain-halo` style draws the seat disc its treatment has no ground for, so the draftsman label paints a disc and the icon takes a seat colour instead of the plane's ink. |
| Impact       | 3 (Moderate): The region label's treatment is wrong; a code fix recovers.                                                                                                   |
| Likelihood   | 2 (Unlikely): needs an edit to the label renderer; the hook ships today.                                                                                                    |
| Tier         | medium                                                                                                                                                                      |
| Requirements | `REQ-app-tam-20`                                                                                                                                                            |
| Red if       | A `plain-halo` label draws a seat circle (or its icon stroke is not the plane ink).                                                                                         |
| Mutation     | In `iconSeat` (`src/render/labels.ts`), remove the `plain-halo` early return so a `plain-halo` style returns a chip-coloured seat, and the label draws the disc.            |
| Verified     | read, 2026-12-30                                                                                                                                                            |
| Status       | tested                                                                                                                                                                      |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/icons.spec.ts` —
  `RISK-app-tam-82 draftsman keeps the icon on the plane`

### RISK-app-tam-128 — A plain-halo avoid label's words fall below 4.5:1 on its halo

| Field        | Value                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                       |
| Failure      | The words on a `plain-halo` avoid label drop below 4.5:1 against their halo, so the warning vanishes into its own ground.                                  |
| Impact       | 3 (Moderate): The avoid zone's name is unreadable for a low-vision reader; a style or theme switch may dodge it, but the shipped look is wrong.            |
| Likelihood   | 2 (Unlikely): only a palette or label-colour edit introduces it; every pair passes today.                                                                  |
| Tier         | medium                                                                                                                                                     |
| Requirements | `REQ-app-tam-20`, `REQ-app-tam-22`                                                                                                                         |
| Red if       | A `plain-halo` avoid label's words are below 4.5:1 on its halo in any style or theme.                                                                      |
| Mutation     | In `avoidTextColor` (`src/render/labels.ts`), return `palette.chip` for `plain-halo` instead of `palette.avoid`, so the words match the halo ground (1:1). |
| Verified     | read, 2026-12-30                                                                                                                                           |
| Status       | tested                                                                                                                                                     |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/style.test.ts` —
  `RISK-app-tam-84 keeps every plain-halo avoid label legible on its halo, in both themes`

### RISK-app-tam-129 — The unseated avoid glyph falls below 3:1 on the plane

| Field        | Value                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                       |
| Failure      | The unseated avoid glyph drops below 3:1 against the plane, so the avoid mark vanishes.                                                                                    |
| Impact       | 3 (Moderate): The avoid zone's mark is unreadable for a low-vision reader; a style or theme switch may dodge it, but the shipped look is wrong.                            |
| Likelihood   | 2 (Unlikely): only a palette edit introduces it; every pair passes today.                                                                                                  |
| Tier         | medium                                                                                                                                                                     |
| Requirements | `REQ-app-tam-20`, `REQ-app-tam-22`                                                                                                                                         |
| Red if       | The unseated avoid glyph is below 3:1 on the plane in any style or theme.                                                                                                  |
| Mutation     | In `mindsetsCanvas` (`src/vocabulary.ts`), derive `avoid` from `seed.paper[theme]` (the background) instead of `seed.danger[theme]`, so the glyph matches the plane (1:1). |
| Verified     | read, 2026-12-30                                                                                                                                                           |
| Status       | tested                                                                                                                                                                     |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/style.test.ts` —
  `RISK-app-tam-84 keeps the unseated avoid icon visible on the plane`

### RISK-app-tam-130 — A region with a degenerate polygon is accepted instead of rejecting the payload

| Field        | Value                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                               |
| Failure      | A share-link payload with a degenerate region polygon is repaired (accepted) instead of rejected whole, so the editor opens on a model the author never had instead of the default. |
| Impact       | 3 (Moderate): the wrong model replaces the default; the user can notice and clear the hash or reload.                                                                               |
| Likelihood   | 2 (Unlikely): a corrupt payload needs a truncated or hand-edited link, but the parse gate is the only thing between it and the editor.                                              |
| Tier         | medium                                                                                                                                                                              |
| Requirements | `REQ-app-tam-03`                                                                                                                                                                    |
| Red if       | A payload with one degenerate region polygon is handed back as a model instead of rejected whole.                                                                                   |
| Mutation     | In `parsePolygon` (`src/model/parse.ts`), drop the `value.length < MIN_POLYGON_POINTS` check, so a two-point boundary is accepted.                                                  |
| Verified     | read, 2026-12-30                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                              |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `parseModel > rejects a region with a degenerate polygon`

### RISK-app-tam-131 — A non-finite region coordinate is accepted instead of rejecting the payload

| Field        | Value                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                       |
| Failure      | A share-link payload with a non-finite region coordinate is repaired (accepted) instead of rejected whole, so the editor opens on a model the author never had instead of the default.      |
| Impact       | 3 (Moderate): the wrong model replaces the default; the user can notice and clear the hash or reload.                                                                                       |
| Likelihood   | 2 (Unlikely): a corrupt payload needs a truncated or hand-edited link, but the parse gate is the only thing between it and the editor.                                                      |
| Tier         | medium                                                                                                                                                                                      |
| Requirements | `REQ-app-tam-03`                                                                                                                                                                            |
| Red if       | A payload with a non-finite region coordinate is handed back as a model instead of rejected whole.                                                                                          |
| Mutation     | In `parsePoint` (`src/model/parse.ts`), replace `isFiniteNumber(value.x) && isFiniteNumber(value.y)` with `typeof value.x === 'number' && typeof value.y === 'number'`, so NaN is accepted. |
| Verified     | read, 2026-12-30                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                      |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `parseModel > rejects a non-finite coordinate`

### RISK-app-tam-132 — A duplicate region id is skipped instead of rejecting the payload

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                      |
| Failure      | A share-link payload with a duplicate region id is repaired (the duplicate skipped) instead of rejected whole, so the editor opens on a model the author never had instead of the default. |
| Impact       | 3 (Moderate): the wrong model replaces the default; the user can notice and clear the hash or reload.                                                                                      |
| Likelihood   | 2 (Unlikely): a corrupt payload needs a truncated or hand-edited link, but the parse gate is the only thing between it and the editor.                                                     |
| Tier         | medium                                                                                                                                                                                     |
| Requirements | `REQ-app-tam-03`                                                                                                                                                                           |
| Red if       | A payload with a duplicate region id is handed back as a model with the duplicate skipped instead of rejected whole.                                                                       |
| Mutation     | In `parseRegions` (`src/model/parse.ts`), `continue` when `ids.has(region.id)` instead of returning `undefined`, so a duplicate id is skipped.                                             |
| Verified     | read, 2026-12-30                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                     |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `parseModel > rejects a duplicate region id`

### RISK-app-tam-133 — A payload with too many markers is accepted instead of rejected

| Field        | Value                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                   |
| Failure      | A share-link payload with more than `MAX_MARKERS` markers is repaired (accepted) instead of rejected whole, so the editor opens on a model the author never had instead of the default. |
| Impact       | 3 (Moderate): the wrong model replaces the default; the user can notice and clear the hash or reload.                                                                                   |
| Likelihood   | 2 (Unlikely): a corrupt payload needs a truncated or hand-edited link, but the parse gate is the only thing between it and the editor.                                                  |
| Tier         | medium                                                                                                                                                                                  |
| Requirements | `REQ-app-tam-03`                                                                                                                                                                        |
| Red if       | A payload with more than `MAX_MARKERS` markers is handed back as a model instead of rejected whole.                                                                                     |
| Mutation     | In `parseMarkers` (`src/model/parse.ts`), remove the `value.length > MAX_MARKERS` rejection, so too many markers parse.                                                                 |
| Verified     | read, 2026-12-30                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                  |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `parseModel > rejects too many markers`

### RISK-app-tam-134 — A valid `#p=` link loses a marker's fill override

| Field        | Value                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                 |
| Failure      | A shared link restores the markers but loses a marker's fill override, so the recipient edits a different model.                        |
| Impact       | 4 (Major): the shared model is wrong in a way the user notices on inspection; a fresh link or manual repair is needed.                  |
| Likelihood   | 3 (Possible): any shared link that carries a marker with a fill reaches it.                                                             |
| Tier         | high                                                                                                                                    |
| Requirements | `REQ-app-tam-02`                                                                                                                        |
| Red if       | A valid `#p=` link comes back with a marker `fill` missing.                                                                             |
| Mutation     | In `parseMarker` (`src/model/parse.ts`), parse but do not assign `marker.fill = fill`, so the marker's fill override is lost on decode. |
| Verified     | read, 2026-12-30                                                                                                                        |
| Status       | tested                                                                                                                                  |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > round-trips a marker fill override`

### RISK-app-tam-135 — A valid `#p=` link loses a marker's leader colour

| Field        | Value                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                |
| Failure      | A shared link restores the markers but loses the leader colour `arrow`, so the recipient sees a different leader ink.  |
| Impact       | 4 (Major): the shared model is wrong in a way the user notices on inspection; a fresh link or manual repair is needed. |
| Likelihood   | 3 (Possible): any shared link that carries a marker with a leader reaches it.                                          |
| Tier         | high                                                                                                                   |
| Requirements | `REQ-app-tam-02`                                                                                                       |
| Red if       | A valid `#p=` link comes back with a marker `arrow` missing.                                                           |
| Mutation     | In `parseMarker` (`src/model/parse.ts`), drop `marker.arrow = value.arrow`, so the leader colour is lost on parse.     |
| Verified     | read, 2026-12-30                                                                                                       |
| Status       | tested                                                                                                                 |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > round-trips a marker leader colour`

### RISK-app-tam-136 — A valid `#p=` link mangles non-ASCII text

| Field        | Value                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                          |
| Failure      | A shared link restores the model but mangles a non-ASCII character in a marker's text, so the recipient edits a different model. |
| Impact       | 4 (Major): the shared model is wrong in a way the user notices on inspection; a fresh link or manual repair is needed.           |
| Likelihood   | 3 (Possible): any shared link that carries non-ASCII text reaches it.                                                            |
| Tier         | high                                                                                                                             |
| Requirements | `REQ-app-tam-02`                                                                                                                 |
| Red if       | A valid `#p=` link comes back with non-ASCII text mangled.                                                                       |
| Mutation     | In `parseMarker` (`src/model/parse.ts`), replace non-ASCII characters in `text` with `?`, so `Équipe ✅` comes back mangled.     |
| Verified     | read, 2026-12-30                                                                                                                 |
| Status       | tested                                                                                                                           |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > round-trips non-ASCII text`
