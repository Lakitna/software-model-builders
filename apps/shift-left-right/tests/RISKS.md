# Risks — shift-left-right (`slr`)

The graph's own model, renderer, editor and export. Shell and package contracts are cited, not
restated: a bare `REQ-NN` is the root shell file; this app's ids are `REQ-app-slr-NN`. A risk lives
here when the failure is in this app's code, not in a shared package.

Medium+ totals: 82 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk              | Tier   | Kind    | Status   |
| ----------------- | ------ | ------- | -------- |
| `RISK-app-slr-01` | high   | storage | tested   |
| `RISK-app-slr-04` | medium | render  | tested   |
| `RISK-app-slr-05` | medium | render  | tested   |
| `RISK-app-slr-06` | medium | render  | tested   |
| `RISK-app-slr-07` | medium | render  | tested   |
| `RISK-app-slr-08` | medium | editor  | tested   |
| `RISK-app-slr-09` | medium | editor  | tested   |
| `RISK-app-slr-10` | medium | editor  | tested   |
| `RISK-app-slr-13` | medium | editor  | tested   |
| `RISK-app-slr-14` | medium | editor  | tested   |
| `RISK-app-slr-15` | medium | editor  | tested   |
| `RISK-app-slr-16` | medium | editor  | tested   |
| `RISK-app-slr-17` | medium | editor  | tested   |
| `RISK-app-slr-19` | medium | editor  | tested   |
| `RISK-app-slr-21` | medium | editor  | tested   |
| `RISK-app-slr-22` | medium | editor  | tested   |
| `RISK-app-slr-23` | medium | editor  | tested   |
| `RISK-app-slr-24` | medium | render  | tested   |
| `RISK-app-slr-25` | high   | export  | tested   |
| `RISK-app-slr-26` | high   | export  | tested   |
| `RISK-app-slr-28` | medium | export  | tested   |
| `RISK-app-slr-29` | medium | export  | tested   |
| `RISK-app-slr-30` | medium | export  | tested   |
| `RISK-app-slr-31` | medium | render  | tested   |
| `RISK-app-slr-32` | medium | editor  | tested   |
| `RISK-app-slr-33` | medium | a11y    | tested   |
| `RISK-app-slr-34` | medium | visual  | tested   |
| `RISK-app-slr-35` | medium | export  | tested   |
| `RISK-app-slr-36` | low    | editor  | low_risk |
| `RISK-app-slr-37` | medium | a11y    | tested   |
| `RISK-app-slr-39` | medium | render  | tested   |
| `RISK-app-slr-41` | high   | storage | tested   |
| `RISK-app-slr-44` | medium | model   | tested   |
| `RISK-app-slr-46` | medium | model   | tested   |
| `RISK-app-slr-47` | medium | render  | tested   |
| `RISK-app-slr-48` | medium | render  | tested   |
| `RISK-app-slr-50` | medium | render  | tested   |
| `RISK-app-slr-51` | medium | render  | tested   |
| `RISK-app-slr-52` | medium | render  | tested   |
| `RISK-app-slr-53` | medium | render  | tested   |
| `RISK-app-slr-54` | medium | storage | tested   |
| `RISK-app-slr-56` | medium | render  | tested   |
| `RISK-app-slr-57` | medium | render  | tested   |
| `RISK-app-slr-58` | medium | editor  | tested   |
| `RISK-app-slr-59` | medium | export  | tested   |
| `RISK-app-slr-60` | medium | render  | tested   |
| `RISK-app-slr-61` | medium | editor  | tested   |
| `RISK-app-slr-62` | medium | a11y    | tested   |
| `RISK-app-slr-63` | medium | a11y    | tested   |
| `RISK-app-slr-64` | medium | a11y    | tested   |
| `RISK-app-slr-65` | medium | a11y    | tested   |
| `RISK-app-slr-66` | medium | a11y    | tested   |
| `RISK-app-slr-67` | medium | a11y    | tested   |
| `RISK-app-slr-68` | medium | a11y    | tested   |
| `RISK-app-slr-69` | medium | a11y    | tested   |
| `RISK-app-slr-70` | medium | a11y    | tested   |
| `RISK-app-slr-71` | medium | a11y    | tested   |
| `RISK-app-slr-72` | medium | a11y    | tested   |
| `RISK-app-slr-73` | medium | model   | tested   |
| `RISK-app-slr-74` | medium | model   | tested   |
| `RISK-app-slr-75` | medium | model   | tested   |
| `RISK-app-slr-76` | medium | model   | tested   |
| `RISK-app-slr-77` | medium | model   | tested   |
| `RISK-app-slr-78` | medium | storage | tested   |
| `RISK-app-slr-79` | medium | storage | tested   |
| `RISK-app-slr-80` | medium | storage | tested   |
| `RISK-app-slr-81` | medium | editor  | tested   |
| `RISK-app-slr-82` | medium | editor  | tested   |
| `RISK-app-slr-83` | medium | editor  | tested   |
| `RISK-app-slr-84` | medium | editor  | tested   |
| `RISK-app-slr-85` | medium | editor  | tested   |
| `RISK-app-slr-86` | medium | editor  | tested   |
| `RISK-app-slr-87` | medium | editor  | tested   |
| `RISK-app-slr-88` | medium | editor  | tested   |
| `RISK-app-slr-89` | medium | editor  | tested   |
| `RISK-app-slr-90` | medium | editor  | tested   |
| `RISK-app-slr-91` | medium | editor  | tested   |
| `RISK-app-slr-92` | medium | export  | tested   |
| `RISK-app-slr-93` | medium | export  | tested   |
| `RISK-app-slr-94` | medium | render  | tested   |
| `RISK-app-slr-95` | medium | render  | tested   |
| `RISK-app-slr-96` | medium | model   | tested   |
| `RISK-app-slr-97` | medium | model   | tested   |

### RISK-app-slr-01 — A valid `#p=` link loses part of the model

| Field        | Value                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                     |
| Failure      | A valid share link restores the phases and curves but loses an event note, a curve's fill override, its opacity, a title or a custom-colour flag, so the recipient edits a different graph. |
| Impact       | 4 (Major): The shared model is wrong in a way the user notices on inspection; a fresh link or manual repair is needed.                                                                      |
| Likelihood   | 3 (Possible): any shared link that carries a non-default field reaches it.                                                                                                                  |
| Tier         | high                                                                                                                                                                                        |
| Requirements | `REQ-app-slr-01`                                                                                                                                                                            |
| Red if       | A valid `#p=` link comes back missing any field it carried.                                                                                                                                 |
| Mutation     | Drop `shapeFillOverrides(fills)` from `parseCurve` (`src/model/parse.ts:88`).                                                                                                               |
| Verified     | read, 2026-12-31                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                      |

**Tests**

- unit — `apps/shift-left-right/tests/unit/wire.test.ts` — `round-trips every non-default field`
- unit — `apps/shift-left-right/tests/unit/wire.test.ts` — `round-trips every shipped preset`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a gradient can be given more stops and a direction`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a hatch scale changes the tile size and travels in the URL`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` — `a hand-picked hatch travels in the URL`

### RISK-app-slr-04 — Phase ticks are not at the centre of each band

| Field        | Value                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                  |
| Failure      | The phase labels and snap targets sit at the band edges instead of the centres, so a phase label is misaligned and a snapped point lands on a boundary. |
| Impact       | 3 (Moderate): The axis reading and every snap are wrong; the user can re-edit but the scale lies.                                                       |
| Likelihood   | 2 (Unlikely): needs a `phasePositions` change.                                                                                                          |
| Tier         | medium                                                                                                                                                  |
| Requirements | `REQ-app-slr-04`                                                                                                                                        |
| Red if       | A four-phase model's ticks are at 0/33/66/100 instead of 13/38/63/88.                                                                                   |
| Mutation     | Make `phasePositions` use `index / count` instead of `(index + 0.5) / count`.                                                                           |
| Verified     | read, 2026-12-01                                                                                                                                        |
| Status       | tested                                                                                                                                                  |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `phasePositions returns the centre of each equal band`

### RISK-app-slr-05 — Phase separators are drawn on the plot edges

| Field        | Value                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                 |
| Failure      | The faint internal separators include the plot's outer edges, or a single-phase model still draws one, so the axis reads as one more band than it has. |
| Impact       | 3 (Moderate): The phase count is misread; the user can count the labels but the rules contradict them.                                                 |
| Likelihood   | 2 (Unlikely): needs a separator change; the internal slice is one expression.                                                                          |
| Tier         | medium                                                                                                                                                 |
| Requirements | `REQ-app-slr-04`                                                                                                                                       |
| Red if       | A four-phase model draws five separators, or a single-phase model draws one.                                                                           |
| Mutation     | Remove `.slice(1, -1)` from `appendPhaseSeparators`.                                                                                                   |
| Verified     | read, 2026-12-01                                                                                                                                       |
| Status       | tested                                                                                                                                                 |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/phases.spec.ts` —
  `draws a separator on each internal phase boundary only`

### RISK-app-slr-06 — The curve area closes above the baseline

| Field        | Value                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                 |
| Failure      | The curve area path closes above the baseline, so the filled band stops short of the axis.             |
| Impact       | 3 (Moderate): The curve's silhouette is visibly wrong; the user can re-edit, but the drawing is wrong. |
| Likelihood   | 2 (Unlikely): needs a path-helper change.                                                              |
| Tier         | medium                                                                                                 |
| Requirements | `REQ-app-slr-03`                                                                                       |
| Red if       | The area path's first or last point is not at `baselineY`.                                             |
| Mutation     | Close `curveAreaPath` to `plotY0` instead of `baselineY` (`src/render/curves.ts`).                     |
| Verified     | read, 2026-12-30                                                                                       |
| Status       | tested                                                                                                 |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `closes the area path down to the baseline on both ends`

### RISK-app-slr-07 — A jittered style draws a different wobble on every render

| Field        | Value                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                              |
| Failure      | The hand-drawn jitter is seeded from a changing value, so the same model and style shimmer on every repaint and the export differs from the canvas. |
| Impact       | 3 (Moderate): The drawing is unstable and the export cannot be reproduced; the user notices on comparison.                                          |
| Likelihood   | 2 (Unlikely): needs a seed change; the seed is one hash.                                                                                            |
| Tier         | medium                                                                                                                                              |
| Requirements | `REQ-app-slr-08`, `REQ-pkg-svg-01`                                                                                                                  |
| Red if       | Two `curveLinePath` calls for the same model/style differ.                                                                                          |
| Mutation     | Seed `hashNumbers` from `Math.random()` in `jitterPoints`.                                                                                          |
| Verified     | read, 2026-12-01                                                                                                                                    |
| Status       | tested                                                                                                                                              |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `wobbles a jittered style deterministically`

