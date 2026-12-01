# Risks — shift-left-right (`slr`)

The graph's own model, renderer, editor and export. Shell and package contracts are cited, not
restated: a bare `REQ-NN` is the root shell file; this app's ids are `REQ-app-slr-NN`. A risk lives
here when the failure is in this app's code, not in a shared package.

Medium+ totals: 29 tested · 0 partial · 6 gap · 0 stale · 0 suspect · 0 untestable.

| Risk              | Tier   | Kind    | Status   |
| ----------------- | ------ | ------- | -------- |
| `RISK-app-slr-01` | high   | storage | tested   |
| `RISK-app-slr-02` | medium | storage | tested   |
| `RISK-app-slr-03` | medium | style   | tested   |
| `RISK-app-slr-04` | medium | render  | tested   |
| `RISK-app-slr-05` | medium | render  | tested   |
| `RISK-app-slr-06` | medium | render  | tested   |
| `RISK-app-slr-07` | medium | render  | tested   |
| `RISK-app-slr-08` | medium | editor  | tested   |
| `RISK-app-slr-09` | medium | editor  | gap      |
| `RISK-app-slr-10` | medium | editor  | gap      |
| `RISK-app-slr-11` | medium | editor  | tested   |
| `RISK-app-slr-12` | medium | editor  | tested   |
| `RISK-app-slr-13` | medium | editor  | tested   |
| `RISK-app-slr-14` | medium | editor  | gap      |
| `RISK-app-slr-15` | medium | editor  | tested   |
| `RISK-app-slr-16` | medium | editor  | tested   |
| `RISK-app-slr-17` | medium | editor  | tested   |
| `RISK-app-slr-18` | medium | editor  | tested   |
| `RISK-app-slr-19` | medium | editor  | tested   |
| `RISK-app-slr-20` | medium | editor  | tested   |
| `RISK-app-slr-21` | medium | editor  | gap      |
| `RISK-app-slr-22` | medium | editor  | tested   |
| `RISK-app-slr-23` | medium | editor  | tested   |
| `RISK-app-slr-24` | medium | render  | tested   |
| `RISK-app-slr-25` | high   | export  | tested   |
| `RISK-app-slr-26` | high   | export  | tested   |
| `RISK-app-slr-27` | medium | export  | tested   |
| `RISK-app-slr-28` | medium | export  | tested   |
| `RISK-app-slr-29` | medium | export  | gap      |
| `RISK-app-slr-30` | medium | export  | tested   |
| `RISK-app-slr-31` | medium | render  | tested   |
| `RISK-app-slr-32` | medium | editor  | tested   |
| `RISK-app-slr-33` | medium | a11y    | tested   |
| `RISK-app-slr-34` | medium | visual  | tested   |
| `RISK-app-slr-35` | medium | export  | gap      |
| `RISK-app-slr-36` | low    | editor  | low_risk |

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
| Mutation     | Drop `...shapeFillOverrides(fills)` in `parseCurve`, or `opacity`/`notes` in `fromWire`.                                                                                                    |
| Verified     | read, 2026-12-01                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                      |
| Tracked by   | none                                                                                                                                                                                        |

**Tests**

- unit — `apps/shift-left-right/tests/unit/wire.test.ts` — `round-trips every non-default field`
- unit — `apps/shift-left-right/tests/unit/wire.test.ts` — `round-trips every shipped preset`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a gradient can be given more stops and a direction`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a hatch scale changes the tile size and travels in the URL`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` — `a hand-picked hatch travels in the URL`

### RISK-app-slr-02 — An invalid `#p=` shows no banner or half-applies the model

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                  |
| Failure      | An invalid, corrupt or incompatible hash opens the graph without the warning banner, or with a partially applied model instead of the Schematic default. |
| Impact       | 3 (Moderate): The user believes the link loaded; the graph on screen is not the shared one, and a reload with a good link recovers.                      |
| Likelihood   | 3 (Possible): any truncated or hand-edited share link reaches this path.                                                                                 |
| Tier         | medium                                                                                                                                                   |
| Requirements | `REQ-app-slr-01`                                                                                                                                         |
| Red if       | An invalid `#p=` opens with no banner, or with anything other than the Schematic default.                                                                |
| Mutation     | Return a partially sanitized model from `decodeModel`, or remove the builder's `invalidHashMessage`.                                                     |
| Verified     | read, 2026-12-01                                                                                                                                         |
| Status       | tested                                                                                                                                                   |
| Tracked by   | none                                                                                                                                                     |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` —
  `shows the banner and the default model for an invalid hash`
- unit — `apps/shift-left-right/tests/unit/wire.test.ts` —
  `rejects a payload from a different model version`
- unit — `apps/shift-left-right/tests/unit/wire.test.ts` —
  `rejects a payload that inflates but is not a valid model`

### RISK-app-slr-03 — An unknown `#s=` breaks the load instead of being ignored

