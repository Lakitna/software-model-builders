# Risks — test-automation-mindsets (`tam`)

The app's own model, renderer, editor and export. Shell and package contracts are cited, not
restated: a bare `REQ-NN` is the root shell file; this app's ids are `REQ-app-tam-NN`. A risk lives
here when the failure is in this app's code, not in a shared package.

Medium+ totals: 27 tested · 0 partial · 7 gap · 0 stale · 0 suspect · 0 untestable.

| Risk              | Tier   | Kind    | Status   |
| ----------------- | ------ | ------- | -------- |
| `RISK-app-tam-01` | medium | model   | tested   |
| `RISK-app-tam-02` | medium | model   | tested   |
| `RISK-app-tam-03` | medium | model   | tested   |
| `RISK-app-tam-04` | medium | model   | tested   |
| `RISK-app-tam-05` | high   | storage | tested   |
| `RISK-app-tam-06` | medium | render  | tested   |
| `RISK-app-tam-07` | medium | render  | tested   |
| `RISK-app-tam-08` | medium | render  | tested   |
| `RISK-app-tam-09` | medium | render  | tested   |
| `RISK-app-tam-10` | medium | render  | tested   |
| `RISK-app-tam-11` | medium | render  | tested   |
| `RISK-app-tam-12` | medium | render  | tested   |
| `RISK-app-tam-13` | medium | editor  | gap      |
| `RISK-app-tam-14` | medium | editor  | gap      |
| `RISK-app-tam-15` | medium | render  | tested   |
| `RISK-app-tam-16` | medium | render  | tested   |
| `RISK-app-tam-17` | medium | render  | tested   |
| `RISK-app-tam-18` | medium | editor  | tested   |
| `RISK-app-tam-19` | medium | a11y    | tested   |
| `RISK-app-tam-20` | high   | a11y    | gap      |
| `RISK-app-tam-21` | medium | export  | tested   |
| `RISK-app-tam-22` | high   | export  | gap      |
| `RISK-app-tam-23` | medium | export  | gap      |
| `RISK-app-tam-24` | medium | export  | gap      |
| `RISK-app-tam-25` | high   | export  | tested   |
| `RISK-app-tam-26` | medium | export  | tested   |
| `RISK-app-tam-27` | medium | export  | gap      |
| `RISK-app-tam-28` | medium | editor  | tested   |
| `RISK-app-tam-29` | medium | editor  | tested   |
| `RISK-app-tam-30` | medium | editor  | tested   |
| `RISK-app-tam-31` | medium | editor  | tested   |
| `RISK-app-tam-32` | medium | editor  | tested   |
| `RISK-app-tam-33` | medium | render  | tested   |
| `RISK-app-tam-34` | medium | editor  | tested   |
| `RISK-app-tam-35` | low    | model   | low_risk |

### RISK-app-tam-01 — A malformed `#p=` payload is partly applied instead of rejected whole

| Field        | Value                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                               |
| Failure      | A share-link payload with one malformed region is repaired or its bad entry is skipped, so the editor opens on a model the author never had instead of the default. |
| Impact       | 3 (Moderate): The wrong model replaces the default; the user can notice and clear the hash or reload.                                                               |
| Likelihood   | 2 (Unlikely): a corrupt payload needs a truncated or hand-edited link, but the parse gate is the only thing between it and the editor.                              |
| Tier         | medium                                                                                                                                                              |
| Requirements | `REQ-app-tam-03`                                                                                                                                                    |
| Red if       | A payload with one non-object region, or a duplicate region id, is handed back as a model with that entry dropped instead of rejected whole.                        |
| Mutation     | In `parseRegions`, `continue` instead of `return undefined` when `parseRegion` rejects an entry.                                                                    |
| Verified     | read, 2026-12-01                                                                                                                                                    |
| Status       | tested                                                                                                                                                              |
| Tracked by   | none                                                                                                                                                                |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `parseModel > rejects a region with a degenerate polygon`
- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `parseModel > rejects a non-finite coordinate, a duplicate id and too many markers`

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
| Tracked by   | none                                                                                                                            |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `parseModel > rejects anything that is not this builder’s model`