### RISK-app-slr-08 — Snapping a point lands between ticks

| Field        | Value                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                |
| Failure      | With "Snap to phases" on, a dragged control point keeps the pointer's x instead of locking to the nearest phase tick. |
| Impact       | 3 (Moderate): The point is visibly not on a phase; the user can drag again.                                           |
| Likelihood   | 2 (Unlikely): needs a snap-condition change.                                                                          |
| Tier         | medium                                                                                                                |
| Requirements | `REQ-app-slr-03`                                                                                                      |
| Red if       | After a snap drag, the point's x is not a phase tick centre.                                                          |
| Mutation     | Remove `nearestPhaseX` from `startPointDrag`'s x calculation.                                                         |
| Verified     | read, 2026-12-01                                                                                                      |
| Status       | tested                                                                                                                |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/curves.spec.ts` —
  `snaps a point to a phase tick when snap-to-phases is on`

### RISK-app-slr-09 — A Shift-drag does not snap the point

| Field        | Value                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                             |
| Failure      | Holding Shift while dragging a control point does not lock its x to the nearest phase tick when the toggle is off, although the requirement promises the modifier. |
| Impact       | 3 (Moderate): The point lands between ticks; the user must turn the toggle on and retry.                                                                           |
| Likelihood   | 2 (Unlikely): needs the Shift path; the toggle path is the one the suite uses.                                                                                     |
| Tier         | medium                                                                                                                                                             |
| Requirements | `REQ-app-slr-03`                                                                                                                                                   |
| Red if       | A Shift-drag with the toggle off leaves the point's x off every phase centre.                                                                                      |
| Mutation     | Drop `state.event.shiftKey` from the snap condition in `startPointDrag`.                                                                                           |
| Verified     | read, 2026-12-02                                                                                                                                                   |
| Status       | tested                                                                                                                                                             |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/curves.spec.ts` —
  `snaps a point to a phase tick with Shift`

### RISK-app-slr-10 — A full-width curve compresses instead of clamping

| Field        | Value                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                       |
| Failure      | Grabbing the body of a curve that already spans the plot applies the pointer delta to each point and clamps them individually, so the curve squashes instead of staying put. |
| Impact       | 3 (Moderate): The curve's shape is visibly wrong; the user can undo or reload.                                                                                               |
| Likelihood   | 2 (Unlikely): needs a curve that spans 0–100 and a body drag against the edge.                                                                                               |
| Tier         | medium                                                                                                                                                                       |
| Requirements | `REQ-app-slr-03`                                                                                                                                                             |
| Red if       | A body drag on a 0–100 curve changes its `d` or bounding box.                                                                                                                |
| Mutation     | Remove the `Math.max(-minX, Math.min(100 - maxX, …))` clamp in `startMoveCurve`.                                                                                             |
| Verified     | read, 2026-12-02                                                                                                                                                             |
| Status       | tested                                                                                                                                                                       |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/curves.spec.ts` —
  `keeps a full-width curve at the plot edge`

### RISK-app-slr-13 — Applying a preset keeps the previous selection

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                   |
| Failure      | A curve selected before a preset application stays selected after the whole model is replaced, so the toolbar edits or deletes a curve in the new model. |
| Impact       | 3 (Moderate): The next curve action hits the wrong curve; undo recovers it.                                                                              |
| Likelihood   | 3 (Possible): a preset switch with a selection is an ordinary sequence.                                                                                  |
| Tier         | medium                                                                                                                                                   |
| Requirements | `REQ-app-slr-02`                                                                                                                                         |
| Red if       | After a preset application, point handles remain on the new model.                                                                                       |
| Mutation     | Remove `context.selectedCurve = undefined` from the preset picker's `onPick`.                                                                            |
| Verified     | read, 2026-12-01                                                                                                                                         |
| Status       | tested                                                                                                                                                   |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/toolbar-presets.spec.ts` —
  `applying a preset clears the selection`

### RISK-app-slr-14 — Applying a preset reuses the shared static model

| Field        | Value                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                        |
| Failure      | The preset picker inserts the `PRESETS` object instead of a clone, so the first edit mutates the shipped preset and a later application returns the edited model for the rest of the session. |
| Impact       | 3 (Moderate): The preset is visibly wrong until reload; the user notices and can reload.                                                                                                      |
| Likelihood   | 2 (Unlikely): needs apply, edit, then reapply.                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                        |
| Requirements | `REQ-app-slr-02`                                                                                                                                                                              |
| Red if       | Editing a curve after applying a preset changes what the next application of that preset paints.                                                                                              |
| Mutation     | Replace `cloneModel(PRESETS[index].data)` with `PRESETS[index].data` in `onPick`.                                                                                                             |
| Verified     | read, 2026-12-02                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                        |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/toolbar-presets.spec.ts` —
  `reapplying a preset after an edit returns the shipped model`

### RISK-app-slr-15 — The legend lists the curves in paint order instead of reverse paint order

| Field        | Value                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                       |
| Failure      | The legend's first row is the back-most curve instead of the front-most, so the legend's reading order disagrees with what the graph stacks. |
| Impact       | 3 (Moderate): The rows are associated with the wrong paint stack; the user can still read the labels but the order lies.                     |
| Likelihood   | 2 (Unlikely): needs a legend-order change.                                                                                                   |
| Tier         | medium                                                                                                                                       |
| Requirements | `REQ-app-slr-06`                                                                                                                             |
| Red if       | The legend's first row is the first model curve rather than the last.                                                                        |
| Mutation     | Make `computeLayout` stop reversing the legend rows (`toReversed()` → `slice()`), so the first legend row is the first model curve.          |
| Verified     | read, 2026-12-09                                                                                                                             |
| Status       | tested                                                                                                                                       |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `lays the legend out one row per curve, in reverse paint order`
- gui — `apps/shift-left-right/tests/e2e/legend.spec.ts` —
  `renders one row per curve below the graph`

### RISK-app-slr-16 — Dragging a legend row does not reorder the curves

| Field        | Value                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                  |
| Failure      | A legend-handle drag that crosses a neighbouring row is dropped on release, so the curve's paint order does not change. |
| Impact       | 3 (Moderate): The intended stacking is not reached; the user can retry.                                                 |
| Likelihood   | 2 (Unlikely): needs a broken `legendDrag` release; the drag preview can still work.                                     |
| Tier         | medium                                                                                                                  |
| Requirements | `REQ-app-slr-06`                                                                                                        |
| Red if       | After a handle drag across a row boundary, the legend row order is unchanged.                                           |
| Mutation     | Make `legendDrag`'s `onEnd` return before `didReorderCurve`.                                                            |
| Verified     | read, 2026-12-01                                                                                                        |
| Status       | tested                                                                                                                  |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/legend.spec.ts` —
  `reorders the curves by dragging a legend row handle`

### RISK-app-slr-17 — A legend swatch opens a different picker

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                         |
| Failure      | The swatch opens a colour-only copy instead of the toolbar's fill picker, so its hatch, gradient and opacity options are missing and a pick flattens the fill. |
| Impact       | 3 (Moderate): The legend is a second-class entry point; the author has to go back to the toolbar.                                                              |
| Likelihood   | 3 (Possible): every legend-swatch pick reaches it.                                                                                                             |
| Tier         | medium                                                                                                                                                         |
| Requirements | `REQ-app-slr-03`, `REQ-app-slr-06`                                                                                                                             |
| Red if       | A swatch opens a picker with no Pattern/Gradient tabs, or a hatch pick becomes a solid fill.                                                                   |
| Mutation     | Give the swatch its own `createColorPicker` instead of re-anchoring the toolbar's picker.                                                                      |
| Verified     | read, 2026-12-01                                                                                                                                               |
| Status       | tested                                                                                                                                                         |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/color-picker.spec.ts` —
  `a legend swatch opens the same picker as the toolbar`

### RISK-app-slr-19 — A colour pick on a hatched curve flattens the hatch

| Field        | Value                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                        |
| Failure      | The picker writes a solid fill instead of tinting the hatch's stroke, so the curve loses its pattern.                                                         |
| Impact       | 3 (Moderate): The hatch is visibly lost; the author can re-pick.                                                                                              |
| Likelihood   | 3 (Possible): a colour pick on a hatch is a normal but uncommon sequence.                                                                                     |
| Tier         | medium                                                                                                                                                        |
| Requirements | `REQ-app-slr-03`                                                                                                                                              |
| Red if       | A tinted hatch's `fill` is a solid hex instead of the pattern def.                                                                                            |
| Mutation     | In `createShapeFillControls.onInput` (`packages/ui/src/fill-controls.ts`), take the solid branch for a hatched shape instead of writing `shape.patternColor`. |
| Verified     | read, 2026-12-30                                                                                                                                              |
| Status       | tested                                                                                                                                                        |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `the colour control tints the hatch instead of flattening it`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a hatch tint repaints the def live, and the edge follows it`

### RISK-app-slr-21 — Dragging a phase label out of the row does not remove it

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                         |
| Failure      | A phase label dragged downward out of the label row is reordered to the nearest tick instead of removing that phase, although the requirement promises the out-of-row gesture. |
| Impact       | 3 (Moderate): The author's deletion attempt silently does something else; they can use the hover ✕, but the gesture lies.                                                      |
| Likelihood   | 3 (Possible): a user who read the phase-row rule tries the drag.                                                                                                               |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-app-slr-04`                                                                                                                                                               |
| Red if       | A downward drag out of the phase-label row leaves the phase count unchanged.                                                                                                   |
| Mutation     | Delete the `p.y > g.phaseBottom && didRemovePhase(...)` out-of-row branch from `startPhaseInteraction`, so a below-row release reorders instead of removing.                   |
| Verified     | read, 2026-12-02                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/phases.spec.ts` —
  `dragging a phase label below the row removes it`

### RISK-app-slr-22 — A new event is not at the centre or is out of order

| Field        | Value                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                               |
| Failure      | An added event lands at the plot edge or is appended without re-sorting, so its label is in the wrong place or the callouts overlap. |
| Impact       | 3 (Moderate): The event gate and its callout are misplaced; the author can drag it.                                                  |
| Likelihood   | 2 (Unlikely): needs an `addEvent` change.                                                                                            |
| Tier         | medium                                                                                                                               |
| Requirements | `REQ-app-slr-05`                                                                                                                     |
| Red if       | A new event's x is not 50, or the event list is not sorted by x.                                                                     |
| Mutation     | Make `addEvent` use `x: 0` and skip the sort.                                                                                        |
| Verified     | read, 2026-12-01                                                                                                                     |
| Status       | tested                                                                                                                               |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `addEvent returns the created event at the centre and keeps events sorted`

### RISK-app-slr-23 — A snapped event lands on a band centre instead of a boundary

