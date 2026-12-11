# Risks — shift-left-right (`slr`)

The graph's own model, renderer, editor and export. Shell and package contracts are cited, not
restated: a bare `REQ-NN` is the root shell file; this app's ids are `REQ-app-slr-NN`. A risk lives
here when the failure is in this app's code, not in a shared package.

Medium+ totals: 49 tested · 3 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk              | Tier   | Kind           | Status   |
| ----------------- | ------ | -------------- | -------- |
| `RISK-app-slr-01` | high   | storage        | tested   |
| `RISK-app-slr-02` | medium | storage        | tested   |
| `RISK-app-slr-03` | medium | storage        | partial  |
| `RISK-app-slr-04` | medium | render         | tested   |
| `RISK-app-slr-05` | medium | render         | tested   |
| `RISK-app-slr-06` | medium | render         | tested   |
| `RISK-app-slr-07` | medium | render         | tested   |
| `RISK-app-slr-08` | medium | editor         | tested   |
| `RISK-app-slr-09` | medium | editor         | tested   |
| `RISK-app-slr-10` | medium | editor         | tested   |
| `RISK-app-slr-11` | medium | editor         | tested   |
| `RISK-app-slr-12` | medium | editor         | tested   |
| `RISK-app-slr-13` | medium | editor         | tested   |
| `RISK-app-slr-14` | medium | editor         | tested   |
| `RISK-app-slr-15` | medium | editor         | tested   |
| `RISK-app-slr-16` | medium | editor         | tested   |
| `RISK-app-slr-17` | medium | editor         | tested   |
| `RISK-app-slr-18` | medium | editor         | tested   |
| `RISK-app-slr-19` | medium | editor         | tested   |
| `RISK-app-slr-20` | medium | editor         | partial  |
| `RISK-app-slr-21` | medium | editor         | tested   |
| `RISK-app-slr-22` | medium | editor         | tested   |
| `RISK-app-slr-23` | medium | editor         | tested   |
| `RISK-app-slr-24` | medium | render         | tested   |
| `RISK-app-slr-25` | high   | export         | tested   |
| `RISK-app-slr-26` | high   | export         | tested   |
| `RISK-app-slr-27` | medium | export         | tested   |
| `RISK-app-slr-28` | medium | export         | tested   |
| `RISK-app-slr-29` | medium | export         | tested   |
| `RISK-app-slr-30` | medium | export         | tested   |
| `RISK-app-slr-31` | medium | render         | tested   |
| `RISK-app-slr-32` | medium | editor         | tested   |
| `RISK-app-slr-33` | medium | a11y           | tested   |
| `RISK-app-slr-34` | medium | visual         | tested   |
| `RISK-app-slr-35` | medium | export         | tested   |
| `RISK-app-slr-36` | low    | editor         | low_risk |
| `RISK-app-slr-37` | medium | a11y           | tested   |
| `RISK-app-slr-38` | medium | editor         | tested   |
| `RISK-app-slr-39` | medium | render         | tested   |
| `RISK-app-slr-40` | medium | render         | tested   |
| `RISK-app-slr-41` | high   | storage        | tested   |
| `RISK-app-slr-42` | medium | editor         | tested   |
| `RISK-app-slr-43` | medium | render         | tested   |
| `RISK-app-slr-44` | medium | model          | partial  |
| `RISK-app-slr-45` | medium | test-integrity | tested   |
| `RISK-app-slr-46` | medium | model          | tested   |
| `RISK-app-slr-47` | medium | render         | tested   |
| `RISK-app-slr-48` | medium | render         | tested   |
| `RISK-app-slr-49` | medium | render         | tested   |
| `RISK-app-slr-50` | medium | render         | tested   |
| `RISK-app-slr-51` | medium | render         | tested   |
| `RISK-app-slr-52` | medium | render         | tested   |
| `RISK-app-slr-53` | medium | render         | tested   |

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

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` —
  `shows the banner and the default model for an invalid hash`
- unit — `apps/shift-left-right/tests/unit/wire.test.ts` —
  `rejects a payload from a different model version`
- unit — `apps/shift-left-right/tests/unit/wire.test.ts` —
  `rejects a payload that inflates but is not a valid model`

### RISK-app-slr-03 — An unknown `#s=` breaks the load instead of falling back to Classic