### RISK-app-tam-03 — A partial `view` block half-changes the sheet

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                     |
| Failure      | A stored view block with only one of its two flags is accepted, so the missing toggle is silently defaulted and a tampered link paints a sheet the author did not choose. |
| Impact       | 3 (Moderate): The sheet shows the wrong avoid-zone or region-label state; a reload with a good link recovers.                                                             |
| Likelihood   | 2 (Unlikely): needs a hand-edited or partially written view block.                                                                                                        |
| Tier         | medium                                                                                                                                                                    |
| Requirements | `REQ-app-tam-14`                                                                                                                                                          |
| Red if       | `view: { avoidZones: true }` (or a non-boolean flag) is accepted with the missing flag defaulted.                                                                         |
| Mutation     | Make `parseView` fill a missing flag from `DEFAULT_VIEW` instead of returning `undefined`.                                                                                |
| Verified     | read, 2026-12-01                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |
| Tracked by   | none                                                                                                                                                                      |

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
| Tracked by   | none                                                                                                                                                                          |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `createDefaultModel > is stable: two defaults are equal and share nothing`

### RISK-app-tam-05 — A valid `#p=` link loses a marker field

| Field        | Value                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                              |
| Failure      | A shared link restores the markers but loses a leader target, a fill override, the leader colour or a non-ASCII character, so the recipient edits a different model. |
| Impact       | 4 (Major): The shared model is wrong in a way the user notices on inspection; a fresh link or manual repair is needed.                                               |
| Likelihood   | 3 (Possible): any shared link that carries a marker with a leader or a fill reaches it.                                                                              |
| Tier         | high                                                                                                                                                                 |
| Requirements | `REQ-app-tam-02`                                                                                                                                                     |
| Red if       | A valid `#p=` link comes back missing any marker field it carried.                                                                                                   |
| Mutation     | Drop `marker.arrow = value.arrow` (or the `target` assignment) from `parseMarker`.                                                                                   |
| Verified     | read, 2026-12-01                                                                                                                                                     |
| Status       | tested                                                                                                                                                               |
| Tracked by   | none                                                                                                                                                                 |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/wire.test.ts` —
  `encodeModel / decodeModel > round-trips markers, a leader, a fill override and non-ASCII text`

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
| Tracked by   | none                                                                                                                                         |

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
| Tracked by   | none                                                                                                                           |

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
| Tracked by   | none                                                                                                                                     |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/geometry.test.ts` —
  `yGridValues > covers every log subdivision inside the axis, sorted`
- unit — `apps/test-automation-mindsets/tests/unit/geometry.test.ts` —
  `yGridValues > spaces every decade equally, which is what makes the grid read as a log scale`

### RISK-app-tam-09 — The frame loses its 28 px blank on a style or role-size change

| Field        | Value                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                             |
| Failure      | The title's ink top or the rotated y name's left blank is not the sheet's padding, so a style switch or a title size change reopens a dead band or clips the name. |
| Impact       | 3 (Moderate): The frame visibly does not hug the sheet; every style can drift.                                                                                     |
| Likelihood   | 2 (Unlikely): needs a layout/title-role edit; the fixed band is the guard.                                                                                         |
| Tier         | medium                                                                                                                                                             |
| Requirements | `REQ-app-tam-11`                                                                                                                                                   |
| Red if       | A style's title ink top is not 28 px below the frame, or the y-name blank is below 28 px.                                                                          |
| Mutation     | Replace `titleBaseline`'s `band * TITLE_INK_TOP + size * INK_ASCENT` with a fixed baseline.                                                                        |
| Verified     | read, 2026-12-01                                                                                                                                                   |
| Status       | tested                                                                                                                                                             |
| Tracked by   | none                                                                                                                                                               |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > puts the top blank at the sheet’s padding for every role size`
- gui — `apps/test-automation-mindsets/tests/e2e/layout.spec.ts` —
  `REQ-app-tam-11 the frame keeps its padding > the frame keeps its padding above the title and left of the y name`

### RISK-app-tam-10 — The sheet width depends on the model

| Field        | Value                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                            |
| Failure      | A wider model or a different preset changes the sheet's width or plot, so the export and the canvas stop being one fixed drawing. |
| Impact       | 3 (Moderate): The drawing and the export drift; every style's layout assumptions break.                                           |
| Likelihood   | 2 (Unlikely): needs a layout edit; the width is model-independent by construction.                                                |
| Tier         | medium                                                                                                                            |
| Requirements | `REQ-app-tam-11`                                                                                                                  |
| Red if       | Full and Simplified produce different widths or plot boxes.                                                                       |
| Mutation     | Make `layoutSheet` width use `model.regions.length` or a boundary extent.                                                         |
| Verified     | read, 2026-12-01                                                                                                                  |
| Status       | tested                                                                                                                            |
| Tracked by   | none                                                                                                                              |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > is a fixed drawing: the width does not depend on the model`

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
| Tracked by   | none                                                                                                                                              |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `paint > lets an author’s colour win outright`
- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `paint > paints a region with the style’s hatch when the style hatches`