| Field        | Value                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                     |
| Failure      | With snap on, an event drag locks to the nearest phase centre rather than the nearest phase boundary, so a gate sits inside a band instead of between two. |
| Impact       | 3 (Moderate): The event's meaning (a moment between phases) is visually wrong; the author can turn snap off.                                               |
| Likelihood   | 2 (Unlikely): needs a snap-function swap.                                                                                                                  |
| Tier         | medium                                                                                                                                                     |
| Requirements | `REQ-app-slr-05`                                                                                                                                           |
| Red if       | A snapped event's x is a phase centre rather than a boundary.                                                                                              |
| Mutation     | Use `nearestPhaseX` instead of `nearestBoundaryX` in `startEventInteraction`.                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                           |
| Status       | tested                                                                                                                                                     |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/events.spec.ts` —
  `snaps an event to a phase boundary when dragged`
- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `nearestBoundaryX snaps an event to the closest phase edge`

### RISK-app-slr-24 — An event callout overflows near the plot edge

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                    |
| Failure      | A callout on an event near the left or right edge stays centred on the gate and runs off the plot instead of hugging the gate, so the label is clipped or covers an axis. |
| Impact       | 3 (Moderate): The event's words are unreadable; the author can move the event.                                                                                            |
| Likelihood   | 2 (Unlikely): needs an event near an edge.                                                                                                                                |
| Tier         | medium                                                                                                                                                                    |
| Requirements | `REQ-app-slr-05`                                                                                                                                                          |
| Red if       | An edge event's callout is `text-anchor="middle"` and extends past the plot.                                                                                              |
| Mutation     | Make `calloutAnchor` always return `middle`.                                                                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/events.spec.ts` —
  `hugs the gate with its callout near the plot edge`
- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `hugs the gate on the left edge instead of overflowing the plot`

### RISK-app-slr-25 — A hidden title still appears in the export

| Field        | Value                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                    |
| Failure      | Unchecking "Include title" leaves the title in the SVG or PNG, or leaves its band so the sheet does not shorten, while the editing canvas keeps the band. |
| Impact       | 4 (Major): The downloaded sheet contains text the user removed and notices on inspection; a fresh export is needed.                                       |
| Likelihood   | 3 (Possible): the option is on by default in both dialogs.                                                                                                |
| Tier         | high                                                                                                                                                      |
| Requirements | `REQ-app-slr-09`                                                                                                                                          |
| Red if       | A hidden title still appears in the downloaded file, or the exported height does not shrink.                                                              |
| Mutation     | Make `hasTitle` ignore `shouldIncludeTitle`.                                                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                          |
| Status       | tested                                                                                                                                                    |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `drops the title band for an export that excludes it, but never for the canvas`
- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `RISK-app-slr-25 / RISK-app-slr-30 offers an on-by-default title option that empties the export`

### RISK-app-slr-26 — The legend is dropped when the option is checked

| Field        | Value                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                        |
| Failure      | An export with "Include legend" checked omits the legend, or an unchecked export keeps it, so the downloaded sheet disagrees with the dialog. |
| Impact       | 4 (Major): The file is missing or carries a block the user chose; a fresh export is needed.                                                   |
| Likelihood   | 3 (Possible): both dialogs offer the option on by default.                                                                                    |
| Tier         | high                                                                                                                                          |
| Requirements | `REQ-app-slr-06`, `REQ-app-slr-09`                                                                                                            |
| Red if       | The default export has no legend, or the unchecked export has one.                                                                            |
| Mutation     | Invert `shouldIncludeLegend` in `computeLayout`/`exportSheet.render`.                                                                         |
| Verified     | read, 2026-12-01                                                                                                                              |
| Status       | tested                                                                                                                                        |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `drops the legend only when the option is unchecked`
- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `drops the legend for an export that excludes it`

### RISK-app-slr-28 — The exported SVG carries editing overlays

| Field        | Value                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                  |
| Failure      | The export clones the live sheet while a curve is selected, so the handles, insert badges or editing group land in the downloaded file. |
| Impact       | 4 (Major): The shared file contains editing UI the user cannot remove; a fresh export is needed.                                        |
| Likelihood   | 1 (Remote): the export calls `renderGraphSvg` fresh; a leak needs a developer to clone the canvas.                                      |
| Tier         | medium                                                                                                                                  |
| Requirements | `REQ-06`                                                                                                                                |
| Red if       | The downloaded SVG contains `editing-ui`, `point-handle` or `insert-handle`.                                                            |
| Mutation     | Make `exportSheet.render` clone `#graph-container svg` instead of calling `renderGraphSvg`.                                             |
| Verified     | read, 2026-12-30                                                                                                                        |
| Status       | tested                                                                                                                                  |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `exports a standalone SVG, free of editing overlays`

### RISK-app-slr-29 — A non-curve text node in the export names no face

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                           |
| Failure      | The downloaded SVG carries a title, phase, event or legend text without a `font-family`, so a viewer with no page to inherit from paints it in a fallback serif. |
| Impact       | 4 (Major): The export looks different from the editor; a fresh export is needed.                                                                                 |
| Likelihood   | 1 (Remote): needs a text node to lose its face; the curve-label case would stay green.                                                                           |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-06`, `REQ-pkg-svg-05`                                                                                                                                       |
| Red if       | Any `<text>` tag in the downloaded SVG has no `font-family`.                                                                                                     |
| Mutation     | Drop `font-family` from `appendTitle`'s `fontStack`.                                                                                                             |
| Verified     | read, 2026-12-02                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `the export carries its attribution and every text names its face`

### RISK-app-slr-30 — A hidden title leaves the PNG size hint at the taller title height

| Field        | Value                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                               |
| Failure      | With the title option unchecked, the size hint keeps the title band, so the PNG it promises is taller than the file. |
| Impact       | 3 (Moderate): The output size promised is wrong; a fresh export with the hint ignored is needed.                     |
| Likelihood   | 2 (Unlikely): needs a `measure` option-flag divergence.                                                              |
| Tier         | medium                                                                                                               |
| Requirements | `REQ-06`, `REQ-app-slr-09`                                                                                           |
| Red if       | The PNG height hint does not shrink when the title is hidden.                                                        |
| Mutation     | In `exportSheet.measure` (`src/builder.ts`), pass `shouldIncludeTitle: true` so the measure ignores the checkbox.    |
| Verified     | read, 2026-12-30                                                                                                     |
| Status       | tested                                                                                                               |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `RISK-app-slr-25 / RISK-app-slr-30 offers an on-by-default title option that empties the export`

### RISK-app-slr-31 — The rotated y title sits at a fixed x instead of hugging the gutter

| Field        | Value                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                |
| Failure      | The rotated y title sits at a fixed x rather than hugging the numeric tick gutter or the axis line.   |
| Impact       | 3 (Moderate): The title floats in a dead band; the user can switch axis mode but the layout is wrong. |
| Likelihood   | 2 (Unlikely): needs an axis/clearance change.                                                         |
| Tier         | medium                                                                                                |
| Requirements | `REQ-app-slr-02`                                                                                      |
| Red if       | The y title's x is not the measured gutter for the active axis mode.                                  |
| Mutation     | Make `yTitleX` (`src/render/axes.ts`) return a constant instead of the measured gutter.               |
| Verified     | read, 2026-12-30                                                                                      |
| Status       | tested                                                                                                |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `hugs the numeric tick gutter or the axis line, one clearance to its left`

### RISK-app-slr-32 — A committed inline field keeps its old value

| Field        | Value                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                   |
| Failure      | A committed inline field — a title, curve label, event label or legend note — keeps the old value, so the edit is lost.  |
| Impact       | 3 (Moderate): The edit is lost; the user retries and retypes.                                                            |
| Likelihood   | 3 (Possible): every inline commit takes this path.                                                                       |
| Tier         | medium                                                                                                                   |
| Requirements | `REQ-app-slr-07`                                                                                                         |
| Red if       | A committed inline field still shows its old value.                                                                      |
| Mutation     | Skip `field.write(value)` on commit in the inline editor (`packages/ui/src/inline-text.ts`), so no field binding writes. |
| Verified     | read, 2026-12-30                                                                                                         |
| Status       | tested                                                                                                                   |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/inline-edit.spec.ts` —
  `edits the title and the y-axis title`
- gui — `apps/shift-left-right/tests/e2e/inline-edit.spec.ts` —
  `edits a curve label, centred on the text it repainted`
- gui — `apps/shift-left-right/tests/e2e/inline-edit.spec.ts` —
  `edits a curve note through its legend row`
- gui — `apps/shift-left-right/tests/e2e/events.spec.ts` — `edits the label and the note`

### RISK-app-slr-33 — Dragging on the sheet paints a native text selection

| Field        | Value                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                  |
| Failure      | The sheet's `<svg>` allows native selection, so a drag that starts on a tick label paints a blue selection across the drawing and breaks the gesture. |
| Impact       | 3 (Moderate): The drag looks broken and the selection is a distraction; the user can click elsewhere.                                                 |
| Likelihood   | 3 (Possible): every drag on a text-bearing part of the sheet.                                                                                         |
| Tier         | medium                                                                                                                                                |
| Requirements | `REQ-app-slr-07`                                                                                                                                      |
| Red if       | A drag on the sheet's own text leaves a non-empty `getSelection()`.                                                                                   |
| Mutation     | Remove `user-select: none` from the sheet's CSS.                                                                                                      |
| Verified     | read, 2026-12-01                                                                                                                                      |
| Status       | tested                                                                                                                                                |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/inline-edit.spec.ts` —
  `dragging on the sheet never paints a native text selection`

### RISK-app-slr-34 — A style's visual signature changes without a baseline move

| Field        | Value                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | visual                                                                                                                                                            |
| Failure      | A preset or style's fills, frame or label treatment changes while the committed screenshot stays green, so the graph's look drifts without the change being seen. |
| Impact       | 3 (Moderate): The exported and on-canvas identity of a preset/style is visibly wrong.                                                                             |
| Likelihood   | 2 (Unlikely): a style edit is a normal refactor target.                                                                                                           |
| Tier         | medium                                                                                                                                                            |
| Requirements | `REQ-app-slr-08`, `REQ-09`                                                                                                                                        |
| Red if       | A preset/style's structural signature changes without its baseline moving.                                                                                        |
| Mutation     | Change a style's label mode or frame without reseeding.                                                                                                           |
| Verified     | read, 2026-12-01                                                                                                                                                  |
| Status       | tested                                                                                                                                                            |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `preset Schematic in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `preset Detailed in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `preset Empty in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `style classic in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `style draftsman in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `style contrast in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `style toon in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `style de-stijl in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `style unicorn in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `style bartosz in light and dark`

### RISK-app-slr-35 — The exported SVG omits the attribution URL