| Field        | Value                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | style                                                                                                                               |
| Failure      | A shared link with an unknown style id makes the style lookup throw or stops the model loading, instead of falling back to Classic. |
| Impact       | 3 (Moderate): The link is unusable until `#s=` is cleared by hand.                                                                  |
| Likelihood   | 2 (Unlikely): needs a stale or hand-edited style id.                                                                                |
| Tier         | medium                                                                                                                              |
| Requirements | `REQ-app-slr-01`, `REQ-app-slr-02`                                                                                                  |
| Red if       | `getStyle('nope')` throws, or a boot with `#s=nope` shows no graph.                                                                 |
| Mutation     | Make `getStyle` throw on an unregistered id instead of returning the default.                                                       |
| Verified     | read, 2026-12-01                                                                                                                    |
| Status       | tested                                                                                                                              |
| Tracked by   | none                                                                                                                                |

**Tests**

- unit — `apps/shift-left-right/tests/unit/styles.test.ts` —
  `getStyle resolves a known id and falls back to Classic otherwise`
- unit — `apps/shift-left-right/tests/unit/styles.test.ts` —
  `isValidStyleId accepts exactly the registered ids`
- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — `applies a shared style from #s=`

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
| Tracked by   | none                                                                                                                                                    |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `puts one tick at the centre of each phase band`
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
| Tracked by   | none                                                                                                                                                   |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/phases.spec.ts` —
  `draws a separator on each internal phase boundary only`

### RISK-app-slr-06 — The curve area and line paths disagree about the baseline

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | The area path closes above the baseline or the top edge uses the wrong command for a smooth/straight curve, so the fill does not reach the axis or a straight curve bows. |
| Impact       | 3 (Moderate): The curve's silhouette is visibly wrong; the user can toggle smooth or re-edit, but the drawing is wrong.                                                   |
| Likelihood   | 2 (Unlikely): needs a path-helper change.                                                                                                                                 |
| Tier         | medium                                                                                                                                                                    |
| Requirements | `REQ-app-slr-03`                                                                                                                                                          |
| Red if       | The area path's first/last point is not `baselineY`, or a smooth path contains no `C`/a straight path contains `C`.                                                       |
| Mutation     | Close `curveAreaPath` to `plotY0`; make `topLineCommands` ignore `curve.smooth`.                                                                                          |
| Verified     | read, 2026-12-01                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |
| Tracked by   | none                                                                                                                                                                      |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `closes the area path down to the baseline on both ends`
- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `draws a smooth top edge as one cubic per segment`
- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `draws a straight top edge as line commands`

### RISK-app-slr-07 — A jittered style draws a different wobble on every render

| Field        | Value                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | The hand-drawn jitter is seeded from a changing value, so the same model and style shimmer on every repaint and the export differs from the canvas. |
| Impact       | 3 (Moderate): The drawing is unstable and the export cannot be reproduced; the user notices on comparison.                                          |
| Likelihood   | 2 (Unlikely): needs a seed change; the seed is one hash.                                                                                            |
| Tier         | medium                                                                                                                                              |
| Requirements | `REQ-app-slr-08`, `REQ-pkg-svg-01`                                                                                                                  |
| Red if       | Two `curveLinePath` calls for the same model/style differ.                                                                                          |
| Mutation     | Seed `hashNumbers` from `Math.random()` in `jitterPoints`.                                                                                          |
| Verified     | read, 2026-12-01                                                                                                                                    |
| Status       | tested                                                                                                                                              |
| Tracked by   | none                                                                                                                                                |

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
| Tracked by   | none                                                                                                                  |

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
| Verified     | read, 2026-12-01                                                                                                                                                   |
| Status       | gap                                                                                                                                                                |
| Tracked by   | `shift-left-right-a-s-7ca1a088cb`                                                                                                                                  |

**Tests**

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
| Verified     | read, 2026-12-01                                                                                                                                                             |
| Status       | gap                                                                                                                                                                          |
| Tracked by   | `shift-left-right-a-s-7ca1a088cb`                                                                                                                                            |

**Tests**

### RISK-app-slr-11 — Delete removes the wrong thing

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                             |
| Failure      | With a control point selected, `Delete`/`Backspace` removes the whole curve or a different point, so the selected point cannot be deleted cleanly. |
| Impact       | 3 (Moderate): The curve is lost or the wrong point goes; undo recovers it.                                                                         |
| Likelihood   | 3 (Possible): every point deletion uses the key.                                                                                                   |
| Tier         | medium                                                                                                                                             |
| Requirements | `REQ-app-slr-03`                                                                                                                                   |
| Red if       | Delete removes the curve while a point is selected, or removes a point other than the selected one.                                                |
| Mutation     | Make `deleteSelected` always fall through to `didRemoveCurve`.                                                                                     |
| Verified     | read, 2026-12-01                                                                                                                                   |
| Status       | tested                                                                                                                                             |
| Tracked by   | none                                                                                                                                               |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/keyboard.spec.ts` —
  `deletes the selected point, then the selected curve`
- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `didRemovePoint refuses to drop below the minimum and rejects bad indexes`

### RISK-app-slr-12 — The last curve or phase can be removed

| Field        | Value                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                       |
| Failure      | At one curve or one phase, Delete or the hover ✕ removes it, leaving an empty graph that cannot render or pass `parseModel`. |
| Impact       | 3 (Moderate): The model is invalid and the URL round-trip drops it.                                                          |
| Likelihood   | 2 (Unlikely): needs the minimum and a delete press.                                                                          |
| Tier         | medium                                                                                                                       |
| Requirements | `REQ-app-slr-03`, `REQ-app-slr-04`                                                                                           |
| Red if       | The last curve or phase can be removed.                                                                                      |
| Mutation     | Remove the `canRemoveCurve`/`canRemovePhase` guard.                                                                          |
| Verified     | read, 2026-12-01                                                                                                             |
| Status       | tested                                                                                                                       |
| Tracked by   | none                                                                                                                         |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` — `cannot remove the last curve`
- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `didRemovePhase keeps at least one phase and rejects bad indexes`
- gui — `apps/shift-left-right/tests/e2e/phases.spec.ts` — `never removes the last phase`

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
| Tracked by   | none                                                                                                                                                     |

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
| Verified     | read, 2026-12-01                                                                                                                                                                              |
| Status       | gap                                                                                                                                                                                           |
| Tracked by   | `shift-left-right-rea-f1a97e0944`                                                                                                                                                             |

**Tests**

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
| Mutation     | Make `renderLegend` use `model.curves` order instead of `toReversed()`.                                                                      |
| Verified     | read, 2026-12-01                                                                                                                             |
| Status       | tested                                                                                                                                       |
| Tracked by   | none                                                                                                                                         |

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
| Tracked by   | none                                                                                                                    |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/legend.spec.ts` —
  `reorders the curves by dragging a legend row handle`