### RISK-app-tam-12 — A region's alpha reaches the border or is lost

| Field        | Value                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                            |
| Failure      | The picker's alpha is applied to the region's stroke or not written at all, so the fill stays opaque or the border fades with it. |
| Impact       | 3 (Moderate): The region is visibly wrong; the user can re-pick the alpha.                                                        |
| Likelihood   | 2 (Unlikely): needs an override with an `opacity` value.                                                                          |
| Tier         | medium                                                                                                                            |
| Requirements | `REQ-app-tam-19`                                                                                                                  |
| Red if       | A region with stored `opacity: 0.4` paints at `fill-opacity` other than `0.4`, or its `stroke`/`stroke-width` changes.            |
| Mutation     | Apply the opacity to `stroke-opacity` in `appendRegions` instead of `fill-opacity`.                                               |
| Verified     | read, 2026-12-01                                                                                                                  |
| Status       | tested                                                                                                                            |
| Tracked by   | none                                                                                                                              |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `REQ-app-tam-19 a region paints at the alpha the picker stored`
- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `region fill-opacity (REQ-app-tam-19) > resolves the alpha the region paints at, and 1 with no override`

### RISK-app-tam-13 — A fill picked on one region is committed to the selected region

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                         |
| Failure      | A colour or fill picked on region A is written to whatever is selected when the picker closes, so a press on region B to dismiss the picker repaints B and leaves A unchanged. |
| Impact       | 3 (Moderate): The wrong region is repainted; the author has to find the right one and re-pick.                                                                                 |
| Likelihood   | 3 (Possible): picking a fill and dismissing the picker with a press on another region is an ordinary editing sequence.                                                         |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-app-tam-19`                                                                                                                                                               |
| Red if       | After choosing a colour on region A and pressing region B to dismiss, B carries the colour and A does not.                                                                     |
| Mutation     | `writeDraft` writes to `state.selected` instead of `state.draftTarget`.                                                                                                        |
| Verified     | read, 2026-12-01                                                                                                                                                               |
| Status       | gap                                                                                                                                                                            |
| Tracked by   | `test-automation-mind-5a884f17a8`                                                                                                                                              |

**Tests**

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
| Mutation     | Make `regionPaint` ignore `gradientColors`, or make `appendShapeDefs` skip a region's gradient.                                                                                                                    |
| Verified     | read, 2026-12-01                                                                                                                                                                                                   |
| Status       | gap                                                                                                                                                                                                                |
| Tracked by   | `test-automation-mind-5a884f17a8`                                                                                                                                                                                  |

**Tests**

### RISK-app-tam-15 — A marker plate is not clamped to the sheet

| Field        | Value                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                   |
| Failure      | A marker near the right or bottom edge draws its plate past the SVG, so part of the text is outside the drawing and the export clips it. |
| Impact       | 3 (Moderate): The marker is partly unreadable; the author can drag it back.                                                              |
| Likelihood   | 2 (Unlikely): needs a marker at an edge with a long label.                                                                               |
| Tier         | medium                                                                                                                                   |
| Requirements | `REQ-app-tam-10`                                                                                                                         |
| Red if       | A plate's `x + width` or `y + height` is past the SVG's bounds.                                                                          |
| Mutation     | Remove `clampBox` from `measureMarker`.                                                                                                  |
| Verified     | read, 2026-12-01                                                                                                                         |
| Status       | tested                                                                                                                                   |
| Tracked by   | none                                                                                                                                     |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `measureMarker > clamps the plate inside the SVG, not the plot`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-10 keeps a long plate inside the SVG at the right edge`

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
| Tracked by   | none                                                                                                                                               |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `measureMarker > wraps to three lines and ellipsises the overflow`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-10 a long suite name stays one bounded plate and is announced`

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
| Tracked by   | none                                                                                                                                                 |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `markerColors > paints a marker with no fill on its region’s colour`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-10 a marker with no fill paints its region's colour`