| Field        | Value                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                       |
| Failure      | The download carries no builder URL, so the exported file cannot lead a viewer back to the app and the root export contract's attribution promise is broken. |
| Impact       | 3 (Moderate): The downloaded artifact is missing its credit; the user notices only on inspection and needs a fresh export.                                   |
| Likelihood   | 2 (Unlikely): the renderer draws it; a refactor can drop the manifest's `shouldDrawAttribution: true`.                                                       |
| Tier         | medium                                                                                                                                                       |
| Requirements | `REQ-06`                                                                                                                                                     |
| Red if       | A downloaded SVG carries no builder URL.                                                                                                                     |
| Mutation     | Pass `shouldDrawAttribution: false` from `exportSheet.render`.                                                                                               |
| Verified     | read, 2026-12-02                                                                                                                                             |
| Status       | tested                                                                                                                                                       |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `the export carries its attribution and every text names its face`

### RISK-app-slr-36 — Sending a curve backward loses the selection

| Field        | Value                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                              |
| Failure      | "Send curve backward" moves the curve but leaves the selection on the old index, so the toolbar and handles follow a different curve than the one the author moved. |
| Impact       | 2 (Minor): The next edit hits the neighbour; the author can reselect.                                                                                               |
| Likelihood   | 2 (Unlikely): the forward direction is the one the existing case covers; the backward fixup is a second arithmetic branch.                                          |
| Tier         | low                                                                                                                                                                 |
| Requirements | `REQ-app-slr-03`                                                                                                                                                    |
| Red if       | After Send backward, the selected handles belong to the neighbouring curve.                                                                                         |
| Mutation     | Make the backward branch set `context.selectedCurve = index` instead of `afterMove(index, index, index - 1)`.                                                       |
| Verified     | read, 2026-12-01                                                                                                                                                    |
| Status       | low_risk                                                                                                                                                            |

**Tests**

### RISK-app-slr-37 — The canvas container loses its accessible name

| Field        | Value                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                            |
| Failure      | The canvas container loses its accessible name, so a screen-reader user cannot identify the graph.              |
| Impact       | 3 (Moderate): the graph is unreachable without a pointer; a code fix is needed, and reloading does not recover. |
| Likelihood   | 2 (Unlikely): Only a markup or meta edit reaches it; the accessible name ships today.                           |
| Tier         | medium                                                                                                          |
| Requirements | `REQ-07`                                                                                                        |
| Red if       | The canvas container has no accessible name or named-region exposure.                                           |
| Mutation     | Set `canvasLabel: ''` in `APP_META` (`src/app-meta.ts`).                                                        |
| Verified     | read, 2026-12-30                                                                                                |
| Status       | tested                                                                                                          |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: the canvas exposes its accessible name`

### RISK-app-slr-39 — The header band starts inside the window edge

| Field        | Value                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                            |
| Failure      | A reserved scrollbar gutter leaves a strip between the app header band and the window edge, so the header no longer spans the window. The sheet-scaling half is merged into `RISK-pkg-styles-15`. |
| Impact       | 3 (Moderate): The header band visibly stops short of the window edge; widening the window or reloading restores the full-width band.                                                              |
| Likelihood   | 2 (Unlikely): only the frame's gutter rule reaches it.                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                            |
| Requirements | `REQ-08`                                                                                                                                                                                          |
| Red if       | The header's left edge is not the window's left edge when the page scrolls.                                                                                                                       |
| Mutation     | Add `scrollbar-gutter: stable both-edges` to the app frame (`src/styles.css` or the shared chrome), so the header band starts inside the window edge.                                             |
| Verified     | read, 2026-12-11                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                            |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/layout.spec.ts` —
  `starts at the left edge and ends at the scrollbar`

### RISK-app-slr-41 — A copied share link reproduces the pre-edit model

| Field        | Value                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                |
| Failure      | An edit repaints the model but not the URL, or the copied link carries the previous model, so the recipient opens a different graph.                                                                                   |
| Impact       | 4 (Major): The share link is the save file; a stale link loses the edit for the recipient and needs a fresh copy.                                                                                                      |
| Likelihood   | 3 (Possible): Every edit goes through the URL write.                                                                                                                                                                   |
| Tier         | high                                                                                                                                                                                                                   |
| Requirements | `REQ-05`                                                                                                                                                                                                               |
| Red if       | After an edit the URL's `#p=` still carries the previous model, or a copied link reopens the previous model.                                                                                                           |
| Mutation     | In `packages/ui/src/builder-app.ts`, make `replaceModel`/`onCommit` call `editor.render()` instead of `render()`, so a preset edit repaints the canvas but never schedules the URL write (the boot write still lands). |
| Verified     | read, 2026-12-09                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                 |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — "tracks the model in the URL as it is
  edited"
- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — "copy link reproduces the current
  model"

### RISK-app-slr-44 — The seven-style menu loses a style id or its order

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                              |
| Failure      | The app style registry drops an id or reorders the menu, so a stored `#s=` opens a different look or the menu lists the styles in the wrong order. |
| Impact       | 3 (Moderate): A shared link or stored preference opens the wrong look; picking the intended style recovers.                                        |
| Likelihood   | 2 (Unlikely): Only an edit to the app registry reaches it.                                                                                         |
| Tier         | medium                                                                                                                                             |
| Requirements | `REQ-02`                                                                                                                                           |
| Red if       | The style menu ids or their order differ from the seven public ids.                                                                                |
| Mutation     | Reverse the app style registry order in `src/styles/index.ts` (`STYLE_MENU.map((id) => BY_ID[id]).toReversed()`).                                  |
| Verified     | read, 2026-12-30                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- unit — `apps/shift-left-right/tests/unit/styles.test.ts` —
  `keeps the seven public style ids in a stable order`
- gui — `apps/shift-left-right/tests/e2e/theme-style.spec.ts` —
  `offers all seven styles in the header menu`

### RISK-app-slr-46 — `clampCoord` lets an out-of-range coordinate through

| Field        | Value                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                       |
| Failure      | `clampCoord` stops clamping a coordinate into 0..100, so an out-of-range link or edit paints off the plot.  |
| Impact       | 3 (Moderate): The model is visibly wrong or corrupts the shipped preset; reloading or a good link recovers. |
| Likelihood   | 2 (Unlikely): An edit to the model helpers reaches it.                                                      |
| Tier         | medium                                                                                                      |
| Requirements | `REQ-app-slr-01`                                                                                            |
| Red if       | A coordinate outside 0..100 survives `clampCoord`.                                                          |
| Mutation     | Return the raw value from `clampCoord` (`src/model/types.ts`).                                              |
| Verified     | read, 2026-12-30                                                                                            |
| Status       | tested                                                                                                      |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` — `clamps into 0..100`

### RISK-app-slr-47 — The sheet's plot rect or width ignores the style

| Field        | Value                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                         |
| Failure      | The plot rect or the sheet width is taken from a literal instead of the style's own layout constants, so a style switch or a width edit misplaces the plot or makes the sheet the wrong width. |
| Impact       | 3 (Moderate): the curve, ticks and labels are drawn against a plot the style did not define; a reload cannot recover it until the layout is fixed.                                             |
| Likelihood   | 2 (Unlikely): only a layout edit reaches it; the style's layout is the one source.                                                                                                             |
| Tier         | medium                                                                                                                                                                                         |
| Requirements | `REQ-08`                                                                                                                                                                                       |
| Red if       | The plot's width or height is not the style's own, or the sheet width is not the style's margins plus its plot width.                                                                          |
| Mutation     | Replace `const { plotWidth } = L;` in `computeLayout` (`src/render/layout.ts`) with `const plotWidth = 800;`.                                                                                  |
| Verified     | read, 2026-12-05                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                         |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `places the plot rect from the style and keeps the sheet width consistent`

### RISK-app-slr-48 — The model-to-pixel map is wrong

| Field        | Value                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                    |
| Failure      | A model point maps to the wrong pixel or back, so a curve is painted away from its coordinates and a drag edits a different value than the pointer shows. |
| Impact       | 3 (Moderate): the drawing and the edit disagree with the model; the user can reload but the map stays wrong.                                              |
| Likelihood   | 2 (Unlikely): only a map edit reaches it; `toPx`/`fromPx` are one pair.                                                                                   |
| Tier         | medium                                                                                                                                                    |
| Requirements | `REQ-app-slr-03`                                                                                                                                          |
| Red if       | A model point's pixel does not map back to the same model point, or the plot's corners do not map to `(0,0)`/`(100,100)`.                                 |
| Mutation     | Drop `plotX0 +` from `toPx`'s x in `computeLayout` (`src/render/layout.ts`), so `(0,0)` maps to x `0` instead of the plot's left edge.                    |
| Verified     | read, 2026-12-05                                                                                                                                          |
| Status       | tested                                                                                                                                                    |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `maps model coordinates to pixels and back again`

### RISK-app-slr-50 — The title ink top drifts from its band share on a size change

| Field        | Value                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                          |
| Failure      | The title's baseline is placed from a fixed value instead of the band's ink-top share plus the role's size, so a larger title overlaps the band or reopens a dead gap above it. |
| Impact       | 3 (Moderate): the frame no longer hugs the title for every style; a size change moves the wrong thing.                                                                          |
| Likelihood   | 2 (Unlikely): only a title-role or baseline edit reaches it.                                                                                                                    |
| Tier         | medium                                                                                                                                                                          |
| Requirements | `REQ-app-slr-08`                                                                                                                                                                |
| Red if       | The title baseline is not the band's ink-top share plus the role's size, or a larger title does not lift the baseline by the same share.                                        |
| Mutation     | Set `INK_ASCENT` (`src/render/layout.ts:23`) to `0`, so the size term drops out of `titleBaseline`.                                                                             |
| Verified     | read, 2026-12-30                                                                                                                                                                |
| Status       | tested                                                                                                                                                                          |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `keeps the title ink top at a fixed share of its band when the title size changes`

### RISK-app-slr-51 — The event band is reserved with no events or missing with one

| Field        | Value                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                               |
| Failure      | The callout band above the plot is reserved even when the model has no events (a dead gap) or skipped when it has one (the callout overlaps the plot).               |
| Impact       | 3 (Moderate): the plot is pushed down for nothing, or an event's words cover the curve.                                                                              |
| Likelihood   | 2 (Unlikely): only an event-band edit reaches it.                                                                                                                    |
| Tier         | medium                                                                                                                                                               |
| Requirements | `REQ-app-slr-05`                                                                                                                                                     |
| Red if       | A model with no events still pushes the plot down for a callout band, or a model with an event does not.                                                             |
| Mutation     | In `computeLayout` (`src/render/layout.ts`), set `eventBand` to `L.eventLabelGap + eventLabelLineH + L.eventBandPad` for every model, independent of `model.events`. |
| Verified     | read, 2026-12-15                                                                                                                                                     |
| Status       | tested                                                                                                                                                               |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `reserves the event band only for events that exist` — reds both halves: the with-event band
  (`withEvent.plotY0 > plain.plotY0`) and the no-event plot top (`plain.plotY0` at
  `margin.top + titleSpace + titleGap`, no callout band reserved).

### RISK-app-slr-52 — A long event note is not wrapped, so the callout overflows

| Field        | Value                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                             |
| Failure      | A long event note is never wrapped, so it stays one line and the callout runs past its band and over the sheet.                    |
| Impact       | 3 (Moderate): the note is unreadable and covers neighbouring words; a re-render does not wrap it.                                  |
| Likelihood   | 2 (Unlikely): only a wrap or width edit reaches it.                                                                                |
| Tier         | medium                                                                                                                             |
| Requirements | `REQ-app-slr-05`                                                                                                                   |
| Red if       | A note longer than the callout width stays one line instead of wrapping into several.                                              |
| Mutation     | In `computeLayout` (`src/render/layout.ts`), wrap the note against `Number.POSITIVE_INFINITY` instead of `L.eventCalloutMaxWidth`. |
| Verified     | read, 2026-12-05                                                                                                                   |
| Status       | tested                                                                                                                             |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `keeps the note lines of a wrapped callout inside the style limit`

### RISK-app-slr-53 — A point inserted into a smooth curve lands on the chord

| Field        | Value                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                          |
| Failure      | The insert affordance for a smooth segment is placed at the chord midpoint instead of on the drawn bezier, so it floats off the line and the point it adds is not on the curve. |
| Impact       | 3 (Moderate): the insert handle is visibly detached and the new point is off the drawn curve.                                                                                   |
| Likelihood   | 2 (Unlikely): only a midpoint edit reaches it.                                                                                                                                  |
| Tier         | medium                                                                                                                                                                          |
| Requirements | `REQ-app-slr-03`                                                                                                                                                                |
| Red if       | A smooth segment's midpoint equals its chord midpoint instead of the bezier's value at `t=0.5`.                                                                                 |
| Mutation     | Add an early return of the chord midpoint `{ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }` at the top of `segmentMidpoint` (`src/render/curves.ts`), before the smooth branch.      |
| Verified     | read, 2026-12-05                                                                                                                                                                |
| Status       | tested                                                                                                                                                                          |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `sits on the drawn bezier, not on the chord, for a smooth curve`

### RISK-app-slr-54 — A hash change does not reload the model

| Field        | Value                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                                            |
| Failure      | A back/forward navigation or a hand-edited hash leaves the canvas on the previous model while the URL names another, so the reader edits or exports a stale graph. |
| Impact       | 3 (Moderate): the graph on screen is not the one the URL shows; loading the intended hash again recovers.                                                          |
| Likelihood   | 2 (Unlikely): needs an edit to the shell's `hashchange` wiring.                                                                                                    |
| Tier         | medium                                                                                                                                                             |
| Requirements | `REQ-app-slr-01`                                                                                                                                                   |
| Red if       | After the hash changes to a different model, the canvas still paints the previous model.                                                                           |
| Mutation     | Remove `globalThis.addEventListener('hashchange', () => void loadFromHash())` from `packages/ui/src/builder-app.ts`.                                               |
| Verified     | read, 2026-12-11                                                                                                                                                   |
| Status       | tested                                                                                                                                                             |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` —
  `reloads the model when the hash changes without a page reload`