| Field        | Value                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                        |
| Failure      | A boot with an unknown style id stops the model loading and shows no graph instead of falling back to Classic. The style-lookup half is owned by `RISK-pkg-styles-05`; the boot wiring is this app's residual. |
| Impact       | 3 (Moderate): The link is unusable until `#s=` is cleared by hand.                                                                                                                                             |
| Likelihood   | 2 (Unlikely): needs a stale or hand-edited style id.                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                         |
| Requirements | `REQ-app-slr-01`, `REQ-app-slr-02`                                                                                                                                                                             |
| Red if       | `getStyle('nope')` throws, or a boot with `#s=nope` shows no graph.                                                                                                                                            |
| Mutation     | Make `getStyle` throw on an unregistered id instead of returning the default.                                                                                                                                  |
| Verified     | read, 2026-12-09                                                                                                                                                                                               |
| Status       | partial                                                                                                                                                                                                        |

**Tests**

- unit — `apps/shift-left-right/tests/unit/styles.test.ts` —
  `getStyle resolves a known id and falls back to Classic otherwise`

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

### RISK-app-slr-06 — The curve area and line paths disagree about the baseline

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                    |
| Failure      | The area path closes above the baseline or the top edge uses the wrong command for a smooth/straight curve, so the fill does not reach the axis or a straight curve bows. |
| Impact       | 3 (Moderate): The curve's silhouette is visibly wrong; the user can toggle smooth or re-edit, but the drawing is wrong.                                                   |
| Likelihood   | 2 (Unlikely): needs a path-helper change.                                                                                                                                 |
| Tier         | medium                                                                                                                                                                    |
| Requirements | `REQ-app-slr-03`                                                                                                                                                          |
| Red if       | The area path's first/last point is not `baselineY`, or a smooth path contains no `C`/a straight path contains `C`.                                                       |
| Mutation     | Close `curveAreaPath` to `plotY0`; make `topLineCommands` ignore `curve.smooth`.                                                                                          |
| Verified     | read, 2026-12-01                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |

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

**Tests**