### RISK-app-tam-18 — The marker picker offers a fill the plate cannot paint

| Field        | Value                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | The marker picker offers Pattern, or keeps a legacy hatch in the draft, so a pick writes a field the plate never paints and the marker does not change. |
| Impact       | 3 (Moderate): The pick looks applied but the plate stays the same; the author has to work around it.                                                    |
| Likelihood   | 3 (Possible): a marker in a pattern-mode style or a stored legacy hatch reaches it.                                                                     |
| Tier         | medium                                                                                                                                                  |
| Requirements | `REQ-app-tam-10`, `REQ-app-tam-19`                                                                                                                      |
| Red if       | The marker picker shows a Pattern tab, or a colour picked on a marker with a stored `fillPattern` leaves the plate on the hatch.                        |
| Mutation     | Make `markerPickerFills` return the style's pattern chips, or make `markerDraft` keep `fillPattern`.                                                    |
| Verified     | read, 2026-12-01                                                                                                                                        |
| Status       | tested                                                                                                                                                  |
| Tracked by   | none                                                                                                                                                    |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-10 the marker picker offers Colour and Gradient but never Pattern`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-19 a marker with a legacy hatch still paints a picked colour`
- unit — `apps/test-automation-mindsets/tests/unit/marker-fills.test.ts` —
  `REQ-app-tam-10 the marker fill policy > carries the style's gradients but not its hatch cycle`
- unit — `apps/test-automation-mindsets/tests/unit/marker-fills.test.ts` —
  `REQ-app-tam-10 the marker fill policy > hands a stored fill to the picker as a solid fill, dropping a legacy hatch`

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
| Tracked by   | none                                                                                                                                                      |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts` —
  `markerColors > gives every style’s default plate a ≥ 4.5:1 pair in both themes`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-10 a dark picked fill flips the text to a legible colour`

### RISK-app-tam-20 — A region icon is invisible on its fill in a dark style

| Field        | Value                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                                                |
| Failure      | A region label's icon is painted in the plane's ink, and in `de-stijl` dark two of the five region fills are the same cream or a yellow close to it, so those icons disappear and the region loses its second name. |
| Impact       | 3 (Moderate): A region is identified by its icon and its name; the icon is gone until the style or theme changes.                                                                                                   |
| Likelihood   | 5 (Almost certain): every `de-stijl` dark reader sees it in this build.                                                                                                                                             |
| Tier         | high                                                                                                                                                                                                                |
| Requirements | `REQ-app-tam-20`, `REQ-app-tam-22`, `REQ-pkg-styles-07`                                                                                                                                                             |
| Red if       | In `de-stijl` dark, a region icon painted on its fill is below 3:1 against that fill.                                                                                                                               |
| Mutation     | Keep `regionLabel` as `palette.ink` (the current status quo) instead of a per-fill icon colour or a halo.                                                                                                           |
| Verified     | read, 2026-12-01                                                                                                                                                                                                    |
| Status       | gap                                                                                                                                                                                                                 |
| Tracked by   | `region-icon-contrast-fails-on-de-stijl-dark-fills-2026-11-14`                                                                                                                                                      |

**Tests**

### RISK-app-tam-21 — Editing chrome leaks into the exported SVG