### RISK-app-slr-56 — A smooth top edge uses line commands instead of cubics

| Field        | Value                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                           |
| Failure      | The top edge of a smooth curve is drawn with line commands, so the spline bows into a polyline.                                  |
| Impact       | 3 (Moderate): The curve's silhouette is visibly wrong; the user can toggle smooth or re-edit, but the drawing is wrong.          |
| Likelihood   | 2 (Unlikely): needs a path-helper change.                                                                                        |
| Tier         | medium                                                                                                                           |
| Requirements | `REQ-app-slr-03`                                                                                                                 |
| Red if       | A smooth top edge contains no `C` command.                                                                                       |
| Mutation     | In `curveTopEdge` (`src/render/curves.ts`), pass `false` for `isSmooth` to `topLineCommands` so smooth curves emit `L` commands. |
| Verified     | read, 2026-12-30                                                                                                                 |
| Status       | tested                                                                                                                           |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `draws a smooth top edge as one cubic per segment`

### RISK-app-slr-57 — A straight top edge uses cubic commands instead of lines

| Field        | Value                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                            |
| Failure      | The top edge of a straight curve is drawn as a spline, so the intended polyline bows.                                             |
| Impact       | 3 (Moderate): The curve's silhouette is visibly wrong; the user can toggle smooth or re-edit, but the drawing is wrong.           |
| Likelihood   | 2 (Unlikely): needs a path-helper change.                                                                                         |
| Tier         | medium                                                                                                                            |
| Requirements | `REQ-app-slr-03`                                                                                                                  |
| Red if       | A straight top edge contains `C` instead of line commands.                                                                        |
| Mutation     | In `curveTopEdge` (`src/render/curves.ts`), pass `true` for `isSmooth` to `topLineCommands` so straight curves emit `C` commands. |
| Verified     | read, 2026-12-30                                                                                                                  |
| Status       | tested                                                                                                                            |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `draws a straight top edge as line commands`

### RISK-app-slr-58 — A hatch tint leaves the curve's top edge on its old colour

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                               |
| Failure      | In a style with no ink outline, the curve's top edge keeps the pre-tint colour while the hatch is tinted, so the edge disagrees with the fill.       |
| Impact       | 3 (Moderate): The hatch edge visibly mismatches its fill until the popover closes; the author can close and re-edit.                                 |
| Likelihood   | 3 (Possible): a colour pick on a hatch is a normal but uncommon sequence.                                                                            |
| Tier         | medium                                                                                                                                               |
| Requirements | `REQ-app-slr-03`                                                                                                                                     |
| Red if       | The curve's top edge keeps the pre-tint colour while the hatch tint is applied.                                                                      |
| Mutation     | In `updateCurvePattern` (`src/editor/domain/live-updates.ts`), skip the `paths.line.setAttribute('stroke', color)` update when `curveOutline === 0`. |
| Verified     | read, 2026-12-30                                                                                                                                     |
| Status       | tested                                                                                                                                               |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a hatch tint repaints the def live, and the edge follows it`

### RISK-app-slr-59 — The PNG size hint omits the attribution strip the file draws

| Field        | Value                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                         |
| Failure      | The size hint measures a sheet without the attribution strip, so the downloaded PNG is taller than promised.   |
| Impact       | 3 (Moderate): The output size promised is wrong; a fresh export with the hint ignored is needed.               |
| Likelihood   | 2 (Unlikely): needs a `measure`/render divergence.                                                             |
| Tier         | medium                                                                                                         |
| Requirements | `REQ-06`, `REQ-app-slr-09`                                                                                     |
| Red if       | The PNG's height differs from the size hint because the attribution strip was not measured.                    |
| Mutation     | In `exportSheet.measure` (`src/builder.ts`), pass `shouldDrawAttribution: false` while `render` keeps it true. |
| Verified     | read, 2026-12-30                                                                                               |
| Status       | tested                                                                                                         |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `exports a PNG of exactly the size the dialog promises`

### RISK-app-slr-60 — The numeric axis toggle adds no gridlines

| Field        | Value                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                   |
| Failure      | Turning on the numeric axis adds no gridlines, so the axis stays qualitative.                            |
| Impact       | 3 (Moderate): The axis reads wrong; the user can switch back.                                            |
| Likelihood   | 2 (Unlikely): needs an axis-painting change.                                                             |
| Tier         | medium                                                                                                   |
| Requirements | `REQ-app-slr-02`                                                                                         |
| Red if       | The numeric axis toggle leaves the grid count unchanged.                                                 |
| Mutation     | Make `appendNumericAxis` (`src/render/axes.ts`) return early before appending gridlines and tick labels. |
| Verified     | read, 2026-12-30                                                                                         |
| Status       | tested                                                                                                   |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/toolbar-presets.spec.ts` —
  `the numeric axis toggle adds gridlines`

### RISK-app-slr-61 — The inline editor measures the pre-repaint node and parks at the origin

| Field        | Value                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                   |
| Failure      | After a press commits the open editor and rebuilds the canvas, the next inline editor measures the detached pre-repaint element and opens at the canvas origin instead of over the text. |
| Impact       | 3 (Moderate): The next edit cannot be typed on its text; the user retries and retypes.                                                                                                   |
| Likelihood   | 3 (Possible): every second field press takes this path.                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                   |
| Requirements | `REQ-app-slr-07`                                                                                                                                                                         |
| Red if       | The next editor is not centred on the text it edits.                                                                                                                                     |
| Mutation     | In `src/editor/pointer.ts`, ignore the post-commit re-resolution and return the press's pre-commit `event.target` from `resolveTarget`.                                                  |
| Verified     | read, 2026-12-30                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                   |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/inline-edit.spec.ts` —
  `opens the next field centred after committing the open editor on the press`

### RISK-app-slr-62 — The page scrolls sideways at 320 px

| Field        | Value                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                            |
| Failure      | At a 320 px viewport the page scrolls sideways instead of letting the canvas frame scroll, so controls are pushed out of reach. |
| Impact       | 3 (Moderate): the layout is unusable at a narrow viewport; a CSS fix is needed, and a reload does not recover.                  |
| Likelihood   | 2 (Unlikely): only a layout or CSS edit reaches it; the reflow ships today.                                                     |
| Tier         | medium                                                                                                                          |
| Requirements | `REQ-07`                                                                                                                        |
| Red if       | The page's `scrollWidth` exceeds the viewport at 320 px.                                                                        |
| Mutation     | Remove `overflow-x: auto` from `.layout` in `packages/styles/src/chrome/base.css`.                                              |
| Verified     | read, 2026-12-30                                                                                                                |
| Status       | tested                                                                                                                          |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: the page reflows at 320px without sideways scrolling`

### RISK-app-slr-63 — A control is not reachable by keyboard