- gui — `apps/shift-left-right/tests/e2e/keyboard.spec.ts` —
  `deletes the selected point, then the selected curve`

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

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` — `cannot remove the last curve`
- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `didRemovePhase keeps at least one phase and rejects bad indexes`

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

**Tests**

- gui — `apps/shift-left-right/tests/e2e/color-picker.spec.ts` —
  `the alpha row is the only opacity control`

### RISK-app-slr-19 — A colour pick on a hatched curve flattens the hatch

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                  |
| Failure      | The picker writes a solid fill instead of tinting the hatch's stroke, so the curve loses its pattern; or the top edge keeps the old colour and disagrees with the fill. |
| Impact       | 3 (Moderate): The hatch is visibly lost or the edge mismatches; the author can re-pick.                                                                                 |
| Likelihood   | 3 (Possible): a colour pick on a hatch is a normal but uncommon sequence.                                                                                               |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-app-slr-03`                                                                                                                                                        |
| Red if       | A tinted hatch's `fill` is a solid hex, or the top edge keeps the pre-tint colour in a style with no ink outline.                                                       |
| Mutation     | Make `updateCurvePattern` set the solid fill instead of the pattern stroke.                                                                                             |
| Verified     | read, 2026-12-01                                                                                                                                                        |
| Status       | tested                                                                                                                                                                  |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `the colour control tints the hatch instead of flattening it`
- gui — `apps/shift-left-right/tests/e2e/fills.spec.ts` —
  `a hatch tint repaints the def live, and the edge follows it`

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
| Mutation     | Make `fill-controls.ts`'s `stop` patch a no-op instead of writing the live stop node.                                                                                |
| Verified     | read, 2026-12-09                                                                                                                                                     |
| Status       | partial                                                                                                                                                              |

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

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `honours the colour mode and the transparency option`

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
| Verified     | read, 2026-12-01                                                                                                                        |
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

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `exports a PNG of exactly the size the dialog promises`
- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` —
  `RISK-app-slr-25 / RISK-app-slr-30 offers an on-by-default title option that empties the export`
  (the PNG height half)

### RISK-app-slr-31 — The numeric axis or y title is misplaced

| Field        | Value                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                       |
| Failure      | The numeric toggle adds no gridlines, or the rotated y title sits at a fixed x rather than hugging the numeric tick gutter or the axis line. |
| Impact       | 3 (Moderate): The axis reads wrong or the title floats in a dead band; the user can switch back.                                             |
| Likelihood   | 2 (Unlikely): needs an axis/clearance change.                                                                                                |
| Tier         | medium                                                                                                                                       |
| Requirements | `REQ-app-slr-02`                                                                                                                             |
| Red if       | The numeric toggle leaves the grid count unchanged, or the y title's x is not the measured gutter.                                           |
| Mutation     | Make `appendNumericAxis` return early; make `yTitleX` return a constant.                                                                     |
| Verified     | read, 2026-12-01                                                                                                                             |
| Status       | tested                                                                                                                                       |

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

### RISK-app-slr-37 — The graph or its controls lose their accessible name, focus or contrast

| Field        | Value                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                                                                |
| Failure      | The canvas loses its image role or name, a control loses its focus or name, or a contrast/target/reflow pass regresses, so a keyboard or low-vision user cannot operate the graph.                                                  |
| Impact       | 3 (Moderate): The graph is unreachable without a pointer; a code fix is needed, and reloading does not recover.                                                                                                                     |
| Likelihood   | 2 (Unlikely): Only a render, markup or palette edit reaches it; the accessible surface ships today.                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                                              |
| Requirements | `REQ-07`                                                                                                                                                                                                                            |
| Red if       | The canvas has no image role or accessible name, a control has no focus/name, or a documented contrast/reflow pass turns red.                                                                                                       |
| Mutation     | Set `canvasLabel: ''` in `APP_META` (`src/app-meta.ts`) so the canvas has no accessible name; lighten a palette ink in `src/styles/index.ts` below 4.5:1; clear an icon-only button's `aria-label` in `packages/ui/src/toolbar.ts`. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                              |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: the canvas exposes its accessible name`
- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: the page reflows at 320px without sideways scrolling`
- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: keyboard reaches every control`
- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: the focus indicator is visible`
- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: every pointer target is at least 24x24`
- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: text spacing changes do not clip the labels`
- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: icon-only buttons expose an accessible name`
- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: every dialog field has a visible label`
- gui — `apps/shift-left-right/tests/e2e/accessibility.spec.ts` —
  `AA: colour is never the only carrier of meaning`
- unit — `apps/shift-left-right/tests/unit/validate.test.ts` —
  `contrastRatio returns the WCAG ratio between two colours`
- unit — `apps/shift-left-right/tests/unit/validate.test.ts` —
  `flags curve fills below 3:1 when solid fills carry the curve boundaries`
- unit — `apps/shift-left-right/tests/unit/validate.test.ts` —
  `AA: every style reaches 4.5:1 on normal text and 3:1 on large text`

### RISK-app-slr-38 — The shell's shortcut dispatcher fires while a field is focused

Merged into `RISK-pkg-ui-08` and `RISK-app-pyr-58`; this row is a citation anchor, kept because
`apps/shift-left-right/tests/e2e/keyboard.spec.ts` still cites the id. Delete it once the citation
moves.

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                          |
| Failure      | `bindShortcuts` omits its typing or modal check, so Ctrl+Z, Ctrl+Y, Delete or Escape reaches the model while the user is typing in a field or a dialog is open. |
| Impact       | 3 (Moderate): the selected object is deleted or nudged instead of the field being edited; undo recovers the model, but the typed text is lost.                  |
| Likelihood   | 3 (Possible): every width field and every export dialog takes this path.                                                                                        |
| Tier         | medium                                                                                                                                                          |
| Requirements | `REQ-04`                                                                                                                                                        |
| Red if       | Ctrl+Z or Delete while a width field is focused, or Delete while a dialog is open, changes the model.                                                           |
| Mutation     | Delete the `isTyping` block (or the `isModalOpen` early return) from `bindShortcuts` in `builder-app.ts`.                                                       |
| Verified     | read, 2026-12-10                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-58 guards > does nothing
  while typing in a field"
- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-58 guards > does nothing
  while an export dialog is open"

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
| Mutation     | Remove `scrollbar-gutter: stable both-edges` from the app frame (`src/styles.css`), so the header band starts inside the window edge.                                                             |
| Verified     | read, 2026-12-09                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                            |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/layout.spec.ts` —
  `starts at the left edge and ends at the scrollbar`

### RISK-app-slr-40 — The canvas column stops matching the drawing width

Merged into `RISK-app-pyr-55` and `RISK-app-tam-51`; this row is a citation anchor, kept because
`apps/shift-left-right/tests/e2e/shell.spec.ts` and
`apps/shift-left-right/tests/unit/column-width.test.ts` still cite the id. Delete it once the
citation moves.