### RISK-app-slr-17 — A legend swatch opens a different picker

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | The swatch opens a colour-only copy instead of the toolbar's fill picker, so its hatch, gradient and opacity options are missing and a pick flattens the fill. |
| Impact       | 3 (Moderate): The legend is a second-class entry point; the author has to go back to the toolbar.                                                              |
| Likelihood   | 3 (Possible): every legend-swatch pick reaches it.                                                                                                             |
| Tier         | medium                                                                                                                                                         |
| Requirements | `REQ-app-slr-03`, `REQ-app-slr-06`                                                                                                                             |
| Red if       | A swatch opens a picker with no Pattern/Gradient tabs, or a hatch pick becomes a solid fill.                                                                   |
| Mutation     | Give the swatch its own `createColorPicker` instead of re-anchoring the toolbar's picker.                                                                      |
| Verified     | read, 2026-12-01                                                                                                                                               |
| Status       | tested                                                                                                                                                         |
| Tracked by   | none                                                                                                                                                           |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/color-picker.spec.ts` —
  `a legend swatch opens the same picker as the toolbar`
- gui — `apps/shift-left-right/tests/e2e/color-picker.spec.ts` —
  `the legend swatch wears the same paint as the curve`

### RISK-app-slr-18 — The alpha row is not the only opacity control

| Field        | Value                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                |
| Failure      | The picker's alpha row does not write the curve's `opacity`, or a separate range slider remains, so the curve stays opaque or there are two controls. |
| Impact       | 3 (Moderate): The curve is not translucent; overlaps do not blend.                                                                                    |
| Likelihood   | 2 (Unlikely): needs an opacity-path change.                                                                                                           |
| Tier         | medium                                                                                                                                                |
| Requirements | `REQ-app-slr-03`                                                                                                                                      |
| Red if       | The alpha row leaves `fill-opacity` unchanged, or a `range` input exists in the toolbar.                                                              |
| Mutation     | Remove the `updateCurveOpacity` call from `fill-controls.ts`'s `opacity` patch.                                                                       |
| Verified     | read, 2026-12-01                                                                                                                                      |
| Status       | tested                                                                                                                                                |
| Tracked by   | none                                                                                                                                                  |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/color-picker.spec.ts` —
  `the alpha row is the only opacity control`
- gui — `apps/shift-left-right/tests/e2e/curves.spec.ts` —
  `changes the fill opacity of the selected curve`