| Field        | Value                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                 |
| Failure      | A header, history or preset control is not reachable by keyboard, so a keyboard user cannot operate the graph shell. |
| Impact       | 3 (Moderate): the shell is unreachable without a pointer; a code fix is needed, and reloading does not recover.      |
| Likelihood   | 2 (Unlikely): only a markup or control edit reaches it; the tab order ships today.                                   |
| Tier         | medium                                                                                                               |
| Requirements | `REQ-07`                                                                                                             |
| Red if       | A header, history or preset control is missing from the Tab order.                                                   |
| Mutation     | Set `undo.tabIndex = -1` in `createHistoryControls` (`packages/ui/src/toolbar.ts`).                                  |
| Verified     | read, 2026-12-30                                                                                                     |
| Status       | tested                                                                                                               |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: keyboard reaches every control`

### RISK-app-slr-64 — The focus indicator disappears from a focused control

| Field        | Value                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                           |
| Failure      | A focused control paints no visible focus indicator, so a keyboard user cannot see where focus is.             |
| Impact       | 3 (Moderate): the shell is hard to operate by keyboard; a CSS fix is needed, and reloading does not recover.   |
| Likelihood   | 2 (Unlikely): only a CSS edit reaches it; the focus ring ships today.                                          |
| Tier         | medium                                                                                                         |
| Requirements | `REQ-07`                                                                                                       |
| Red if       | A focused control has `outline: none` or a zero outline width.                                                 |
| Mutation     | Set the `button`/`select`/`input` `:focus-visible` outline to `none` in `packages/styles/src/chrome/base.css`. |
| Verified     | read, 2026-12-30                                                                                               |
| Status       | tested                                                                                                         |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: the focus indicator is visible`

### RISK-app-slr-65 — A pointer target shrinks below 24x24

| Field        | Value                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                               |
| Failure      | A header, toolbar, toggle or dialog target measures under 24 px in a dimension, so a pointer or touch user cannot hit it reliably. |
| Impact       | 3 (Moderate): the control is hard to hit; a CSS fix is needed, and reloading does not recover.                                     |
| Likelihood   | 2 (Unlikely): only a layout or CSS edit reaches it; the targets ship at 24 px today.                                               |
| Tier         | medium                                                                                                                             |
| Requirements | `REQ-07`                                                                                                                           |
| Red if       | A pointer target measures under 24 px in width or height.                                                                          |
| Mutation     | Set `.toolbar button { padding: 0; }` in `packages/styles/src/chrome/base.css`.                                                    |
| Verified     | read, 2026-12-30                                                                                                                   |
| Status       | tested                                                                                                                             |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: every pointer target is at least 24x24`

### RISK-app-slr-66 — Text spacing clips or hides the canvas labels

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                             |
| Failure      | The text-spacing recipe clips or zeroes the canvas labels, so a reader who increases spacing loses the labels.                                                   |
| Impact       | 3 (Moderate): low-vision readers lose the labels; a CSS fix is needed, and reloading does not recover.                                                           |
| Likelihood   | 2 (Unlikely): only a layout or CSS edit reaches it; the labels ship readable with spacing.                                                                       |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-07`                                                                                                                                                         |
| Red if       | A phase label, event label or legend block measures zero in a dimension, or the page scrolls sideways, under the text-spacing recipe.                            |
| Mutation     | Set `#graph-container .phase-label, #graph-container .event-label, #graph-container .legend-block { display: none; }` in `apps/shift-left-right/src/styles.css`. |
| Verified     | read, 2026-12-30                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: text spacing changes do not clip the labels`

### RISK-app-slr-67 — An icon-only button loses its accessible name

| Field        | Value                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                            |
| Failure      | An icon-only button loses its accessible name, so a screen-reader user hears only the glyph.                    |
| Impact       | 3 (Moderate): the action is unidentifiable without sight; a code fix is needed, and reloading does not recover. |
| Likelihood   | 2 (Unlikely): only a toolbar or markup edit reaches it; the labels ship today.                                  |
| Tier         | medium                                                                                                          |
| Requirements | `REQ-07`                                                                                                        |
| Red if       | An icon-only button has no `aria-label`.                                                                        |
| Mutation     | Clear the undo button's `aria-label` in `createHistoryControls` (`packages/ui/src/toolbar.ts`).                 |
| Verified     | read, 2026-12-30                                                                                                |
| Status       | tested                                                                                                          |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: icon-only buttons expose an accessible name`

### RISK-app-slr-68 — A dialog field loses its visible label

| Field        | Value                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Kind         | a11y                                                                                                                     |
| Failure      | A dialog field loses its visible label, so a user cannot tell what to enter.                                             |
| Impact       | 3 (Moderate): the field is ambiguous; a markup fix is needed, and reloading does not recover.                            |
| Likelihood   | 2 (Unlikely): only a markup edit reaches it; every field ships labelled today.                                           |
| Tier         | medium                                                                                                                   |
| Requirements | `REQ-07`                                                                                                                 |
| Red if       | A dialog field has neither a wrapping label nor a `label[for]`.                                                          |
| Mutation     | Change the PNG width field's `<label class="field field-row">` wrapper in `packages/ui/src/app-shell.html` to a `<div>`. |
| Verified     | read, 2026-12-30                                                                                                         |
| Status       | tested                                                                                                                   |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: every dialog field has a visible label`

### RISK-app-slr-69 — Curve identity is carried by colour alone in the legend

| Field        | Value                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                            |
| Failure      | A legend row loses its visible label text, so a colour-blind or screen-reader user cannot identify the curve.   |
| Impact       | 3 (Moderate): curves cannot be told apart without colour; a code fix is needed, and reloading does not recover. |
| Likelihood   | 2 (Unlikely): only a legend-render edit reaches it; the labels ship today.                                      |
| Tier         | medium                                                                                                          |
| Requirements | `REQ-app-slr-03`, `REQ-07`                                                                                      |
| Red if       | A legend row has no text besides the remove badge.                                                              |
| Mutation     | In `renderLegend` (`src/render/legend.ts`), skip the row label and wrapped note text nodes.                     |
| Verified     | read, 2026-12-30                                                                                                |
| Status       | tested                                                                                                          |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: colour is never the only carrier of meaning`

### RISK-app-slr-70 — The contrast ratio helper returns a wrong ratio

| Field        | Value                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                   |
| Failure      | The WCAG contrast ratio helper returns a wrong value, so the documented contrast pass flags or clears the wrong pairs. |
| Impact       | 3 (Moderate): the contrast audit is unreliable; a code fix is needed, and reloading does not recover.                  |
| Likelihood   | 2 (Unlikely): only an edit to the shared contrast maths reaches it; the helper ships correct today.                    |
| Tier         | medium                                                                                                                 |
| Requirements | `REQ-07`                                                                                                               |
| Red if       | The black-on-white contrast ratio is not 21:1 or the ratio is not symmetric.                                           |
| Mutation     | Make `contrastRatio` (`packages/styles/src/core/contrast.ts`) return `1` for every pair.                               |
| Verified     | read, 2026-12-30                                                                                                       |
| Status       | tested                                                                                                                 |

**Tests**

- unit — `apps/shift-left-right/tests/unit/validate.test.ts` —
  `contrastRatio returns the WCAG ratio between two colours`

### RISK-app-slr-71 — The curve-fill contrast gate stops flagging a low-contrast solid fill

| Field        | Value                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                  |
| Failure      | The app's validator stops checking solid curve fills against their ground, so a low-contrast fill ships while the audit stays silent. |
| Impact       | 3 (Moderate): low-vision readers cannot read the pair; a code fix is needed, and the audit promise is broken.                         |
| Likelihood   | 2 (Unlikely): only a vocabulary or validator edit reaches it; every shipped style passes today.                                       |
| Tier         | medium                                                                                                                                |
| Requirements | `REQ-07`                                                                                                                              |
| Red if       | `validateStyle` reports no issue for a solid-fill curve palette below 3:1.                                                            |
| Mutation     | Make `fillList` in `apps/shift-left-right/src/vocabulary.ts` return `undefined`.                                                      |
| Verified     | read, 2026-12-30                                                                                                                      |
| Status       | tested                                                                                                                                |

**Tests**

- unit — `apps/shift-left-right/tests/unit/validate.test.ts` —
  `flags curve fills below 3:1 when solid fills carry the curve boundaries`

### RISK-app-slr-72 — A style's text palette drops below 4.5:1

| Field        | Value                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                       |
| Failure      | A style's text palette drops below 4.5:1 on normal text or 3:1 on large text, so low-vision readers cannot read the label. |
| Impact       | 3 (Moderate): low-vision readers cannot read the pair; switching style or theme recovers, but the shipped look is wrong.   |
| Likelihood   | 2 (Unlikely): only a palette edit reaches it; every shipped style passes today.                                            |
| Tier         | medium                                                                                                                     |
| Requirements | `REQ-07`                                                                                                                   |
| Red if       | A rendered text pair in a shipped style is below its WCAG ratio.                                                           |
| Mutation     | Set `de-stijl`'s light `hint` in `apps/shift-left-right/src/styles/de-stijl.ts` to `#c0c0c0`.                              |
| Verified     | read, 2026-12-30                                                                                                           |
| Status       | tested                                                                                                                     |

**Tests**

- unit — `apps/shift-left-right/tests/unit/validate.test.ts` —
  `AA: every style reaches 4.5:1 on normal text and 3:1 on large text`

### RISK-app-slr-73 — The style menu loses a style's swatches

| Field        | Value                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                         |
| Failure      | A style menu entry loses its palette swatches, so the menu cannot preview the looks.          |
| Impact       | 3 (Moderate): the menu's visible state is wrong; picking the intended style recovers.         |
| Likelihood   | 2 (Unlikely): only an edit to the shared menu renderer reaches it.                            |
| Tier         | medium                                                                                        |
| Requirements | `REQ-02`                                                                                      |
| Red if       | A style menu entry has no palette swatches.                                                   |
| Mutation     | Skip the `button.append(swatches)` step in `renderMenuEntries` (`packages/ui/src/chrome.ts`). |
| Verified     | read, 2026-12-30                                                                              |
| Status       | tested                                                                                        |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/theme-style.spec.ts` —
  `offers all seven styles in the header menu`

### RISK-app-slr-74 — The style menu marks the wrong active entry

| Field        | Value                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                              |
| Failure      | The style menu marks the wrong style as active, so a viewer cannot tell which look is applied.                                     |
| Impact       | 3 (Moderate): the active look is misidentified; picking the known style again recovers.                                            |
| Likelihood   | 2 (Unlikely): only an edit to the active-id wiring reaches it.                                                                     |
| Tier         | medium                                                                                                                             |
| Requirements | `REQ-02`                                                                                                                           |
| Red if       | The menu's active entry is not the applied style.                                                                                  |
| Mutation     | Pass `options.styles.defaultId` instead of `options.styles.activeId()` to `renderMenuEntries` in `packages/ui/src/builder-app.ts`. |
| Verified     | read, 2026-12-30                                                                                                                   |
| Status       | tested                                                                                                                             |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/theme-style.spec.ts` —
  `marks the active style in the header menu`

### RISK-app-slr-75 — `clampOpacity` stops clamping an opacity into 0.05..1