| Field        | Value                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                    |
| Failure      | `--canvas-column-width` drifts from the sheet width plus the card chrome, so the card no longer hugs the drawing or the sheet is clipped. |
| Impact       | 3 (Moderate): The frame floats inside the card or the drawing is cut off; a CSS edit repairs it.                                          |
| Likelihood   | 2 (Unlikely): An edit to the drawing width or the card chrome reaches it.                                                                 |
| Tier         | medium                                                                                                                                    |
| Requirements | `REQ-pkg-styles-02`                                                                                                                       |
| Red if       | The app column width is not `SHEET_WIDTH` plus 12 px padding and 1 px border on each side, or the canvas column rule is missing.          |
| Mutation     | Set `--canvas-column-width: 1200px` in `apps/test-pyramid/src/styles.css`.                                                                |
| Verified     | read, 2026-12-10                                                                                                                          |
| Status       | tested                                                                                                                                    |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/shell.spec.ts` — "RISK-app-pyr-55 the canvas column matches the
  drawing width"
- unit — `apps/test-pyramid/tests/unit/column-width.test.ts` — "RISK-app-pyr-55 the canvas column
  width"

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

### RISK-app-slr-42 — The history buttons do not reflect or step the history

Merged into `RISK-app-pyr-59` and `RISK-pkg-ui-14`; this row is a citation anchor, kept because
`apps/shift-left-right/tests/unit/history.test.ts` still cites the id. Delete it once the citation
moves.

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                         |
| Failure      | Undo/redo stay enabled at an end or do not step the history, so the author cannot reverse an edit and the buttons lie about what is available. |
| Impact       | 3 (Moderate): An edit cannot be reversed from the toolbar; reloading loses it.                                                                 |
| Likelihood   | 3 (Possible): Every commit updates the buttons.                                                                                                |
| Tier         | medium                                                                                                                                         |
| Requirements | `REQ-03`                                                                                                                                       |
| Red if       | After an edit undo is disabled, or at an end of the history a button stays enabled.                                                            |
| Mutation     | Make the history controls always disable undo and redo.                                                                                        |
| Verified     | read, 2026-12-10                                                                                                                               |
| Status       | tested                                                                                                                                         |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-59 history > undo and redo
  reflect availability"

### RISK-app-slr-43 — The theme toggle changes the chrome but not the sheet

Merged into `RISK-app-pyr-60`; this row is a citation anchor, kept because
`apps/shift-left-right/tests/e2e/theme-style.spec.ts` still cites the id. Delete it once the
citation moves.

| Field        | Value                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                 |
| Failure      | Flipping the theme updates the button but leaves the canvas on the light ground, so the sheet and the chrome disagree. |
| Impact       | 3 (Moderate): The canvas is visibly wrong until the next repaint or reload.                                            |
| Likelihood   | 2 (Unlikely): Only an edit to the theme callback reaches it.                                                           |
| Tier         | medium                                                                                                                 |
| Requirements | `REQ-01`                                                                                                               |
| Red if       | After a toggle, `data-theme` is unchanged or the canvas ground still carries the old theme.                            |
| Mutation     | Remove `editor.render()` from the theme toggle's `onChange` in `packages/ui/src/builder-app.ts`.                       |
| Verified     | read, 2026-12-10                                                                                                       |
| Status       | tested                                                                                                                 |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/visual.spec.ts` — "style classic in light and dark"

### RISK-app-slr-44 — The seven-style menu loses an id, its order or a swatch