### RISK-app-slr-19 — A colour pick on a hatched curve flattens the hatch

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | The picker writes a solid fill instead of tinting the hatch's stroke, so the curve loses its pattern; or the top edge keeps the old colour and disagrees with the fill. |
| Impact       | 3 (Moderate): The hatch is visibly lost or the edge mismatches; the author can re-pick.                                                                                 |
| Likelihood   | 3 (Possible): a colour pick on a hatch is a normal but uncommon sequence.                                                                                               |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-app-slr-03`                                                                                                                                                        |
| Red if       | A tinted hatch's `fill` is a solid hex, or the top edge keeps the pre-tint colour in a style with no ink outline.                                                       |
| Mutation     | Make `updateCurvePattern` set the solid fill instead of the pattern stroke.                                                                                             |
| Verified     | read, 2026-12-01                                                                                                                                                        |
| Status       | tested                                                                                                                                                                  |
| Tracked by   | none                                                                                                                                                                    |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `the colour control tints the hatch instead of flattening it`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a hatch tint repaints the def live, and the edge follows it`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a style with an ink outline keeps its curve edge in ink`

### RISK-app-slr-20 — A gradient stop or angle edit is lost or closes the popover

| Field        | Value                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                               |
| Failure      | Editing a gradient stop or direction updates the picker but not the painted curve, or re-renders the toolbar and closes the popover before the edit can be finished. |
| Impact       | 3 (Moderate): The chosen look is not what the curve keeps; the user re-edits it.                                                                                     |
| Likelihood   | 2 (Unlikely): needs a gradient style and a stop/angle edit.                                                                                                          |
| Tier         | medium                                                                                                                                                               |
| Requirements | `REQ-app-slr-03`                                                                                                                                                     |
| Red if       | A stop or angle edit disappears from the canvas or closes the popover.                                                                                               |
| Mutation     | Make `fill-controls.ts`'s `stop` patch call `render()` instead of updating the live stop node.                                                                       |
| Verified     | read, 2026-12-01                                                                                                                                                     |
| Status       | tested                                                                                                                                                               |
| Tracked by   | none                                                                                                                                                                 |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a gradient can be given more stops and a direction`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a gradient keeps one swatch and is edited inside the popover`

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
| Mutation     | The current `startPhaseInteraction` has no out-of-row branch; the test must demand it. Once the branch exists, deleting it is the mutation.                                    |
| Verified     | read, 2026-12-01                                                                                                                                                               |
| Status       | gap                                                                                                                                                                            |
| Tracked by   | `shift-left-right-dra-2c82f8f0ff`                                                                                                                                              |

**Tests**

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
| Tracked by   | none                                                                                                                                 |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/events.spec.ts` —
  `adds an event at the centre of the timeline with one real click`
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
| Tracked by   | none                                                                                                                                                       |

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
| Tracked by   | none                                                                                                                                                                      |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/events.spec.ts` —
  `hugs the gate with its callout near the plot edge`
- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `hugs the gate on the left edge instead of overflowing the plot`
- unit — `apps/shift-left-right/tests/unit/render.test.ts` — `hugs the gate on the right edge`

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
| Tracked by   | none                                                                                                                                                      |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `drops the title band for an export that excludes it, but never for the canvas`
- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `REQ-app-slr-09 offers an on-by-default title option that empties the export`

### RISK-app-slr-26 — The legend is dropped when the option is checked

| Field        | Value                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | An export with "Include legend" checked omits the legend, or an unchecked export keeps it, so the downloaded sheet disagrees with the dialog. |
| Impact       | 4 (Major): The file is missing or carries a block the user chose; a fresh export is needed.                                                   |
| Likelihood   | 3 (Possible): both dialogs offer the option on by default.                                                                                    |
| Tier         | high                                                                                                                                          |
| Requirements | `REQ-app-slr-06`, `REQ-app-slr-09`                                                                                                            |
| Red if       | The default export has no legend, or the unchecked export has one.                                                                            |
| Mutation     | Invert `shouldIncludeLegend` in `computeLayout`/`exportSheet.render`.                                                                         |
| Verified     | read, 2026-12-01                                                                                                                              |
| Status       | tested                                                                                                                                        |
| Tracked by   | none                                                                                                                                          |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `drops the legend only when the option is unchecked`

### RISK-app-slr-27 — The dark or transparent export option never reaches the file

| Field        | Value                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                      |
| Failure      | The dialog's Dark or Transparent choice changes the control but not the produced file, so the user receives the light or opaque sheet they did not ask for. |
| Impact       | 3 (Moderate): The wrong output is noticed on inspection; a fresh export is needed.                                                                          |
| Likelihood   | 3 (Possible): both options are normal dialog choices.                                                                                                       |
| Tier         | medium                                                                                                                                                      |
| Requirements | `REQ-06`                                                                                                                                                    |
| Red if       | A dark file equals the light one, or a transparent file still paints the style's background.                                                                |
| Mutation     | Pass `isDark: false` or `isTransparentBackground: false` unconditionally from `exportSheet.render`.                                                         |
| Verified     | read, 2026-12-01                                                                                                                                            |
| Status       | tested                                                                                                                                                      |
| Tracked by   | none                                                                                                                                                        |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `honours the colour mode and the transparency option`

### RISK-app-slr-28 — The exported SVG carries editing overlays

| Field        | Value                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | The export clones the live sheet while a curve is selected, so the handles, insert badges or editing group land in the downloaded file. |
| Impact       | 4 (Major): The shared file contains editing UI the user cannot remove; a fresh export is needed.                                        |
| Likelihood   | 1 (Remote): the export calls `renderGraphSvg` fresh; a leak needs a developer to clone the canvas.                                      |
| Tier         | medium                                                                                                                                  |
| Requirements | `REQ-06`                                                                                                                                |
| Red if       | The downloaded SVG contains `editing-ui`, `point-handle` or `insert-handle`.                                                            |
| Mutation     | Make `exportSheet.render` clone `#graph-container svg` instead of calling `renderGraphSvg`.                                             |
| Verified     | read, 2026-12-01                                                                                                                        |
| Status       | tested                                                                                                                                  |
| Tracked by   | none                                                                                                                                    |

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
| Mutation     | Drop `font-family` from `appendTitle`'s `fontStack` (or any non-curve text node).                                                                                |
| Verified     | read, 2026-12-01                                                                                                                                                 |
| Status       | gap                                                                                                                                                              |
| Tracked by   | `shift-left-right-the-e8617c33cc`                                                                                                                                |