| Field        | Value                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                        |
| Failure      | `clampOpacity` stops clamping a curve's opacity into 0.05..1, so an out-of-range link or edit is stored and painted wrongly. |
| Impact       | 3 (Moderate): the model is visibly wrong or corrupts the shipped preset; reloading or a good link recovers.                  |
| Likelihood   | 2 (Unlikely): an edit to the model helpers reaches it.                                                                       |
| Tier         | medium                                                                                                                       |
| Requirements | `REQ-app-slr-01`                                                                                                             |
| Red if       | An opacity outside 0.05..1 survives `clampOpacity`.                                                                          |
| Mutation     | Return the raw value from `clampOpacity` (`src/model/types.ts`).                                                             |
| Verified     | read, 2026-12-30                                                                                                             |
| Status       | tested                                                                                                                       |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `rounds to two decimals and clamps into 0.05..1`

### RISK-app-slr-76 — `cloneModel` shares nested arrays with its source

| Field        | Value                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                          |
| Failure      | `cloneModel` returns nested arrays by reference, so an edit to a clone mutates the preset or another snapshot. |
| Impact       | 3 (Moderate): the model is visibly wrong or corrupts the shipped preset; reloading or a good link recovers.    |
| Likelihood   | 2 (Unlikely): an edit to the model helpers reaches it.                                                         |
| Tier         | medium                                                                                                         |
| Requirements | `REQ-app-slr-01`                                                                                               |
| Red if       | A cloned curve's nested array is the same object as its source.                                                |
| Mutation     | Return `curve.points` by reference from `cloneModel` (`src/model/parse.ts`) instead of mapping each point.     |
| Verified     | read, 2026-12-30                                                                                               |
| Status       | tested                                                                                                         |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `deep-copies so the clone can be mutated freely`

### RISK-app-slr-77 — `parseModel` repairs a missing title instead of rejecting the payload

| Field        | Value                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                           |
| Failure      | `parseModel` repairs a malformed payload field instead of rejecting it, so a malformed link opens half-applied. |
| Impact       | 3 (Moderate): the model is visibly wrong or corrupts the shipped preset; reloading or a good link recovers.     |
| Likelihood   | 2 (Unlikely): an edit to the model helpers reaches it.                                                          |
| Tier         | medium                                                                                                          |
| Requirements | `REQ-app-slr-01`                                                                                                |
| Red if       | A payload missing a required title is accepted instead of rejected.                                             |
| Mutation     | In `parseModel` (`src/model/parse.ts`), default a missing `title` to `''` and drop the title string guard.      |
| Verified     | read, 2026-12-30                                                                                                |
| Status       | tested                                                                                                          |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `requires title and yAxisTitle to be present strings`

### RISK-app-slr-78 — An invalid or incompatible share payload is decoded as a model

| Field        | Value                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                               |
| Failure      | A payload from another model version or one that is not a valid model is handed back as a model instead of rejected, so a bad `#p=` link loads half-applied.                          |
| Impact       | 3 (Moderate): The user believes the link loaded; the graph on screen is not the shared one, and a reload with a good link recovers.                                                   |
| Likelihood   | 3 (Possible): any truncated or hand-edited share link reaches this path.                                                                                                              |
| Tier         | medium                                                                                                                                                                                |
| Requirements | `REQ-app-slr-01`                                                                                                                                                                      |
| Red if       | `decodeModel` returns a model for a payload from another version or one that inflates but is not a valid model.                                                                       |
| Mutation     | In `decodeModel` (`src/model/wire.ts`), return the unvalidated payload (`isWireModel(payload) ? fromWire(payload) : payload`) instead of running the version and `parseModel` checks. |
| Verified     | read, 2026-12-30                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                |

**Tests**

- unit — `apps/shift-left-right/tests/unit/wire.test.ts` —
  `rejects a payload from a different model version`
- unit — `apps/shift-left-right/tests/unit/wire.test.ts` —
  `rejects a payload that inflates but is not a valid model`

### RISK-app-slr-79 — An invalid `#p=` opens without the warning banner

| Field        | Value                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                             |
| Failure      | An invalid, corrupt or incompatible `#p=` payload opens the graph without the warning banner, so the user believes the link loaded. |
| Impact       | 3 (Moderate): The user believes the link loaded; the graph on screen is not the shared one, and a reload with a good link recovers. |
| Likelihood   | 3 (Possible): any truncated or hand-edited share link reaches this path.                                                            |
| Tier         | medium                                                                                                                              |
| Requirements | `REQ-app-slr-01`                                                                                                                    |
| Red if       | An invalid `#p=` opens with the warning banner hidden.                                                                              |
| Mutation     | Make the builder's `invalidHashMessage` empty in `src/builder.ts`, so the shell renders no warning.                                 |
| Verified     | read, 2026-12-30                                                                                                                    |
| Status       | tested                                                                                                                              |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` —
  `shows the banner and the default model for an invalid hash`
- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` —
  `shows the banner and the default model for a corrupt model payload`

### RISK-app-slr-80 — An invalid `#p=` falls back to a partial model instead of the Schematic default

| Field        | Value                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                    |
| Failure      | An invalid `#p=` falls back to a partial or different model instead of the Schematic default, so the graph is not the documented fallback. |
| Impact       | 3 (Moderate): The user believes the link loaded; the graph on screen is not the shared one, and a reload with a good link recovers.        |
| Likelihood   | 3 (Possible): any truncated or hand-edited share link reaches this path.                                                                   |
| Tier         | medium                                                                                                                                     |
| Requirements | `REQ-app-slr-01`                                                                                                                           |
| Red if       | An invalid `#p=` opens with anything other than the Schematic default.                                                                     |
| Mutation     | Make `createDefaultModel` in `src/builder.ts` return the Schematic model without its curves (a partial model).                             |
| Verified     | read, 2026-12-30                                                                                                                           |
| Status       | tested                                                                                                                                     |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` —
  `shows the banner and the default model for an invalid hash`
- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` —
  `shows the banner and the default model for a corrupt model payload`

### RISK-app-slr-81 — Delete removes the whole curve instead of the selected point

| Field        | Value                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                  |
| Failure      | With a control point selected, `Delete`/`Backspace` removes the whole curve instead of the point, so the curve is lost. |
| Impact       | 3 (Moderate): The curve is lost; undo recovers it.                                                                      |
| Likelihood   | 3 (Possible): every point deletion uses the key.                                                                        |
| Tier         | medium                                                                                                                  |
| Requirements | `REQ-app-slr-03`                                                                                                        |
| Red if       | Delete removes the curve while a point is selected.                                                                     |
| Mutation     | Make `deleteSelected` fall through to `didRemoveCurve` even when a point is selected (`src/editor/selection.ts`).       |
| Verified     | read, 2026-12-30                                                                                                        |
| Status       | tested                                                                                                                  |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/keyboard.spec.ts` —
  `deletes the selected point, then the selected curve`

### RISK-app-slr-82 — Delete removes a different control point than the selected one

| Field        | Value                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                  |
| Failure      | With a control point selected, `Delete`/`Backspace` removes a different point than the selected one, so the selected point stays and a neighbour moves. |
| Impact       | 3 (Moderate): The wrong point goes; undo recovers it.                                                                                                   |
| Likelihood   | 3 (Possible): every point deletion uses the key.                                                                                                        |
| Tier         | medium                                                                                                                                                  |
| Requirements | `REQ-app-slr-03`                                                                                                                                        |
| Red if       | Delete leaves the selected point in place and removes another.                                                                                          |
| Mutation     | In `deleteSelected` (`src/editor/selection.ts`), remove the curve's first point instead of the selected point.                                          |
| Verified     | read, 2026-12-30                                                                                                                                        |
| Status       | tested                                                                                                                                                  |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/keyboard.spec.ts` —
  `deletes the selected point, then the selected curve`

### RISK-app-slr-83 — The last curve can be removed, leaving an empty graph

| Field        | Value                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                              |
| Failure      | At one curve, Delete or the legend ✕ removes it, leaving an empty graph that cannot render or pass `parseModel`.    |
| Impact       | 3 (Moderate): The model is invalid and the URL round-trip drops it.                                                 |
| Likelihood   | 2 (Unlikely): needs the minimum and a delete press.                                                                 |
| Tier         | medium                                                                                                              |
| Requirements | `REQ-app-slr-03`                                                                                                    |
| Red if       | The last curve is removed by Delete or its legend ✕.                                                                |
| Mutation     | Change `canRemoveCurve` (`src/model/curves.ts`) to `model.curves.length >= MIN_CURVES`, removing the minimum guard. |
| Verified     | read, 2026-12-30                                                                                                    |
| Status       | tested                                                                                                              |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` — `cannot remove the last curve`
- gui — `apps/shift-left-right/tests/e2e/curves.spec.ts` —
  `keeps the last curve when Delete or its legend badge is pressed`

### RISK-app-slr-84 — The last phase can be removed, leaving an empty phase list

| Field        | Value                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                              |
| Failure      | At one phase, the hover ✕ removes it, leaving an axis with no phases that cannot render or pass `parseModel`.       |
| Impact       | 3 (Moderate): The model is invalid and the URL round-trip drops it.                                                 |
| Likelihood   | 2 (Unlikely): needs the minimum and a delete press.                                                                 |
| Tier         | medium                                                                                                              |
| Requirements | `REQ-app-slr-04`                                                                                                    |
| Red if       | The last phase is removed by its hover ✕.                                                                           |
| Mutation     | Change `canRemovePhase` (`src/model/phases.ts`) to `model.phases.length >= MIN_PHASES`, removing the minimum guard. |
| Verified     | read, 2026-12-30                                                                                                    |
| Status       | tested                                                                                                              |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `didRemovePhase keeps at least one phase and rejects bad indexes`
- gui — `apps/shift-left-right/tests/e2e/phases.spec.ts` —
  `keeps the last phase when its hover badge is clicked`

### RISK-app-slr-85 — The alpha row leaves the curve's fill opacity unchanged

| Field        | Value                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                            |
| Failure      | The picker's alpha row does not write the curve's `opacity`, so the curve stays opaque and overlaps do not blend. |
| Impact       | 3 (Moderate): The curve is not translucent; overlaps do not blend.                                                |
| Likelihood   | 2 (Unlikely): needs an opacity-path change.                                                                       |
| Tier         | medium                                                                                                            |
| Requirements | `REQ-app-slr-03`                                                                                                  |
| Red if       | The alpha row leaves `fill-opacity` unchanged.                                                                    |
| Mutation     | Delete `shape.opacity = clampOpacity(alpha, host.defaultOpacity);` in `packages/ui/src/fill-controls.ts:285`.     |
| Verified     | read, 2026-12-30                                                                                                  |
| Status       | tested                                                                                                            |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/color-picker.spec.ts` —
  `the alpha row is the only opacity control`

### RISK-app-slr-86 — A separate range slider remains in the toolbar