| Field        | Value                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                        |
| Failure      | The export path renders or clones the live sheet while a region or marker is selected, so the selection outline, arrow control, tip grip or inline-editor class lands in the downloaded file. |
| Impact       | 4 (Major): The shared file contains editing UI the user cannot remove from the image; a fresh export is needed.                                                                               |
| Likelihood   | 1 (Remote): the export path calls a fresh `renderSheet`; a leak needs a developer to pass the live selection.                                                                                 |
| Tier         | medium                                                                                                                                                                                        |
| Requirements | `REQ-app-tam-10`, `REQ-app-tam-16`                                                                                                                                                            |
| Red if       | A downloaded SVG contains `data-selection`, `data-marker-arrow-arm`, `data-marker-leader-grip`, or the standalone root is missing.                                                            |
| Mutation     | Pass `selected: state.selected` from the export path (or clone the live canvas instead of calling `renderSheet`).                                                                             |
| Verified     | read, 2026-12-01                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                        |
| Tracked by   | none                                                                                                                                                                                          |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `REQ-app-tam-16 the SVG export is standalone with no editing overlay`
- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `REQ-app-tam-10 an exported SVG carries no marker affordances`

### RISK-app-tam-22 — The exported SVG omits the attribution URL

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                         |
| Failure      | The download carries no builder URL, so the exported file cannot lead a viewer back to the app and the root export contract's attribution promise is broken on every download. |
| Impact       | 3 (Moderate): The downloaded artifact is missing its credit; the user notices only on inspection and needs a fresh export.                                                     |
| Likelihood   | 5 (Almost certain): this build's renderer draws no attribution at all.                                                                                                         |
| Tier         | high                                                                                                                                                                           |
| Requirements | `REQ-06`                                                                                                                                                                       |
| Red if       | A downloaded SVG carries no builder URL.                                                                                                                                       |
| Mutation     | The current renderer never draws one; after the attribution is added, make `appendAttribution` (or the export's guard) return early.                                           |
| Verified     | read, 2026-12-01                                                                                                                                                               |
| Status       | gap                                                                                                                                                                            |
| Tracked by   | `test-automation-mind-51289dfcef`                                                                                                                                              |

**Tests**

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
| Verified     | read, 2026-12-01                                                                                                                         |
| Status       | gap                                                                                                                                      |
| Tracked by   | `test-automation-mind-82d19cd7a1`                                                                                                        |

**Tests**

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
| Verified     | read, 2026-12-01                                                                                                                                              |
| Status       | gap                                                                                                                                                           |
| Tracked by   | `test-automation-mind-82d19cd7a1`                                                                                                                             |

**Tests**

### RISK-app-tam-25 — A hidden title or description still appears in the export

| Field        | Value                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                              |
| Failure      | Unchecking "Include title" or "Include description" leaves that text in the downloaded SVG or PNG, or leaves its band so the sheet does not shrink. |
| Impact       | 4 (Major): The downloaded sheet contains text the user removed and notices on inspection; a fresh export is needed.                                 |
| Likelihood   | 3 (Possible): both options are on by default in both dialogs.                                                                                       |
| Tier         | high                                                                                                                                                |
| Requirements | `REQ-app-tam-24`                                                                                                                                    |
| Red if       | A hidden title or description still appears in the downloaded file, or the sheet keeps its height.                                                  |
| Mutation     | Make `layoutSheet` ignore `shouldIncludeTitle` (or `shouldIncludeDescription`).                                                                     |
| Verified     | read, 2026-12-01                                                                                                                                    |
| Status       | tested                                                                                                                                              |
| Tracked by   | none                                                                                                                                                |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `REQ-app-tam-24 both dialogs offer title and description, and a hidden field leaves the export`
- unit — `apps/test-automation-mindsets/tests/unit/render.test.ts` —
  `layoutSheet > drops the description band on an export and keeps it while editing`

### RISK-app-tam-26 — The PNG size hint disagrees with the downloaded file

| Field        | Value                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                              |
| Failure      | The dialog promises one size but the PNG's `IHDR` carries another, so a user sizing a slide around the hint gets a different image. |
| Impact       | 3 (Moderate): The output does not fit its planned space; a fresh export at the right width is needed.                               |
| Likelihood   | 2 (Unlikely): needs a `measure`/render divergence; both read the same layout.                                                       |
| Tier         | medium                                                                                                                              |
| Requirements | `REQ-06`                                                                                                                            |
| Red if       | The PNG's width or height differs from the size hint.                                                                               |
| Mutation     | Make `exportSheet.measure` return a fixed height instead of the computed layout.                                                    |
| Verified     | read, 2026-12-01                                                                                                                    |
| Status       | tested                                                                                                                              |
| Tracked by   | none                                                                                                                                |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` —
  `REQ-06 the PNG is exactly the size the dialog promised`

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
| Mutation     | Drop the `font-family` from `appendTitle`'s `font` spread (or from any non-region text node).                                                                                                                 |
| Verified     | read, 2026-12-01                                                                                                                                                                                              |
| Status       | gap                                                                                                                                                                                                           |
| Tracked by   | `test-automation-mind-51289dfcef`                                                                                                                                                                             |

**Tests**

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
| Tracked by   | none                                                                                                                                                   |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-21 a region name is editable and survives the round trip`

### RISK-app-tam-29 — A marker edited down to nothing is kept

| Field        | Value                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | A marker placed and left blank, or an existing marker whose text is cleared, stays on the sheet as an empty suite instead of being dropped. |
| Impact       | 3 (Moderate): The model carries a marker the author does not want; the next export/share shows an empty plate.                              |
| Likelihood   | 3 (Possible): a placement is typed into, and a clear-to-blank edit is ordinary.                                                             |
| Tier         | medium                                                                                                                                      |
| Requirements | `REQ-app-tam-10`                                                                                                                            |
| Red if       | A blank marker survives a commit (placement or edit-down-to-nothing).                                                                       |
| Mutation     | Remove the blank-marker sweep from `createInlineEditing`'s `render`/`onCommit`.                                                             |
| Verified     | read, 2026-12-01                                                                                                                            |
| Status       | tested                                                                                                                                      |
| Tracked by   | none                                                                                                                                        |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-10 editing an existing marker down to nothing drops it`
- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-10 a second placement drops a blank first marker and centres the second`

### RISK-app-tam-30 — A second placement moves or drops the first marker

| Field        | Value                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | A press that opens the second marker's editor commits the first editor after the sheet has already repainted, so the first marker moves, is dropped, or the second lands somewhere other than the press. |
| Impact       | 3 (Moderate): The first marker is lost or moved; the author has to repair it.                                                                                                                            |
| Likelihood   | 3 (Possible): placing a second marker after an unselect is an ordinary sequence.                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                   |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                                         |
| Red if       | After placing a second marker, the first is gone or not centred under its own press.                                                                                                                     |
| Mutation     | Remove `dependencies.inlineEditor.commitActive()` from `didDeferToEditor` so the first editor commits after the repaint.                                                                                 |
| Verified     | read, 2026-12-01                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                   |
| Tracked by   | none                                                                                                                                                                                                     |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-10 a second placement keeps a named first marker under its own press`

### RISK-app-tam-31 — A repaint inside a repaint leaves the editor on a detached sheet

| Field        | Value                                                                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Failure      | A commit fired by the open editor's removal triggers a second paint from inside the first; the outer paint lands last and `state.svg` names a sheet that is no longer on the page, so every later press maps through a stale matrix. |
| Impact       | 3 (Moderate): Clicks stop landing on the sheet; a reload recovers the page but loses the edit context.                                                                                                                               |
| Likelihood   | 2 (Unlikely): needs a repaint during an open editor, such as a hashchange.                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                               |
| Requirements | `REQ-app-tam-10`                                                                                                                                                                                                                     |
| Red if       | After a repaint that lands while the sheet is being replaced, the next press does not land a marker at the pointer.                                                                                                                  |
| Mutation     | Remove the `isRendering`/`isDirty` guard from `createRenderer.render`.                                                                                                                                                               |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                               |
| Tracked by   | none                                                                                                                                                                                                                                 |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/markers.spec.ts` —
  `REQ-app-tam-10 a repaint that lands inside a repaint keeps the sheet on the page`

### RISK-app-tam-32 — The colour picker holds the canvas hostage after a fill

| Field        | Value                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Failure      | After a fill is picked and the picker dismissed, a press on a region no longer selects it because the picker's open guard swallows every canvas press. |
| Impact       | 3 (Moderate): The editor stops responding until reload; the author loses the in-progress work.                                                         |
| Likelihood   | 2 (Unlikely): needs the guard to survive the dismissal; the current close path is one place.                                                           |
| Tier         | medium                                                                                                                                                 |
| Requirements | `REQ-app-tam-19`                                                                                                                                       |
| Red if       | After a fill has been picked and dismissed, a press on another region leaves no selection.                                                             |
| Mutation     | Keep the picker's "open" guard active after `colorPicker.close()` in `syncDraft`/the pointer path.                                                     |
| Verified     | read, 2026-12-01                                                                                                                                       |
| Status       | tested                                                                                                                                                 |
| Tracked by   | none                                                                                                                                                   |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `REQ-app-tam-19 the canvas still selects after the picker has been used`

### RISK-app-tam-33 — The selection outline is invisible in an ink-outlined style

| Field        | Value                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Failure      | The selected region's dashed ink line is drawn directly on a style whose region border is the same ink, so the selection has no visible outline. |
| Impact       | 3 (Moderate): The author cannot tell which region is selected and edits the wrong one.                                                           |
| Likelihood   | 2 (Unlikely): needs an ink-outlined style and a selected region.                                                                                 |
| Tier         | medium                                                                                                                                           |
| Requirements | `REQ-app-tam-08`                                                                                                                                 |
| Red if       | A selected region in an ink-outlined style draws no `data-selection-halo` casing under the dashed line.                                          |
| Mutation     | Remove the `data-selection-halo` path from `appendRegions`.                                                                                      |
| Verified     | read, 2026-12-01                                                                                                                                 |
| Status       | tested                                                                                                                                           |
| Tracked by   | none                                                                                                                                             |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/fills.spec.ts` —
  `REQ-app-tam-19 a region takes a custom hatch (classic)` (four generated cases)

### RISK-app-tam-34 — A view toggle does not travel in the share link

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | The avoid-zone or region-label toggle changes the current canvas but not the stored model, so a copied link reopens on the defaults and the recipient sees a different sheet. |
| Impact       | 3 (Moderate): The shared link does not reproduce the author's view; a fresh link is needed.                                                                                   |
| Likelihood   | 3 (Possible): every toggle use reaches it.                                                                                                                                    |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-app-tam-14`                                                                                                                                                              |
| Red if       | After toggling and copying the link, a reload loses the toggle.                                                                                                               |
| Mutation     | Store the toggles in session state instead of `model.view` in `setView`.                                                                                                      |
| Verified     | read, 2026-12-01                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |
| Tracked by   | none                                                                                                                                                                          |

**Tests**

- gui — `apps/test-automation-mindsets/tests/e2e/toolbar.spec.ts` —
  `REQ-app-tam-14 both toggles travel in the share link`
- unit — `apps/test-automation-mindsets/tests/unit/model.test.ts` —
  `view > REQ-app-tam-14 merges one toggle at a time into the payload`

### RISK-app-tam-35 — A six-region model is rejected or truncated

| Field        | Value                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                       |
| Failure      | The requirements promise a model with six regions still parses and answers, but the parse or the render assumes the five shipped regions, so a custom link loses its sixth. |
| Impact       | 3 (Moderate): The custom model is rejected or partly drawn; the author cannot share it.                                                                                     |
| Likelihood   | 1 (Remote): only a hand-crafted or future link carries six regions; the editor cannot add one.                                                                              |
| Tier         | low                                                                                                                                                                         |
| Requirements | `REQ-app-tam-08`                                                                                                                                                            |
| Red if       | A six-region model fails `parseModel` or renders five regions.                                                                                                              |
| Mutation     | In `parseRegions`, reject when `regions.length > 5` (or slice the render's region list to five).                                                                            |
| Verified     | read, 2026-12-01                                                                                                                                                            |
| Status       | low_risk                                                                                                                                                                    |
| Tracked by   | none                                                                                                                                                                        |

**Tests**