| Field        | Value                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                               |
| Failure      | The app registry drops a style id, reorders the menu or loses a swatch, so a stored `#s=` opens a different look or the menu marks the wrong entry. |
| Impact       | 3 (Moderate): A shared link or stored preference opens the wrong look; picking the intended style recovers.                                         |
| Likelihood   | 2 (Unlikely): Only an edit to the app registry reaches it.                                                                                          |
| Tier         | medium                                                                                                                                              |
| Requirements | `REQ-02`                                                                                                                                            |
| Red if       | The style menu ids or their order differ from the seven public ids, or a swatch is missing.                                                         |
| Mutation     | Reverse the app style registry array in `src/styles/index.ts`.                                                                                      |
| Verified     | read, 2026-12-09                                                                                                                                    |
| Status       | partial                                                                                                                                             |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/theme-style.spec.ts` —
  `offers all seven styles in the header menu`
- unit — `apps/shift-left-right/tests/unit/styles.test.ts` —
  `keeps the seven public style ids in a stable order`

### RISK-app-slr-45 — `gotoApp` resolves before the URL write lands

Merged into `RISK-pkg-e2e-02`; this row is a citation anchor, kept because
`apps/shift-left-right/tests/e2e/boot-url.spec.ts` still cites the id. Delete it once the citation
moves.

| Field        | Value                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                      |
| Failure      | `createGotoApp` returns after the app is painted but before `document.documentElement.dataset.urlState` is `current`, so a spec that reads the hash immediately sees a pending or previous write and treats it as the app's answer. |
| Impact       | 3 (Moderate): a spec is flaky or asserts a stale URL; the model may be correct while the hash is not, so a red/green is not evidence.                                                                                               |
| Likelihood   | 2 (Unlikely): needs the boot write to be slower than the paint; the debounce and the async encode make that ordinary on a loaded machine.                                                                                           |
| Tier         | medium                                                                                                                                                                                                                              |
| Requirements | `REQ-pkg-e2e-01`                                                                                                                                                                                                                    |
| Red if       | `gotoApp` resolves while `data-url-state` is `pending`, or a spec can read a hash the boot write later replaces.                                                                                                                    |
| Mutation     | Remove `await waitForUrlCurrent(page)` from `createGotoApp`.                                                                                                                                                                        |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                              |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — "RISK-app-slr-45 returns only once the
  URL is current"

### RISK-app-slr-46 — The model helpers stop clamping, copying or rejecting a bad payload

| Field        | Value                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                         |
| Failure      | `clampCoord`/`clampOpacity` stop clamping, `cloneModel` shares nested objects, or `parseModel` repairs a bad field instead of rejecting the payload, so an edit leaks into the preset or a malformed link opens half-applied. |
| Impact       | 3 (Moderate): The model is visibly wrong or corrupts the shipped preset; reloading or a good link recovers.                                                                                                                   |
| Likelihood   | 2 (Unlikely): An edit to the model helpers reaches it.                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                        |
| Requirements | `REQ-app-slr-01`                                                                                                                                                                                                              |
| Red if       | A coordinate or opacity outside its bounds survives a helper, a clone shares an array with its source, or a malformed payload is repaired instead of rejected.                                                                |
| Mutation     | Return the raw value from `clampCoord`; drop the clamp from `clampOpacity`; return nested arrays by reference from `cloneModel`; repair a missing title in `parseModel` instead of rejecting it.                              |
| Verified     | read, 2026-12-09                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                        |

**Tests**

- unit — `apps/shift-left-right/tests/unit/model.test.ts` — `clamps into 0..100`
- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `rounds to two decimals and clamps into 0.05..1`
- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `deep-copies so the clone can be mutated freely`
- unit — `apps/shift-left-right/tests/unit/model.test.ts` —
  `requires title and yAxisTitle to be present strings`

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

### RISK-app-slr-49 — An empty title keeps a band in the export or loses it on the canvas

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                         |
| Failure      | With an empty title, the export still reserves the title band (a dead gap) or the editing canvas drops it, so the layout jumps when the title is typed.        |
| Impact       | 3 (Moderate): the exported sheet carries a blank band, or the canvas jumps while the author types; re-exporting does not shrink it until the code is fixed.    |
| Likelihood   | 2 (Unlikely): only a `hasTitle` edit reaches it.                                                                                                               |
| Tier         | medium                                                                                                                                                         |
| Requirements | `REQ-app-slr-09`                                                                                                                                               |
| Red if       | An untitled export's plot starts below a reserved band, or an untitled editing canvas's plot starts at the margin with no band.                                |
| Mutation     | Make `hasTitle` in `computeLayout` (`src/render/layout.ts`) treat an empty title as titled: `(model.title ?? '').trim() !== ''` → `model.title !== undefined`. |
| Verified     | read, 2026-12-05                                                                                                                                               |
| Status       | tested                                                                                                                                                         |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `reserves the title band while editing and collapses it for an untitled export`

### RISK-app-slr-50 — The title ink top drifts from its band share on a size change

| Field        | Value                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                          |
| Failure      | The title's baseline is placed from a fixed value instead of the band's ink-top share plus the role's size, so a larger title overlaps the band or reopens a dead gap above it. |
| Impact       | 3 (Moderate): the frame no longer hugs the title for every style; a size change moves the wrong thing.                                                                          |
| Likelihood   | 2 (Unlikely): only a title-role or baseline edit reaches it.                                                                                                                    |
| Tier         | medium                                                                                                                                                                          |
| Requirements | `REQ-app-slr-08`                                                                                                                                                                |
| Red if       | The title baseline is not the band's ink-top share plus the role's size, or a larger title leaves the plot and sheet unmoved when only the type should move.                    |
| Mutation     | Set `INK_ASCENT` (`src/render/layout.ts:23`) to `0`, so the size term drops out of `titleBaseline`.                                                                             |
| Verified     | read, 2026-12-05                                                                                                                                                                |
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
| Verified     | read, 2026-12-05                                                                                                                                                     |
| Status       | tested                                                                                                                                                               |

**Tests**

- unit — `apps/shift-left-right/tests/unit/render.test.ts` —
  `reserves the event band only for events that exist`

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