| Field        | Value                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                            |
| Failure      | A separate range input remains in the toolbar, so the graph has two opacity controls.             |
| Impact       | 3 (Moderate): the second control disagrees with the alpha row; the user re-picks from the picker. |
| Likelihood   | 2 (Unlikely): needs a stray toolbar control.                                                      |
| Tier         | medium                                                                                            |
| Requirements | `REQ-app-slr-03`                                                                                  |
| Red if       | A `range` input exists in the editor toolbar.                                                     |
| Mutation     | Add a stray `<input type="range">` to the toolbar toggles group in `src/editor/toolbar.ts`.       |
| Verified     | read, 2026-12-30                                                                                  |
| Status       | tested                                                                                            |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/color-picker.spec.ts` —
  `the alpha row is the only opacity control`

### RISK-app-slr-87 — A gradient stop colour edit is not painted live

| Field        | Value                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                 |
| Failure      | Editing a gradient stop updates the picker but not the painted stop, so the chosen colour is not what the curve keeps.                                 |
| Impact       | 3 (Moderate): The chosen look is not what the curve keeps; the user re-edits it.                                                                       |
| Likelihood   | 2 (Unlikely): needs a gradient style and a stop edit.                                                                                                  |
| Tier         | medium                                                                                                                                                 |
| Requirements | `REQ-app-slr-03`                                                                                                                                       |
| Red if       | The live gradient stop keeps its old colour while the picker changes.                                                                                  |
| Mutation     | Make the app `stop` patch a no-op in `apps/shift-left-right/src/editor/domain/fill-controls.ts` instead of writing `stop-color` to the live stop node. |
| Verified     | read, 2026-12-30                                                                                                                                       |
| Status       | tested                                                                                                                                                 |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a gradient keeps one swatch and is edited inside the popover`

### RISK-app-slr-88 — A gradient direction edit is not painted live

| Field        | Value                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                            |
| Failure      | Editing the gradient angle updates the picker but not the painted ramp, so the chosen direction disappears.       |
| Impact       | 3 (Moderate): The chosen look is not what the curve keeps; the user re-edits it.                                  |
| Likelihood   | 2 (Unlikely): needs a gradient style and an angle edit.                                                           |
| Tier         | medium                                                                                                            |
| Requirements | `REQ-app-slr-03`                                                                                                  |
| Red if       | The gradient ramp keeps its old direction while the angle input changes.                                          |
| Mutation     | Make `gradient.setAngle` a no-op in `packages/ui/src/fill-controls.ts` instead of writing `target.gradientAngle`. |
| Verified     | read, 2026-12-30                                                                                                  |
| Status       | tested                                                                                                            |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a gradient can be given more stops and a direction`

### RISK-app-slr-89 — Adding a gradient stop is not painted live

| Field        | Value                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                            |
| Failure      | Adding a stop updates the picker but not the painted ramp, so the new stop does not appear.                       |
| Impact       | 3 (Moderate): The chosen look is not what the curve keeps; the user re-edits it.                                  |
| Likelihood   | 2 (Unlikely): needs a gradient style and an add-stop press.                                                       |
| Tier         | medium                                                                                                            |
| Requirements | `REQ-app-slr-03`                                                                                                  |
| Red if       | The gradient ramp keeps its old stop count after Add stop.                                                        |
| Mutation     | Make `gradient.addStop` a no-op in `packages/ui/src/fill-controls.ts` instead of writing `target.gradientColors`. |
| Verified     | read, 2026-12-30                                                                                                  |
| Status       | tested                                                                                                            |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a gradient can be given more stops and a direction`

### RISK-app-slr-90 — A live gradient colour edit closes the popover

| Field        | Value                                                                                   |
| ------------ | --------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                  |
| Failure      | A live colour edit closes the popover before the gradient edit can be finished.         |
| Impact       | 3 (Moderate): The edit is interrupted; the user opens the picker again and re-edits it. |
| Likelihood   | 2 (Unlikely): needs a gradient style and a live edit.                                   |
| Tier         | medium                                                                                  |
| Requirements | `REQ-app-slr-03`                                                                        |
| Red if       | The popover closes while the live colour edit is in progress.                           |
| Mutation     | Call `picker.close()` from the toolbar `onInput` callback in `src/editor/toolbar.ts`.   |
| Verified     | read, 2026-12-30                                                                        |
| Status       | tested                                                                                  |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a gradient keeps one swatch and is edited inside the popover`

### RISK-app-slr-91 — A live gradient repaint closes the popover

| Field        | Value                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                               |
| Failure      | A live repaint re-syncs the toolbar and closes the popover before the gradient edit can be finished. |
| Impact       | 3 (Moderate): The edit is interrupted; the user opens the picker again and re-edits it.              |
| Likelihood   | 2 (Unlikely): needs a gradient style and an add-stop or angle edit.                                  |
| Tier         | medium                                                                                               |
| Requirements | `REQ-app-slr-03`                                                                                     |
| Red if       | The popover closes during a live fill repaint.                                                       |
| Mutation     | Call `picker.close()` from the toolbar sync callback in `src/editor/toolbar.ts`.                     |
| Verified     | read, 2026-12-30                                                                                     |
| Status       | tested                                                                                               |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a gradient can be given more stops and a direction`

### RISK-app-slr-92 — The export dialog's Dark choice produces the light file

| Field        | Value                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                             |
| Failure      | The dialog's Dark choice changes the control but not the produced file, so the user receives the light sheet they did not ask for. |
| Impact       | 3 (Moderate): The wrong output is noticed on inspection; a fresh export is needed.                                                 |
| Likelihood   | 3 (Possible): both options are normal dialog choices.                                                                              |
| Tier         | medium                                                                                                                             |
| Requirements | `REQ-06`                                                                                                                           |
| Red if       | A dark export equals the light one or carries the light background.                                                                |
| Mutation     | Pass `isDark: false` unconditionally from `exportSheet.render` in `src/builder.ts`.                                                |
| Verified     | read, 2026-12-30                                                                                                                   |
| Status       | tested                                                                                                                             |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `honours the colour mode and the transparency option`

### RISK-app-slr-93 — The export dialog's Transparent choice still paints the background

| Field        | Value                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                             |
| Failure      | The dialog's Transparent choice changes the control but still paints the style's background, so the user receives an opaque sheet. |
| Impact       | 3 (Moderate): The wrong output is noticed on inspection; a fresh export is needed.                                                 |
| Likelihood   | 3 (Possible): both options are normal dialog choices.                                                                              |
| Tier         | medium                                                                                                                             |
| Requirements | `REQ-06`                                                                                                                           |
| Red if       | A transparent export still carries the full-sheet ground rect.                                                                     |
| Mutation     | Pass `isTransparentBackground: false` unconditionally from `exportSheet.render` in `src/builder.ts`.                               |
| Verified     | read, 2026-12-30                                                                                                                   |
| Status       | tested                                                                                                                             |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `honours the colour mode and the transparency option`

### RISK-app-slr-94 — An untitled export reserves the title band

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                         |
| Failure      | With an empty title, the export still reserves the title band, leaving a dead gap at the top of the sheet.                                                     |
| Impact       | 3 (Moderate): the exported sheet carries a blank band; re-exporting does not shrink it until the code is fixed.                                                |
| Likelihood   | 2 (Unlikely): only a `hasTitle` edit reaches it.                                                                                                               |
| Tier         | medium                                                                                                                                                         |
| Requirements | `REQ-app-slr-09`                                                                                                                                               |
| Red if       | An untitled export's plot starts below a reserved band.                                                                                                        |
| Mutation     | Make `hasTitle` in `computeLayout` (`src/render/layout.ts`) treat an empty title as titled: `(model.title ?? '').trim() !== ''` → `model.title !== undefined`. |
| Verified     | read, 2026-12-30                                                                                                                                               |
| Status       | tested                                                                                                                                                         |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `reserves the title band while editing and collapses it for an untitled export`

### RISK-app-slr-95 — The editing canvas drops the title band for an untitled graph

| Field        | Value                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                      |
| Failure      | With an empty title, the editing canvas drops the title band, so the layout jumps when the title is typed.  |
| Impact       | 3 (Moderate): the canvas jumps while the author types; re-editing does not stop it until the code is fixed. |
| Likelihood   | 2 (Unlikely): only a `hasTitle` edit reaches it.                                                            |
| Tier         | medium                                                                                                      |
| Requirements | `REQ-app-slr-09`                                                                                            |
| Red if       | An untitled editing canvas's plot starts at the margin with no title band.                                  |
| Mutation     | Remove the `options.isEditing === true` clause from `hasTitle` in `computeLayout` (`src/render/layout.ts`). |
| Verified     | read, 2026-12-30                                                                                            |
| Status       | tested                                                                                                      |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `reserves the title band while editing and collapses it for an untitled export`

### RISK-app-slr-96 — Cloning a model drops a curve's hatch scale

| Field        | Value                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                 |
| Failure      | Cloning a model drops a curve's optional hatch scale, so the copy paints with the style's default density.                            |
| Impact       | 3 (Moderate): the cloned graph paints a visibly different fill; re-picking the hatch scale recovers it.                               |
| Likelihood   | 2 (Unlikely): a valid link can carry either field, but no default path passes a model with it to the clone; a helper edit reaches it. |
| Tier         | medium                                                                                                                                |
| Requirements | `REQ-app-slr-01`                                                                                                                      |
| Red if       | A cloned curve is missing the `patternScale` its source carried.                                                                      |
| Mutation     | Drop the `patternScale` copy block (`if (curve.patternScale !== undefined)`) from `cloneModel` in `src/model/parse.ts`.               |
| Verified     | read, 2026-12-30                                                                                                                      |
| Status       | tested                                                                                                                                |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `carries patternScale and gradientAngle without clamping them`

### RISK-app-slr-97 — Cloning a model drops a curve's gradient direction

| Field        | Value                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                 |
| Failure      | Cloning a model drops a curve's optional gradient direction, so the copy paints with the style's default direction.                   |
| Impact       | 3 (Moderate): the cloned graph paints a visibly different fill; re-picking the gradient direction recovers it.                        |
| Likelihood   | 2 (Unlikely): a valid link can carry either field, but no default path passes a model with it to the clone; a helper edit reaches it. |
| Tier         | medium                                                                                                                                |
| Requirements | `REQ-app-slr-01`                                                                                                                      |
| Red if       | A cloned curve is missing the `gradientAngle` its source carried.                                                                     |
| Mutation     | Drop the `gradientAngle` copy block (`if (curve.gradientAngle !== undefined)`) from `cloneModel` in `src/model/parse.ts`.             |
| Verified     | read, 2026-12-30                                                                                                                      |
| Status       | tested                                                                                                                                |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `carries patternScale and gradientAngle without clamping them`