**Tests**

### RISK-app-slr-30 — The PNG size hint disagrees with the downloaded file

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                               |
| Failure      | The dialog promises one size but the PNG's `IHDR` carries another, including when the title is hidden, so the export does not fit the planned space. |
| Impact       | 3 (Moderate): The output is the wrong size; a fresh export at the right width is needed.                                                             |
| Likelihood   | 2 (Unlikely): needs a `measure`/render divergence; both read the same layout.                                                                        |
| Tier         | medium                                                                                                                                               |
| Requirements | `REQ-06`, `REQ-app-slr-09`                                                                                                                           |
| Red if       | The PNG's width or height differs from the size hint.                                                                                                |
| Mutation     | Make `exportSheet.measure` ignore `shouldIncludeTitle` or `shouldDrawAttribution`.                                                                   |
| Verified     | read, 2026-12-01                                                                                                                                     |
| Status       | tested                                                                                                                                               |
| Tracked by   | none                                                                                                                                                 |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `exports a PNG of exactly the size the dialog promises`
- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `REQ-app-slr-09 offers an on-by-default title option that empties the export` (the PNG height
  half)

### RISK-app-slr-31 — The numeric axis or y title is misplaced

| Field        | Value                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Failure      | The numeric toggle adds no gridlines, or the rotated y title sits at a fixed x rather than hugging the numeric tick gutter or the axis line. |
| Impact       | 3 (Moderate): The axis reads wrong or the title floats in a dead band; the user can switch back.                                             |
| Likelihood   | 2 (Unlikely): needs an axis/clearance change.                                                                                                |
| Tier         | medium                                                                                                                                       |
| Requirements | `REQ-app-slr-02`                                                                                                                             |
| Red if       | The numeric toggle leaves the grid count unchanged, or the y title's x is not the measured gutter.                                           |
| Mutation     | Make `appendNumericAxis` return early; make `yTitleX` return a constant.                                                                     |
| Verified     | read, 2026-12-01                                                                                                                             |
| Status       | tested                                                                                                                                       |
| Tracked by   | none                                                                                                                                         |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/toolbar-presets.spec.ts` —
  `the numeric axis toggle adds gridlines`
- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `hugs the numeric tick gutter or the axis line, one clearance to its left`

### RISK-app-slr-32 — An inline edit is not written or the editor anchors to the old node

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                  |
| Failure      | A committed title, curve label or legend note keeps the old value, or the editor opens on the pre-repaint node and parks at the canvas origin instead of over the text. |
| Impact       | 3 (Moderate): The edit is lost or cannot be typed on the first click; the user retries and retypes.                                                                     |
| Likelihood   | 3 (Possible): every inline commit takes this path.                                                                                                                      |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-app-slr-07`                                                                                                                                                        |
| Red if       | A committed field remains old, or the editor is not centred on the text it repainted.                                                                                   |
| Mutation     | Make `fieldBinding`'s `write` a no-op; pass the pre-repaint element to `inlineEditor.start`.                                                                            |
| Verified     | read, 2026-12-01                                                                                                                                                        |
| Status       | tested                                                                                                                                                                  |
| Tracked by   | none                                                                                                                                                                    |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/inline-edit.spec.ts` —
  `edits the title and the y-axis title`
- gui — `apps/shift-left-right/tests/e2e/inline-edit.spec.ts` —
  `edits a curve label, centred on the text it repainted`
- gui — `apps/shift-left-right/tests/e2e/inline-edit.spec.ts` —
  `edits a curve note through its legend row`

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
| Tracked by   | none                                                                                                                                                  |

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
| Tracked by   | none                                                                                                                                                              |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `preset Schematic in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` — `style classic in light and dark`
- gui — `apps/shift-left-right/tests/e2e/visual.spec.ts` —
  `chromium and firefox agree on every baseline`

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
| Verified     | read, 2026-12-01                                                                                                                                             |
| Status       | gap                                                                                                                                                          |
| Tracked by   | `shift-left-right-the-e8617c33cc`                                                                                                                            |

**Tests**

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
| Tracked by   | none                                                                                                                                                                |

**Tests**
