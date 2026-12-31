# Risks — test-pyramid (`pyr`)

The pyramid's own model, renderer and editor. Shell and package contracts are cited, not restated: a
bare `REQ-NN` is the root shell file; this app's ids are `REQ-app-pyr-NN`. A risk lives here when
the failure is in this app's code, not in a shared package.

Medium+ totals: 76 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk              | Tier   | Kind    | Status   |
| ----------------- | ------ | ------- | -------- |
| `RISK-app-pyr-01` | medium | model   | tested   |
| `RISK-app-pyr-02` | medium | model   | tested   |
| `RISK-app-pyr-03` | medium | model   | tested   |
| `RISK-app-pyr-04` | medium | render  | tested   |
| `RISK-app-pyr-05` | medium | model   | tested   |
| `RISK-app-pyr-06` | medium | model   | tested   |
| `RISK-app-pyr-07` | medium | editor  | tested   |
| `RISK-app-pyr-08` | medium | editor  | tested   |
| `RISK-app-pyr-09` | medium | editor  | tested   |
| `RISK-app-pyr-10` | medium | editor  | tested   |
| `RISK-app-pyr-14` | high   | export  | tested   |
| `RISK-app-pyr-16` | high   | export  | tested   |
| `RISK-app-pyr-18` | high   | export  | tested   |
| `RISK-app-pyr-19` | medium | export  | tested   |
| `RISK-app-pyr-20` | high   | storage | tested   |
| `RISK-app-pyr-21` | medium | editor  | tested   |
| `RISK-app-pyr-22` | low    | editor  | low_risk |
| `RISK-app-pyr-23` | medium | editor  | tested   |
| `RISK-app-pyr-24` | medium | editor  | tested   |
| `RISK-app-pyr-25` | medium | editor  | tested   |
| `RISK-app-pyr-26` | medium | editor  | tested   |
| `RISK-app-pyr-27` | medium | export  | tested   |
| `RISK-app-pyr-29` | medium | render  | tested   |
| `RISK-app-pyr-30` | medium | render  | tested   |
| `RISK-app-pyr-31` | medium | editor  | tested   |
| `RISK-app-pyr-32` | medium | editor  | tested   |
| `RISK-app-pyr-33` | medium | editor  | tested   |
| `RISK-app-pyr-34` | medium | editor  | tested   |
| `RISK-app-pyr-35` | medium | visual  | tested   |
| `RISK-app-pyr-36` | medium | editor  | tested   |
| `RISK-app-pyr-37` | medium | editor  | tested   |
| `RISK-app-pyr-38` | medium | editor  | tested   |
| `RISK-app-pyr-39` | low    | a11y    | low_risk |
| `RISK-app-pyr-40` | medium | editor  | tested   |
| `RISK-app-pyr-42` | low    | render  | low_risk |
| `RISK-app-pyr-43` | medium | editor  | tested   |
| `RISK-app-pyr-44` | medium | render  | tested   |
| `RISK-app-pyr-47` | medium | model   | tested   |
| `RISK-app-pyr-48` | high   | storage | tested   |
| `RISK-app-pyr-49` | medium | editor  | tested   |
| `RISK-app-pyr-50` | medium | editor  | tested   |
| `RISK-app-pyr-51` | medium | render  | tested   |
| `RISK-app-pyr-52` | medium | export  | tested   |
| `RISK-app-pyr-53` | medium | export  | tested   |
| `RISK-app-pyr-54` | medium | a11y    | tested   |
| `RISK-app-pyr-55` | medium | render  | tested   |
| `RISK-app-pyr-56` | medium | storage | tested   |
| `RISK-app-pyr-57` | high   | storage | tested   |
| `RISK-app-pyr-58` | medium | editor  | tested   |
| `RISK-app-pyr-59` | medium | editor  | tested   |
| `RISK-app-pyr-60` | medium | render  | tested   |
| `RISK-app-pyr-61` | medium | model   | tested   |
| `RISK-app-pyr-62` | medium | export  | tested   |
| `RISK-app-pyr-64` | medium | model   | tested   |
| `RISK-app-pyr-65` | medium | model   | tested   |
| `RISK-app-pyr-66` | medium | model   | tested   |
| `RISK-app-pyr-67` | medium | render  | tested   |
| `RISK-app-pyr-68` | medium | render  | tested   |
| `RISK-app-pyr-69` | medium | render  | tested   |
| `RISK-app-pyr-70` | medium | render  | tested   |
| `RISK-app-pyr-73` | low    | editor  | low_risk |
| `RISK-app-pyr-74` | medium | storage | tested   |
| `RISK-app-pyr-75` | high   | storage | tested   |
| `RISK-app-pyr-76` | medium | render  | tested   |
| `RISK-app-pyr-78` | medium | export  | tested   |
| `RISK-app-pyr-80` | medium | a11y    | tested   |
| `RISK-app-pyr-81` | medium | a11y    | tested   |
| `RISK-app-pyr-82` | medium | model   | tested   |
| `RISK-app-pyr-83` | medium | editor  | tested   |
| `RISK-app-pyr-84` | medium | export  | tested   |
| `RISK-app-pyr-85` | medium | editor  | tested   |
| `RISK-app-pyr-86` | medium | a11y    | tested   |
| `RISK-app-pyr-87` | medium | a11y    | tested   |
| `RISK-app-pyr-88` | medium | a11y    | tested   |
| `RISK-app-pyr-89` | medium | a11y    | tested   |
| `RISK-app-pyr-90` | medium | a11y    | tested   |
| `RISK-app-pyr-91` | medium | a11y    | tested   |
| `RISK-app-pyr-92` | medium | a11y    | tested   |
| `RISK-app-pyr-93` | medium | a11y    | tested   |
| `RISK-app-pyr-94` | medium | a11y    | tested   |

### RISK-app-pyr-01 — A corrupt `#p=` payload is applied in part instead of rejected whole

| Field        | Value                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                             |
| Failure      | A share-link payload with one malformed layer or width is repaired or its bad entries are skipped, so the editor shows a partially applied model instead of the default.                                                          |
| Impact       | 3 (Moderate): The wrong model replaces the default; the user can notice and clear the hash to recover.                                                                                                                            |
| Likelihood   | 2 (Unlikely): share links are user-editable, but a corrupt payload needs a truncated or hand-edited link.                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                            |
| Requirements | `REQ-app-pyr-01`                                                                                                                                                                                                                  |
| Red if       | A payload with one non-object layer is handed back as a model with that layer removed instead of rejected whole. Or a payload whose widths length is not one more than its layer count is accepted instead of rejected whole.     |
| Mutation     | In `parseLayers`, `continue` instead of `return undefined` when `parseLayer` rejects a layer. Second: remove the `widths.length === layers.length + 1` check from `hasModelEnvelope` (`apps/test-pyramid/src/model/parse.ts:64`). |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                            |

**Tests**

- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "parseModel > rejects > a non-object layer"
- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "parseModel > rejects > a widths length
  mismatch"

### RISK-app-pyr-02 — An invalid `#p=` shows no banner or leaves a non-default model

| Field        | Value                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                 |
| Failure      | A hash that cannot be decoded opens the editor without the warning banner, or with the previously rendered model still in place. A changed hash that does not reload the model leaves the editor on a model the hash no longer names. |
| Impact       | 3 (Moderate): The user believes the link loaded; the model on screen is not the one shared, and reloading or clearing the hash recovers.                                                                                              |
| Likelihood   | 3 (Possible): any truncated or hand-edited share link reaches this path; editing the hash in the address bar is the same family.                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                |
| Requirements | `REQ-app-pyr-01`                                                                                                                                                                                                                      |
| Red if       | An invalid `#p=` opens with no warning banner, or with anything other than the default pyramid. Or a changed hash does not reload the model.                                                                                          |
| Mutation     | Remove the manifest's `invalidHashMessage` (or the shell's warning branch) so an unreadable hash is silent. Second: remove the `hashchange` listener from `packages/ui/src/builder-app.ts:214`, so a changed hash is ignored.         |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/boot-url.spec.ts` — "RISK-app-pyr-04 boot, default pyramid and
  URL restore > shows the banner and the default pyramid for an invalid hash"
- gui — `apps/test-pyramid/tests/e2e/boot-url.spec.ts` — "RISK-app-pyr-04 boot, default pyramid and
  URL restore > reloads the model when the hash changes, without a page reload"

### RISK-app-pyr-03 — A future model version is accepted as the current one

| Field        | Value                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                  |
| Failure      | `parseModel` accepts a payload whose `version` is not `MODEL_VERSION`, so a newer link is interpreted field by field as today's model. |
| Impact       | 3 (Moderate): The user sees a silently reinterpreted pyramid and can save it back; another link or reload recovers.                    |
| Likelihood   | 2 (Unlikely): needs a stale or newer link; version 1 is the only shipped version today.                                                |
| Tier         | medium                                                                                                                                 |
| Requirements | `REQ-app-pyr-01`                                                                                                                       |
| Red if       | A payload with `version: MODEL_VERSION + 1` is accepted as today's model.                                                              |
| Mutation     | Loosen the version check in `hasModelEnvelope` to accept any number.                                                                   |
| Verified     | read, 2026-11-30                                                                                                                       |
| Status       | tested                                                                                                                                 |

**Tests**

- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "parseModel > rejects > a future version"

### RISK-app-pyr-04 — The first paint is not the documented "Better pyramid"

| Field        | Value                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                          |
| Failure      | The default boot model's descriptor or edge widths drift from the documented preset, so every visitor starts from a different silhouette.       |
| Impact       | 3 (Moderate): Every user sees the wrong default and may share it; reloading the preset recovers.                                                |
| Likelihood   | 2 (Unlikely): the preset is edited rarely; the boot path is the app's first impression.                                                         |
| Tier         | medium                                                                                                                                          |
| Requirements | `REQ-app-pyr-01`                                                                                                                                |
| Red if       | The no-hash boot paints a silhouette, layer count, labels or title that is not the documented Better pyramid.                                   |
| Mutation     | Change `PRESETS[2].data.widths[1]` from `20` to `21`. Second: clone `PRESETS[1].data` in `createDefaultModel` so the boot picks another preset. |
| Verified     | read, 2026-12-11                                                                                                                                |
| Status       | tested                                                                                                                                          |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/boot-url.spec.ts` — "RISK-app-pyr-04 boot, default pyramid and
  URL restore > opens the Better pyramid with no hash"
- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "boots on the Better pyramid preset
  (RISK-app-pyr-04)"

### RISK-app-pyr-05 — A layer mutation lets `widths` drift from `layers.length + 1`

| Field        | Value                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                  |
| Failure      | Insert, remove, move or reorder changes the layer list without the matching width entry, producing one layer with the wrong silhouette or an out-of-range read.                                                                                        |
| Impact       | 3 (Moderate): The drawing is visibly wrong; undo or re-edit recovers it.                                                                                                                                                                               |
| Likelihood   | 3 (Possible): every insert, delete and drag-reorder takes this path.                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                 |
| Requirements | `REQ-app-pyr-03`                                                                                                                                                                                                                                       |
| Red if       | Inserting or removing a layer leaves `widths.length !== layers.length + 1`, or leaves the new border at the wrong width.                                                                                                                               |
| Mutation     | Remove the `model.widths.splice(...)` call from `insertLayer`. Second: remove the matching `model.widths.splice(...)` call from `removeLayer`. Third: change the `?? top` fallback in `insertLayer` to `?? 0`, so an end-insert gets a 0-width border. |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                 |

**Tests**

- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "layer mutations keep the silhouette
  invariant > inserts a layer and a border averaged from its neighbours"
- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "layer mutations keep the silhouette
  invariant > removes the layer and the border below it"
- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "layer mutations keep the silhouette
  invariant > inserts at the end by reusing the bottom width"

### RISK-app-pyr-06 — Applying a shape leaves an edge at its old width

| Field        | Value                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                        |
| Failure      | `applyShape` samples fewer edges than the model has, or writes the wrong profile, so one edge keeps the previous silhouette. |
| Impact       | 3 (Moderate): The result is visibly not the chosen shape; reapplying recovers it.                                            |
| Likelihood   | 3 (Possible): every shape application takes this path.                                                                       |
| Tier         | medium                                                                                                                       |
| Requirements | `REQ-app-pyr-02`                                                                                                             |
| Red if       | After applying a shape, at least one edge keeps its pre-shape width.                                                         |
| Mutation     | Change the loop bound in `applyShape` from `edge <= layerCount` to `edge < layerCount`.                                      |
| Verified     | read, 2026-11-30                                                                                                             |
| Status       | tested                                                                                                                       |

**Tests**

- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "applyShape > samples each profile onto
  every edge"
- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-06 shapes > lists every shape,
  resets the select, and rewrites the edges"

### RISK-app-pyr-07 — A width field accepts an out-of-range or fractional value

| Field        | Value                                                                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                           |
| Failure      | Typing a value outside 0–100 leaves it in the field, or a fractional value is stored instead of rounded.                                                                                                                                                         |
| Impact       | 3 (Moderate): The drawing is visibly wrong; the user can correct the value by hand.                                                                                                                                                                              |
| Likelihood   | 3 (Possible): the width fields are the toolbar's primary numeric control.                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                           |
| Requirements | `REQ-app-pyr-02`                                                                                                                                                                                                                                                 |
| Red if       | A width field accepts 150 or a fractional value instead of clamping to 100 and rounding.                                                                                                                                                                         |
| Mutation     | Remove `clampWidth` from the field's `input` listener (`apps/test-pyramid/src/editor/domain/width-field.ts:37`) so `number.value` is stored raw; `clampWidth` owns both the clamp and the round, so this one change reds both the clamp and the fractional case. |
| Verified     | read, 2026-12-31                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                           |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-07 layer tools > the width
  fields clamp, commit and change the geometry"
- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-07 layer tools > the width
  fields round a fractional value"

### RISK-app-pyr-08 — Clicking a layer does not select it, or selection is not carried by the outline

| Field        | Value                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                          |
| Failure      | A click on a layer body leaves nothing selected (or selects another layer), so the toolbar's layer controls never appear; a selection shown only by tint would fail the non-colour requirement. |
| Impact       | 3 (Moderate): Layer editing is blocked until the click lands; a second click or reload recovers.                                                                                                |
| Likelihood   | 3 (Possible): every canvas edit starts with this click.                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                          |
| Requirements | `REQ-app-pyr-03`                                                                                                                                                                                |
| Red if       | A click on a layer body does not produce exactly one selection outline and its two width fields.                                                                                                |
| Mutation     | Skip the `context.selected = index` assignment in `selectLayer`.                                                                                                                                |
| Verified     | read, 2026-11-30                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                          |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/layers.spec.ts` — "RISK-app-pyr-08 selection > selects a layer
  on click and deselects on empty canvas"

### RISK-app-pyr-09 — A drop lands one row off when the title band offsets the rows

| Field        | Value                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                  |
| Failure      | The reorder hit-test measures from raw padding instead of the first edge's `y`, so at nine or more layers the drop target is one row below the pointer. |
| Impact       | 3 (Moderate): The layer lands in the wrong place; the user can drag it again.                                                                           |
| Likelihood   | 2 (Unlikely): needs the row height at its floor, which nine layers reaches.                                                                             |
| Tier         | medium                                                                                                                                                  |
| Requirements | `REQ-app-pyr-03`                                                                                                                                        |
| Red if       | Dropping on the row under the pointer at nine layers moves the layer one row off.                                                                       |
| Mutation     | Replace `edgeGeometry(...).y` with `style.layout.padding` in `onLayerDragMove`.                                                                         |
| Verified     | read, 2026-11-30                                                                                                                                        |
| Status       | tested                                                                                                                                                  |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/layers.spec.ts` — "RISK-app-pyr-09 reordering > moves a layer
  up one row when the rows hit the height floor"

### RISK-app-pyr-10 — The inline editor anchors to the pre-repaint element, or a double-click finds no editor

| Field        | Value                                                                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                                             |
| Failure      | A click that both selects a layer and opens its editor paints first, so the editor is positioned on the detached node: it parks at the canvas origin, is unfocused, and typing goes nowhere. A double-click on an unlabelled layer that opens no editor strands the emptied label. |
| Impact       | 3 (Moderate): The user has to click again; the edit cannot start on the first click.                                                                                                                                                                                               |
| Likelihood   | 3 (Possible): the first click on an unselected layer reaches it.                                                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                             |
| Requirements | `REQ-app-pyr-04`                                                                                                                                                                                                                                                                   |
| Red if       | One click on an unselected layer's label or notes opens an editor that is not centred on the text or not focused. Or a double-click on an unlabelled layer opens no editor.                                                                                                        |
| Mutation     | Pass the pointer press's matched `target` instead of re-resolving `layerFieldElement` after the repaint. Second: remove the `dblclick` listener from `createPointerEvents` (`apps/test-pyramid/src/editor/pointer.ts:389`).                                                        |
| Verified     | read, 2026-12-22                                                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                                                             |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/inline-edit.spec.ts` — "RISK-app-pyr-10 inline editing > one
  click on a layer label opens a usable editor"
- gui — `apps/test-pyramid/tests/e2e/color-picker.spec.ts` — "colour picker > dismissing it by
  pressing an editable label opens that editor"
- gui — `apps/test-pyramid/tests/e2e/inline-edit.spec.ts` — "RISK-app-pyr-10 inline editing >
  double-clicking an unlabelled layer opens its label editor"

### RISK-app-pyr-14 — Unchecking "Include legend" leaves the legend in the export

| Field        | Value                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                          |
| Failure      | The legend column, its leaders or its reserved height survives the unchecked option, or the sheet does not narrow.              |
| Impact       | 4 (Major): The exported file contains a column the user explicitly removed and notices on inspection; a fresh export is needed. |
| Likelihood   | 3 (Possible): the option is on by default and users toggle it before downloading.                                               |
| Tier         | high                                                                                                                            |
| Requirements | `REQ-app-pyr-07`                                                                                                                |
| Red if       | An unchecked "Include legend" export still carries legend rows, or is not narrower than the checked one.                        |
| Mutation     | Force `hasLegend` true for exports.                                                                                             |
| Verified     | read, 2026-11-30                                                                                                                |
| Status       | tested                                                                                                                          |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "RISK-app-pyr-14 export legend option > drops
  the legend column from the SVG export when unchecked"
- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "RISK-app-pyr-14 PNG size hint > dropping the
  legend column narrows the file at the raster cap"

### RISK-app-pyr-16 — An export option does not drop its band

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                         |
| Failure      | Unchecking "Include title" or "Include description" leaves the text in the export, or leaves its reserved height so the sheet does not shrink. |
| Impact       | 4 (Major): The downloaded sheet contains text the user removed and notices on inspection; a fresh export is needed.                            |
| Likelihood   | 3 (Possible): both options are on by default in both dialogs.                                                                                  |
| Tier         | high                                                                                                                                           |
| Requirements | `REQ-app-pyr-09`                                                                                                                               |
| Red if       | A hidden title or descriptor still appears in the downloaded file, or the sheet keeps its height.                                              |
| Mutation     | Make `hasDescriptorInSheet` ignore `shouldIncludeDescription`.                                                                                 |
| Verified     | read, 2026-11-30                                                                                                                               |
| Status       | tested                                                                                                                                         |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "RISK-app-pyr-16 export title and description
  options > the SVG dialog drops the title or descriptor and shrinks the sheet"
- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "RISK-app-pyr-16 export title and description
  options > the PNG dialog shrinks the file for either hidden field and remembers the choice"

### RISK-app-pyr-18 — Exported text depends on a face the file does not carry

| Field        | Value                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                        |
| Failure      | The standalone SVG names a font family without embedding it, or a label omits its `font-family`, so a viewer paints the export in a fallback. |
| Impact       | 4 (Major): The downloaded file looks different from the editor and the user notices on inspection; a fresh export is needed.                  |
| Likelihood   | 2 (Unlikely): needs a non-Classic style, whose files carry bundled faces.                                                                     |
| Tier         | high                                                                                                                                          |
| Requirements | `REQ-06`                                                                                                                                      |
| Red if       | A downloaded SVG has a label with no `font-family`, or carries no `@font-face` data URI for a bundled face.                                   |
| Mutation     | Drop the per-label `font-family` (or the `@font-face` data URI) from the export render.                                                       |
| Verified     | read, 2026-12-11                                                                                                                              |
| Status       | tested                                                                                                                                        |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/downloads.spec.ts` — "RISK-app-pyr-18 downloads > downloads a
  standalone SVG with the style fonts embedded"

### RISK-app-pyr-19 — A selected layer's editing chrome leaks into the export

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                               |
| Failure      | The download path renders or clones the live canvas while a layer is selected, so the tint, outline, handles or `+` buttons land in the SVG and PNG. |
| Impact       | 4 (Major): The shared file contains editing UI the user cannot remove from the image.                                                                |
| Likelihood   | 1 (Remote): the export path calls a fresh `renderPyramidSvg`; a leak needs a developer to move it to the live canvas.                                |
| Tier         | medium                                                                                                                                               |
| Requirements | `REQ-app-pyr-03`                                                                                                                                     |
| Red if       | An export with a layer selected contains editing chrome.                                                                                             |
| Mutation     | Make `exportSheet.render` clone `#pyramid-container svg` instead of rendering a fresh sheet.                                                         |
| Verified     | probe (`exportSheet.render` clone of the live canvas, red on `editing-ui`), 2026-11-30                                                               |
| Status       | tested                                                                                                                                               |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/downloads.spec.ts` — "RISK-app-pyr-18 downloads >
  RISK-app-pyr-19 an export with a layer selected carries no editing chrome"

### RISK-app-pyr-20 — A note-heavy pyramid encodes above the serviceable URL ceiling

| Field        | Value                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                           |
| Failure      | A full layer set with long notes produces a `#p=` payload beyond the length a chat client, mail client or browser address bar carries intact, so the copied share link does not reopen the model. |
| Impact       | 4 (Major): The share link is the save file; a truncated link loses the model for the recipient and a fresh link is needed.                                                                        |
| Likelihood   | 2 (Unlikely): needs a note-heavy pyramid; the default and Original presets already carry paragraphs.                                                                                              |
| Tier         | high                                                                                                                                                                                              |
| Requirements | `REQ-app-pyr-01`                                                                                                                                                                                  |
| Red if       | A note-heavy 20-layer model encodes above the recorded 1024-char ceiling.                                                                                                                         |
| Mutation     | Encode with the uncompressed legacy base64url form.                                                                                                                                               |
| Verified     | probe (legacy base64url encode, red `9694 > 1024`), 2026-11-30                                                                                                                                    |
| Status       | tested                                                                                                                                                                                            |

**Tests**

- unit — `apps/test-pyramid/tests/unit/wire.test.ts` — "encodeModel / decodeModel > RISK-app-pyr-20
  records a serviceable URL ceiling for a note-heavy model"

### RISK-app-pyr-21 — Clicking a second field does not commit the first

| Field        | Value                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                               |
| Failure      | With an inline editor open, a click on another editable field neither commits the first value nor opens the second editor on that click; the shared editor's `start` is a no-op while one is active. |
| Impact       | 3 (Moderate): An extra click and a pending edit; the user can lose the typed text if they navigate away.                                                                                             |
| Likelihood   | 3 (Possible): moving from a label to its notes is an ordinary editing sequence.                                                                                                                      |
| Tier         | medium                                                                                                                                                                                               |
| Requirements | `REQ-app-pyr-04`                                                                                                                                                                                     |
| Red if       | Pressing a second field leaves one editor, no second editor, or the first edit uncommitted.                                                                                                          |
| Mutation     | In `didDeferPressToEditor` (`packages/ui/src/canvas-pointer/dispatch.ts:78`), skip `editor.commitActive()` on an outside press so the first editor stays open and the second field's `start` no-ops. |
| Verified     | read, 2026-12-22                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                               |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/inline-edit.spec.ts` — "RISK-app-pyr-10 inline editing >
  clicking a second field commits the first and opens the second"

### RISK-app-pyr-22 — The insert handles remain at the 20-layer maximum

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                             |
| Failure      | A selected layer at `MAX_LAYERS` still draws its `+` handles; the click does nothing because the model refuses the insert, leaving a dead control. |
| Impact       | 1 (Cosmetic): A dead affordance; no task is affected.                                                                                              |
| Likelihood   | 2 (Unlikely): needs a model at the 20-layer cap.                                                                                                   |
| Tier         | low                                                                                                                                                |
| Requirements | `REQ-app-pyr-03`                                                                                                                                   |
| Red if       | A selected layer at 20 layers still draws insert handles.                                                                                          |
| Mutation     | Remove `canAddLayer(m)` from the `selection.ts` guard.                                                                                             |
| Verified     | probe (`canAddLayer(m) \|\| true` in `selection.render`, red `Received: 2`), 2026-11-30                                                            |
| Status       | low_risk                                                                                                                                           |

**Tests**

### RISK-app-pyr-23 — Dragging a width handle past the centre does not pin the width at 0

| Field        | Value                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                |
| Failure      | The pointer distance is applied without the signed clamp, so dragging a handle across the centre yields a negative width or a jump to the other extreme instead of 0. |
| Impact       | 3 (Moderate): The silhouette is visibly broken; undo or another drag recovers it.                                                                                     |
| Likelihood   | 2 (Unlikely): needs an inward drag past the middle of the sheet.                                                                                                      |
| Tier         | medium                                                                                                                                                                |
| Requirements | `REQ-app-pyr-03`                                                                                                                                                      |
| Red if       | Dragging a width handle past the centre leaves a negative width or crossed handles instead of both at 0.                                                              |
| Mutation     | Remove the `clampWidth(...)` wrapper in `onDragMove`.                                                                                                                 |
| Verified     | probe (raw signed product in `onDragMove`, field `-107`, handles crossed), 2026-11-30                                                                                 |
| Status       | tested                                                                                                                                                                |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/layers.spec.ts` — "RISK-app-pyr-49 resizing > pins the edge at
  0 when a width handle is dragged past the centre"

### RISK-app-pyr-24 — An alpha edit is not written to the layer or is lost on reload

| Field        | Value                                                                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                                 |
| Failure      | Editing alpha updates the picker but not the model's `opacity` — a gradient layer's alpha is dropped on commit, a solid layer's alpha never reaches `fill-opacity`, or the value is lost on the URL reload — so the picker and the canvas disagree.                    |
| Impact       | 3 (Moderate): The layer stays opaque when the user asked for translucency; the user notices and can re-pick the alpha.                                                                                                                                                 |
| Likelihood   | 3 (Possible): the alpha row is the only opacity control and every layer reaches it.                                                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-app-pyr-05`                                                                                                                                                                                                                                                       |
| Red if       | A solid or gradient layer's alpha change leaves `fill-opacity` at 1, or loses it on reload.                                                                                                                                                                            |
| Mutation     | Drop the `shape.opacity = clampOpacity(alpha, host.defaultOpacity)` write in `packages/ui/src/fill-controls.ts:280` (the solid and gradient halves share it). Second: guard that write with an `!isGradient` condition, so only a gradient layer's opacity is dropped. |
| Verified     | read, 2026-12-11; the gradient half was probed (`!isGradient` guard, red `0.4` → `1`), 2026-11-30                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                 |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/opacity.spec.ts` — "RISK-app-pyr-24 layer opacity > makes the
  layer translucent"
- gui — `apps/test-pyramid/tests/e2e/opacity.spec.ts` — "RISK-app-pyr-24 layer opacity > travels in
  the URL and comes back on reload"
- gui — `apps/test-pyramid/tests/e2e/opacity.spec.ts` — "RISK-app-pyr-24 layer opacity > a gradient
  layer keeps the alpha it is given"

### RISK-app-pyr-25 — Applying a preset reuses the static `PRESETS` object

| Field        | Value                                                                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                       |
| Failure      | The preset picker inserts `PRESETS[index].data` instead of a clone, or `cloneModel` stops deep-copying the layer list, so the first edit mutates the shipped preset; applying it again returns the edited model for the rest of the session. |
| Impact       | 3 (Moderate): The preset is visibly wrong until reload; the user notices and can reload.                                                                                                                                                     |
| Likelihood   | 2 (Unlikely): needs apply, edit, then reapply.                                                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                       |
| Requirements | `REQ-app-pyr-02`                                                                                                                                                                                                                             |
| Red if       | Editing a layer after applying a preset changes what the next application of that preset paints.                                                                                                                                             |
| Mutation     | Replace `cloneModel(PRESETS[index].data)` with `PRESETS[index].data` in the picker. Second: make `cloneModel` copy `layers` by reference (`layers: source.layers`), so the first edit mutates the preset data.                               |
| Verified     | read, 2026-12-11; the picker half was probed (`PRESETS[index].data` without `cloneModel`, red `#123456` for `#e63946`), 2026-11-30                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                       |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-32 presets > reapplying a
  preset after an edit returns the shipped model"
- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "cloneModel > deep-copies layers and widths"
- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "cloneModel > deep-copies gradientColors"

### RISK-app-pyr-26 — The bottom `+` inserts above the layer or selects another one

| Field        | Value                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                     |
| Failure      | The handle's edge index is off by one, or the new index is not selected, so the layer appears on the wrong side of the selection.                                                                          |
| Impact       | 3 (Moderate): The layer lands in the wrong place; the user can drag it.                                                                                                                                    |
| Likelihood   | 2 (Unlikely): needs the bottom handle, which is half of the insert affordances.                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                     |
| Requirements | `REQ-app-pyr-03`                                                                                                                                                                                           |
| Red if       | The bottom insert handle inserts above the selected layer or leaves another layer selected.                                                                                                                |
| Mutation     | In `startInsertLayer` (`apps/test-pyramid/src/editor/pointer.ts:236`), pass `context.selected ?? edge` to `insertLayer` instead of the clicked `edge`, so the bottom handle inserts at the selected layer. |
| Verified     | read, 2026-12-22                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                     |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/layers.spec.ts` — "RISK-app-pyr-26 inserting > bottom insert
  handle inserts below and selects the new layer"

### RISK-app-pyr-27 — The export omits the attribution URL

| Field        | Value                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                           |
| Failure      | The download drops the caption text or its reserved band, so the exported file carries no builder URL while the canvas never showed one to miss. |
| Impact       | 3 (Moderate): The downloaded artifact is missing its credit; the user notices only on inspection and needs a fresh export.                       |
| Likelihood   | 2 (Unlikely): needs the export render to stop drawing the caption; nothing on the canvas shows it.                                               |
| Tier         | medium                                                                                                                                           |
| Requirements | `REQ-06`                                                                                                                                         |
| Red if       | A downloaded SVG carries no attribution URL.                                                                                                     |
| Mutation     | Make `appendAttribution` return early.                                                                                                           |
| Verified     | probe (`appendAttribution` early return, red match count 0), 2026-12-01                                                                          |
| Status       | tested                                                                                                                                           |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/downloads.spec.ts` — "RISK-app-pyr-18 downloads > downloads a
  standalone SVG with the style fonts embedded"

### RISK-app-pyr-29 — Sheet geometry leaves the style's layout bounds at extreme layer counts

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                  |
| Failure      | At one or twenty layers the layer height or the width unit leaves the style's bounds, so the drawing is clipped or its aspect drifts.                                   |
| Impact       | 3 (Moderate): Every layer is drawn wrong until the model or style changes.                                                                                              |
| Likelihood   | 2 (Unlikely): the default five-layer baselines do not exercise the 1- and 20-layer ends.                                                                                |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-app-pyr-03`, `REQ-app-pyr-08`                                                                                                                                      |
| Red if       | A one- or twenty-layer model draws a layer height outside the style's min/max, or a width unit above the style's base or not shrunk for few layers.                     |
| Mutation     | Make `layerHeightFor` return the raw `heightAnchor / count` without the min/max clamp (reds both the height and the unit case, since `unitFor` reads `layerHeightFor`). |
| Verified     | read, 2026-12-11                                                                                                                                                        |
| Status       | tested                                                                                                                                                                  |

**Tests**

- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "geometry > clamps the layer height to the
  style bounds"
- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "geometry > caps the width unit at the
  style base and shrinks it for few layers"

### RISK-app-pyr-30 — A custom colour loses to the style's palette, or the palette loses to a stored colour

| Field        | Value                                                                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                             |
| Failure      | The renderer lets the style's palette or cycle override a layer's hand-picked colour, so the layer paints the style's colour instead of `colorCustom`; or the renderer paints a palette style's layer in its stored colour instead of the palette. |
| Impact       | 3 (Moderate): The layer is visibly wrong; the user can re-pick the colour.                                                                                                                                                                         |
| Likelihood   | 3 (Possible): every style and fill combination passes through this resolution.                                                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                                             |
| Requirements | `REQ-app-pyr-05`                                                                                                                                                                                                                                   |
| Red if       | A layer with `colorCustom` paints the palette colour in a palette style. Or a palette style paints a layer without `colorCustom` in its stored colour instead of the palette.                                                                      |
| Mutation     | Make `fillForShape` ignore `colorCustom`. Second: in `fillForShape` (`@repo/styles`), return the shape's own colour before the style palette, so a stored colour beats the palette unconditionally.                                                |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                                             |

**Tests**

- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "fill resolution > lets a custom colour
  beat the palette and every override"
- gui — `apps/test-pyramid/tests/e2e/fills.spec.ts` — "RISK-app-pyr-30 overrides > a custom colour
  paints the layer and becomes data"
- gui — `apps/test-pyramid/tests/e2e/theme-style.spec.ts` — "RISK-app-pyr-61 visual styles > bartosz
  paints its brand purple instead of the stored layer colour"

### RISK-app-pyr-31 — A fill parameter edit is not applied or saved

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Failure      | Editing a gradient stop or direction, a hatch scale, or a fill kind updates the picker but not the painted layer, or is lost on the URL reload.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Impact       | 3 (Moderate): The chosen look is visibly not what the layer keeps; the user re-edits it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Likelihood   | 2 (Unlikely): needs a gradient or pattern style and a parameter edit.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-app-pyr-05`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Red if       | A gradient stop or direction edit, a hatch scale edit, or a fill kind choice disappears from the canvas or the reloaded model.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| Mutation     | First: in `onInput` (`packages/ui/src/fill-controls.ts:294`), skip `stops[activeStop] = hex` while keeping `host.patch.stop(shape, activeStop, hex)`, so the stop colour is painted live but never saved. Second: skip `stopElement.setAttribute('stop-color', hex)` in `patch.stop` (`apps/test-pyramid/src/editor/toolbar.ts:272`), so the live stop keeps its old colour. Third: skip `target.gradientAngle = normalizeGradientAngle(angle)` in `setAngle` (`packages/ui/src/fill-controls.ts:237`). Fourth: skip `target.patternScale = clampPatternScale(scale)` in `setScale` (`packages/ui/src/fill-controls.ts:225`). Fifth: in `applyFillChoiceToShape` (`packages/styles/src/core/fill-options.ts:229`), skip `shape.fillPattern = choice.name`. |
| Verified     | read, 2026-12-31                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/fills.spec.ts` — "RISK-app-pyr-30 overrides > a gradient can be
  given more stops and a direction"
- gui — `apps/test-pyramid/tests/e2e/fills.spec.ts` — "RISK-app-pyr-30 overrides > a hatch scale
  changes the tile size and travels in the URL"
- gui — `apps/test-pyramid/tests/e2e/fills.spec.ts` — "RISK-app-pyr-30 overrides > a gradient keeps
  one swatch and is edited inside the popover"
- gui — `apps/test-pyramid/tests/e2e/fills.spec.ts` — "RISK-app-pyr-30 overrides > a fill tab always
  leaves its own kind applied"

### RISK-app-pyr-32 — A preset application leaves the previous layer count

| Field        | Value                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                  |
| Failure      | Picking a preset does not replace the model's layers and widths, so the editor keeps the previous count or silhouette.                                                                                  |
| Impact       | 3 (Moderate): The user starts from the wrong model; reapplying or reloading recovers it.                                                                                                                |
| Likelihood   | 3 (Possible): every preset application takes this path.                                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                  |
| Requirements | `REQ-app-pyr-02`                                                                                                                                                                                        |
| Red if       | Applying a preset leaves the previous layer count or widths.                                                                                                                                            |
| Mutation     | Remove the `m.layers = fresh.layers` assignment from the preset picker. Second: remove the `m.widths = fresh.widths` assignment from the preset picker (`apps/test-pyramid/src/editor/toolbar.ts:126`). |
| Verified     | read, 2026-12-10                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                  |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-32 presets > applies \"Empty\"
  and resets the select"
- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-32 presets > applying
  \"Empty\" replaces the previous widths"

### RISK-app-pyr-33 — Delete or Backspace removes no layer

| Field        | Value                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                          |
| Failure      | Pressing `Delete`/`Backspace`, or the toolbar Delete, leaves the layer count unchanged so the selected layer cannot be removed. |
| Impact       | 3 (Moderate): Layer editing is blocked; the user can reload or edit the URL.                                                    |
| Likelihood   | 3 (Possible): every layer deletion uses one of these two paths.                                                                 |
| Tier         | medium                                                                                                                          |
| Requirements | `REQ-app-pyr-03`                                                                                                                |
| Red if       | Delete or Backspace does not remove the selected layer.                                                                         |
| Mutation     | Make `didDeleteSelected` return `false` without calling `removeLayer`.                                                          |
| Verified     | read, 2026-11-30                                                                                                                |
| Status       | tested                                                                                                                          |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-33 history shortcuts > Delete
  and Backspace remove the selected layer"
- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-07 layer tools > moves the
  selected layer and deletes it"

### RISK-app-pyr-34 — The last remaining layer can be removed

| Field        | Value                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                       |
| Failure      | At one layer, `Delete` or the toolbar button removes it, leaving a zero-layer model that cannot render or pass `parseModel`. |
| Impact       | 3 (Moderate): The model is invalid and the URL round-trip drops it.                                                          |
| Likelihood   | 2 (Unlikely): needs the one-layer minimum and a delete press.                                                                |
| Tier         | medium                                                                                                                       |
| Requirements | `REQ-app-pyr-03`                                                                                                             |
| Red if       | The last remaining layer can be removed.                                                                                     |
| Mutation     | Remove the `MIN_LAYERS` guard from `removeLayer`. Second: make `canRemoveLayer` return `true` at the one-layer minimum.      |
| Verified     | read, 2026-12-10                                                                                                             |
| Status       | tested                                                                                                                       |

**Tests**

- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "layer mutations keep the silhouette
  invariant > refuses to remove the last remaining layer"
- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-07 layer tools > disables
  delete at the one-layer minimum"

### RISK-app-pyr-35 — A style's visual signature changes without a baseline move

| Field        | Value                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | visual                                                                                                                                                               |
| Failure      | A style's fills, label treatment, frame or sparkles change while the committed screenshot stays green, so the seven-style look drifts without the change being seen. |
| Impact       | 3 (Moderate): The exported and on-canvas identity of a style is visibly wrong.                                                                                       |
| Likelihood   | 2 (Unlikely): a style edit is a normal refactor target.                                                                                                              |
| Tier         | medium                                                                                                                                                               |
| Requirements | `REQ-app-pyr-06`                                                                                                                                                     |
| Red if       | A style's structural signature changes without its baseline moving.                                                                                                  |
| Mutation     | Change classic's label mode from `chip` to `bubble` without reseeding.                                                                                               |
| Verified     | read, 2026-11-30                                                                                                                                                     |
| Status       | tested                                                                                                                                                               |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/visual.spec.ts` — "style classic in light and dark"
- unit — `apps/test-pyramid/tests/unit/styles.test.ts` — "style \"classic\" structure > keeps its
  fill, label and frame signature"

### RISK-app-pyr-36 — A committed inline edit is not written to the model or URL, or a multi-line value paints as one line

| Field        | Value                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                               |
| Failure      | `Enter`/`Ctrl`+`Enter` closes the editor but the label, title or notes keep the old value, or the URL is not updated, so a reload loses the edit. An explicit newline that paints as a single line mangles the stored text on canvas and in exports. |
| Impact       | 3 (Moderate): The edit is visibly lost or the share link is stale; the user retypes it.                                                                                                                                                              |
| Likelihood   | 3 (Possible): every inline commit takes this path.                                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                               |
| Requirements | `REQ-app-pyr-04`                                                                                                                                                                                                                                     |
| Red if       | A committed inline edit leaves the old text in the model or omits it from the URL. Or a multi-line value paints as a single line.                                                                                                                    |
| Mutation     | Make the inline editor's `finish(true)` skip `field.write(value)`. Second: in `wrapToWidth` (`@repo/svg`), return the input unsplit, so explicit newlines collapse into one line.                                                                    |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                               |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/inline-edit.spec.ts` — "RISK-app-pyr-10 inline editing >
  commits on Enter and updates the URL"
- gui — `apps/test-pyramid/tests/e2e/inline-edit.spec.ts` — "RISK-app-pyr-10 inline editing > a
  multi-line value renders one text line per line"

### RISK-app-pyr-37 — A live picker edit rebuilds the toolbar and destroys the open popover

| Field        | Value                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                  |
| Failure      | A colour or stop keystroke runs the full toolbar render, deleting the picker's trigger and its popover, so the edit cannot be finished. |
| Impact       | 3 (Moderate): The user reopens the picker and loses the in-progress value.                                                              |
| Likelihood   | 3 (Possible): a live picker edit is a normal but uncommon sequence.                                                                     |
| Tier         | medium                                                                                                                                  |
| Requirements | `REQ-app-pyr-05`                                                                                                                        |
| Red if       | A live picker edit closes the popover or removes its trigger.                                                                           |
| Mutation     | Make the picker's `onInput` call `host.onCommit()` instead of the canvas-only repaint.                                                  |
| Verified     | read, 2026-11-30                                                                                                                        |
| Status       | tested                                                                                                                                  |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/color-picker.spec.ts` — "colour picker > a live edit does not
  rebuild the toolbar under the popover"

### RISK-app-pyr-38 — A drag rebuilds the canvas and drops the gesture

| Field        | Value                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                     |
| Failure      | A width or layer drag re-renders the SVG on every pointer move, detaching the handle or drag badge and losing the gesture. |
| Impact       | 2 (Minor): The drag stops mid-way; the user starts it again.                                                               |
| Likelihood   | 4 (Likely): every drag spans several pointer moves.                                                                        |
| Tier         | medium                                                                                                                     |
| Requirements | `REQ-app-pyr-03`                                                                                                           |
| Red if       | The SVG element or drag badge is replaced during a pointer move.                                                           |
| Mutation     | Make `onDragMove` call `render()` instead of `updateGeometryLive()`.                                                       |
| Verified     | read, 2026-11-30                                                                                                           |
| Status       | tested                                                                                                                     |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/layers.spec.ts` — "RISK-app-pyr-38 drag updates > updates the
  canvas in place instead of rebuilding it"

### RISK-app-pyr-39 — The width field's visible label does not name or focus its input

| Field        | Value                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                     |
| Failure      | "Top"/"Bottom" is not associated with the numeric input, so clicking it does not focus the field and the control has no accessible name. |
| Impact       | 2 (Minor): Keyboard and screen-reader users cannot identify the field; pointer users lose the shortcut.                                  |
| Likelihood   | 2 (Unlikely): needs the toolbar's selected-layer state.                                                                                  |
| Tier         | low                                                                                                                                      |
| Requirements | `REQ-app-pyr-02`, `REQ-07`                                                                                                               |
| Red if       | The visible width label does not focus its input or name it.                                                                             |
| Mutation     | Remove `label.htmlFor` from the width field.                                                                                             |
| Verified     | read, 2026-11-30                                                                                                                         |
| Status       | low_risk                                                                                                                                 |

**Tests**

### RISK-app-pyr-40 — The width field repaints only on commit, not on each keystroke

| Field        | Value                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                      |
| Failure      | The canvas does not follow the first key of a width edit; the geometry changes only when the field loses focus, so the WYSIWYG promise breaks while typing. |
| Impact       | 2 (Minor): The user cannot see the shape move until blur; an obvious workaround (Tab) exists.                                                               |
| Likelihood   | 4 (Likely): every width edit goes through the field.                                                                                                        |
| Tier         | medium                                                                                                                                                      |
| Requirements | `REQ-app-pyr-02`                                                                                                                                            |
| Red if       | Typing the first digit of a width edit does not move the painted outline.                                                                                   |
| Mutation     | Add `if (number.value.length < 2) return;` at the top of the `input` listener.                                                                              |
| Verified     | probe (length guard on the `input` listener, red unchanged `d`), 2026-12-01                                                                                 |
| Status       | tested                                                                                                                                                      |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-07 layer tools > the width
  field repaints for every keystroke, not only on commit"

### RISK-app-pyr-42 — A model wider than the column is clipped instead of scrolling

| Field        | Value                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                                                                                                                                                                                                 |
| Failure      | A model wider than `SHEET_WIDTH` is clamped to the canvas column, so part of the drawing cannot be reached or exported at its own width.                                                                                                                                                                                                               |
| Impact       | 3 (Moderate): Part of the drawing is unreachable; the user can edit the widths back.                                                                                                                                                                                                                                                                   |
| Likelihood   | 1 (Remote): only a hand-crafted or future out-of-range model exceeds the 1100 px column; every accepted link/edit clamps widths to 0–100 (`parse.ts:138`) and `unitFor` caps at 6 (`geometry.ts:27`).                                                                                                                                                  |
| Tier         | low                                                                                                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-app-pyr-08`                                                                                                                                                                                                                                                                                                                                       |
| Red if       | A model wider than the column is drawn at `SHEET_WIDTH` instead of its own width.                                                                                                                                                                                                                                                                      |
| Mutation     | Clamp the editing branch to `SHEET_WIDTH` instead of taking the model's wider content.                                                                                                                                                                                                                                                                 |
| Verified     | read, 2026-12-11; second clause retired 2026-12-10 — no reachable model exceeds the column: `parseWidths` clamps widths to 0–100 (`parse.ts:134`), `unitFor` caps at 6 (`geometry.ts:27`), presets are ≤ 100 (`presets.ts:107`, `:192`), and the card is exactly `SHEET_WIDTH` (`styles.css:13`); the unit case covers `layoutSheet`'s `Math.max` arm. |
| Status       | low_risk                                                                                                                                                                                                                                                                                                                                               |

**Tests**

- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "RISK-app-pyr-42 the canvas sheet width >
  keeps a model wider than the column at its own width (the card scrolls)" → remove

### RISK-app-pyr-43 — The fill picker offers or marks a fill the renderer does not apply

| Field        | Value                                                                                                                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                         |
| Failure      | The picker offers a kind the layer cannot paint, marks the wrong current kind, or omits a style's own gradient or an inherited hatch, so the user edits the wrong fill.                                                                                        |
| Impact       | 3 (Moderate): The layer is visibly wrong and the next edit starts from the wrong state.                                                                                                                                                                        |
| Likelihood   | 3 (Possible): every style and fill combination passes through the picker.                                                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                         |
| Requirements | `REQ-app-pyr-05`                                                                                                                                                                                                                                               |
| Red if       | The picker's current selection disagrees with the fill the renderer would apply. Or the picker omits a gradient the style ships.                                                                                                                               |
| Mutation     | Reorder the precedence in `fillSelectionFor` so a hatch loses to gradient stops. Second: in `fillChipsFor` (`packages/styles/src/core/fill-chips.ts:229`), drop `styleGradients` from `gradients`, so the Gradient tab never offers the style's own gradients. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                                                         |

**Tests**

- unit — `apps/test-pyramid/tests/unit/fill-options.test.ts` — "fillSelectionFor > reports the
  strongest override the renderer would apply"
- gui — `apps/test-pyramid/tests/e2e/fills.spec.ts` — "RISK-app-pyr-30 overrides > the gradient tab
  offers the style's own gradients"

### RISK-app-pyr-44 — A colour tint on a hatched layer flattens the hatch

| Field        | Value                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                       |
| Failure      | Picking a colour on a hatched layer replaces the pattern with a solid fill instead of recolouring the hatch. |
| Impact       | 3 (Moderate): The hatch is visibly lost; the user can re-pick the hatch.                                     |
| Likelihood   | 3 (Possible): a colour pick on a hatch is a normal but uncommon sequence.                                    |
| Tier         | medium                                                                                                       |
| Requirements | `REQ-app-pyr-05`                                                                                             |
| Red if       | A colour picked on a hatched layer leaves `fill` as a solid colour instead of the pattern.                   |
| Mutation     | Make the picker's `onInput` use the solid patch path for a layer whose fill is a pattern.                    |
| Verified     | read, 2026-11-30                                                                                             |
| Status       | tested                                                                                                       |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/fills.spec.ts` — "RISK-app-pyr-30 overrides > picking a colour
  on a hatched layer tints the hatch"

### RISK-app-pyr-47 — A shipped preset is not a valid model

| Field        | Value                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                               |
| Failure      | A preset's widths or layers no longer satisfy `parseModel`, so applying it breaks the editor or the URL round-trip. |
| Impact       | 3 (Moderate): Applying the preset is visibly broken; the user can pick another preset or reload.                    |
| Likelihood   | 2 (Unlikely): needs a preset-data edit.                                                                             |
| Tier         | medium                                                                                                              |
| Requirements | `REQ-app-pyr-02`                                                                                                    |
| Red if       | A shipped preset fails model validation or the URL round-trip.                                                      |
| Mutation     | Drop one width from a preset's `widths` array.                                                                      |
| Verified     | read, 2026-11-30                                                                                                    |
| Status       | tested                                                                                                              |

**Tests**

- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "presets > every preset is a valid model of
  the current version"

### RISK-app-pyr-48 — A valid `#p=` link loses part of the model

| Field        | Value                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                            |
| Failure      | A valid share link restores the layer labels and count but loses one or more of the title, descriptor, notes, colours or fill overrides, so the recipient edits a different model. |
| Impact       | 4 (Major): The shared model is wrong in a way the user notices on inspection; a fresh link or manual repair is needed.                                                             |
| Likelihood   | 3 (Possible): any shared link that carries an override reaches it.                                                                                                                 |
| Tier         | high                                                                                                                                                                               |
| Requirements | `REQ-app-pyr-01`                                                                                                                                                                   |
| Red if       | A valid `#p=` link comes back missing any field it carried.                                                                                                                        |
| Mutation     | Drop the `...shapeFillOverrides(fills)` spread from `buildLayer`.                                                                                                                  |
| Verified     | probe (`shapeFillOverrides` spread dropped, red fill fields; `notes: ''`, red `A helper robot`), 2026-12-01                                                                        |
| Status       | tested                                                                                                                                                                             |

**Tests**

- unit — `apps/test-pyramid/tests/unit/wire.test.ts` — "encodeModel / decodeModel > RISK-app-pyr-48
  round-trips every field, including the optional layer fields"
- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "parseModel > lowercases colours and keeps
  the optional fill overrides"

### RISK-app-pyr-49 — A width drag moves only one side of the edge

| Field        | Value                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                       |
| Failure      | Dragging a width handle moves one side of the edge or one handle while the other stays put, so the resize is not symmetric about the centre. |
| Impact       | 3 (Moderate): The handle chrome and the edge disagree; the user notices and can drag again.                                                  |
| Likelihood   | 3 (Possible): a width-handle drag is an ordinary but uncommon sequence.                                                                      |
| Tier         | medium                                                                                                                                       |
| Requirements | `REQ-app-pyr-03`                                                                                                                             |
| Red if       | Mid-drag, one handle moves while the other keeps its old `cx`.                                                                               |
| Mutation     | Make `updateGeometryLive` move only the right handle's `cx`.                                                                                 |
| Verified     | probe (one-sided `updateGeometryLive`, red left `312` → `312`), 2026-12-01                                                                   |
| Status       | tested                                                                                                                                       |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/layers.spec.ts` — "RISK-app-pyr-49 resizing > drags a width
  handle and resizes both sides about the centre"

### RISK-app-pyr-50 — Applying a preset keeps the previous layer selection

| Field        | Value                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                       |
| Failure      | A layer selected before a preset application stays selected when the new preset has enough layers, so the toolbar edits or deletes a layer in the new model. |
| Impact       | 3 (Moderate): The next layer action hits the wrong layer; undo recovers it.                                                                                  |
| Likelihood   | 3 (Possible): a preset switch with a selection is a normal but uncommon sequence.                                                                            |
| Tier         | medium                                                                                                                                                       |
| Requirements | `REQ-app-pyr-02`, `REQ-03`                                                                                                                                   |
| Red if       | Applying a same-size preset after selecting a layer leaves the outline and width fields in place.                                                            |
| Mutation     | Remove `context.selected = undefined` from the preset picker.                                                                                                |
| Verified     | probe (preset picker clear removed, red outline count 1), 2026-12-01                                                                                         |
| Status       | tested                                                                                                                                                       |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-32 presets > applying a preset
  clears the previous selection"

### RISK-app-pyr-51 — A layer's own gradient or hatch loses to the style cycle

| Field        | Value                                                                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                               |
| Failure      | A layer with its own gradient stops or an explicit hatch paints the style's cycle instead, so the layer's own fill override disappears.                                                                              |
| Impact       | 3 (Moderate): The layer is visibly wrong; the user can re-pick the fill.                                                                                                                                             |
| Likelihood   | 3 (Possible): a custom gradient or hatch on a style that ships its own cycle.                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                               |
| Requirements | `REQ-app-pyr-05`                                                                                                                                                                                                     |
| Red if       | A layer's own gradient stops or hatch lose to the style's inherited cycle.                                                                                                                                           |
| Mutation     | Make `gradientForShape` ignore the layer's `gradientColors` when the style has a cycle. Second: on a hatch style, make `gradientForShape` paint the style's inherited hatch instead of the layer's `gradientColors`. |
| Verified     | read, 2026-12-10                                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                               |

**Tests**

- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "fill resolution > prefers a custom
  gradient to the style cycle"
- gui — `apps/test-pyramid/tests/e2e/fills.spec.ts` — "RISK-app-pyr-30 overrides > gradients work in
  a hatch style too"

### RISK-app-pyr-52 — The dark export colour mode never reaches the downloaded file

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                          |
| Failure      | The dark-colour-mode choice in an export dialog changes the checkbox but not the produced file, so a user who asked for a dark export receives the light sheet. |
| Impact       | 3 (Moderate): The wrong output is noticed on inspection; a fresh export is needed.                                                                              |
| Likelihood   | 2 (Unlikely): needs the option to be chosen and the request to be dropped between the dialog and the render.                                                    |
| Tier         | medium                                                                                                                                                          |
| Requirements | `REQ-06`                                                                                                                                                        |
| Red if       | A downloaded file produced with the dark option checked is identical to the light one.                                                                          |
| Mutation     | Pass `isDark: false` unconditionally from `exportSheet.render`.                                                                                                 |
| Verified     | read, 2026-12-02                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/downloads.spec.ts` — "RISK-app-pyr-18 downloads > the
  downloaded file honours the colour mode"

### RISK-app-pyr-53 — The transparent-background option never reaches the downloaded file

| Field        | Value                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                              |
| Failure      | The transparent-background choice in an export dialog changes the checkbox but not the produced file, so a user who asked for a transparent export receives the style's background. |
| Impact       | 3 (Moderate): The wrong output is noticed on inspection; a fresh export is needed.                                                                                                  |
| Likelihood   | 2 (Unlikely): needs the option to be chosen and the request to be dropped between the dialog and the render.                                                                        |
| Tier         | medium                                                                                                                                                                              |
| Requirements | `REQ-06`                                                                                                                                                                            |
| Red if       | A downloaded file produced with the transparent option checked still paints the style's background.                                                                                 |
| Mutation     | Pass `isTransparentBackground: false` unconditionally from `exportSheet.render`.                                                                                                    |
| Verified     | read, 2026-12-02                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                              |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/downloads.spec.ts` — "RISK-app-pyr-18 downloads > the
  downloaded file honours the transparent background"

### RISK-app-pyr-54 — The canvas loses its image role or accessible name

| Field        | Value                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                         |
| Failure      | The rendered sheet loses its `role="img"` or its accessible name, so a screen reader announces nothing (or the wrong thing) for the drawing. |
| Impact       | 3 (Moderate): The sheet is unreachable without a pointer; a code fix is needed, and reloading does not recover.                              |
| Likelihood   | 2 (Unlikely): Only a render or markup edit reaches it; the role and name ship today.                                                         |
| Tier         | medium                                                                                                                                       |
| Requirements | `REQ-07`                                                                                                                                     |
| Red if       | The canvas has no image role or accessible name.                                                                                             |
| Mutation     | Remove the canvas `aria-label` from `createSvgRoot` (`apps/test-pyramid/src/render/index.ts:52`).                                            |
| Verified     | probe (remove the canvas `aria-label`, red `Received: 0` on the named-image case), 2026-12-11                                                |
| Status       | tested                                                                                                                                       |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/accessibility.spec.ts` — "RISK-app-pyr-54 accessible names >
  exposes the canvas as a named image"

### RISK-app-pyr-55 — The canvas column stops matching the drawing width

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
| Verified     | read, 2026-12-03                                                                                                                          |
| Status       | tested                                                                                                                                    |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/shell.spec.ts` — "RISK-app-pyr-55 the canvas column matches the
  drawing width"
- unit — `apps/test-pyramid/tests/unit/column-width.test.ts` — "RISK-app-pyr-55 the canvas column
  width"

### RISK-app-pyr-56 — A stored export option record loses an option at the app boundary

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                                                                                                                                                                                  |
| Failure      | A stored export option record loses an option id or a legacy field when the app validator, download and reopen run, so a choice the user made is silently reset.                                                                                                                                                                                                                         |
| Impact       | 3 (Moderate): The next dialog shows the wrong options; reopening and re-picking recovers.                                                                                                                                                                                                                                                                                                |
| Likelihood   | 2 (Unlikely): Needs a stored option record and a download/reopen; every app boot reads it.                                                                                                                                                                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                   |
| Requirements | `REQ-pkg-ui-15`                                                                                                                                                                                                                                                                                                                                                                          |
| Red if       | After a download and reopen, the stored option record no longer carries the option id or legacy field it was given.                                                                                                                                                                                                                                                                      |
| Mutation     | Make `optionValuesOr` return `undefined` in `packages/ui/src/sheet-export-panels.ts:77`, so the seeded `optionValues` record is dropped. Second: in the PNG validate (`packages/ui/src/sheet-export-panels.ts:253`), pass `fallback.shouldIncludeTitle` instead of `shouldIncludeOption(stored.shouldIncludeTitle, fallback.shouldIncludeTitle)`, so the stored legacy field is ignored. |
| Verified     | read, 2026-12-31                                                                                                                                                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/export-option-record.spec.ts` — "RISK-app-pyr-56 a stored
  option record survives the app validator, download and reopen"
- gui — `apps/test-pyramid/tests/e2e/export-option-record.spec.ts` — "RISK-app-pyr-56 a stored
  legacy option field survives the app validator, download and reopen"

### RISK-app-pyr-57 — An edit does not replace the URL or the copied share link

| Field        | Value                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                |
| Failure      | An edit repaints the model but not the URL, or a copied share link reproduces the pre-edit model, so the recipient opens a different pyramid.                                                                          |
| Impact       | 4 (Major): The share link is the save file; a stale link loses the edit for the recipient and needs a fresh copy.                                                                                                      |
| Likelihood   | 3 (Possible): Every edit goes through the URL write.                                                                                                                                                                   |
| Tier         | high                                                                                                                                                                                                                   |
| Requirements | `REQ-05`                                                                                                                                                                                                               |
| Red if       | After an edit the URL's `#p=` still carries the previous model, or a copied link reopens the previous model.                                                                                                           |
| Mutation     | In `packages/ui/src/builder-app.ts`, make `replaceModel`/`onCommit` call `editor.render()` instead of `render()`, so a preset edit repaints the canvas but never schedules the URL write (the boot write still lands). |
| Verified     | read, 2026-12-04                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                 |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/share-url.spec.ts` — "RISK-app-pyr-57 URL sharing > copies a
  link that reproduces the current pyramid"

### RISK-app-pyr-58 — Delete or a shortcut fires while typing or an export dialog is open

| Field        | Value                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                                                                     |
| Failure      | Delete/Backspace removes a layer or a shortcut fires while a field or an export dialog has focus, so the key lands on the wrong target.                                                                                                                                                                    |
| Impact       | 3 (Moderate): The author loses a selection or an edit; undo or re-editing recovers.                                                                                                                                                                                                                        |
| Likelihood   | 3 (Possible): Delete, Backspace and Ctrl+Z are ordinary editing keys.                                                                                                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-04`                                                                                                                                                                                                                                                                                                   |
| Red if       | While a field or the open export dialog has focus, Delete/Backspace removes a layer or a history shortcut steps the history.                                                                                                                                                                               |
| Mutation     | Remove both guard owners: the `isTyping` and `shortcutOptions.isModalOpen` early returns in `bindShortcuts` (`packages/ui/src/builder-app.ts:238`, `:249`) and `isTypingTarget` in `bindKeymap` (`packages/ui/src/keymap.ts:41`), so Delete/Backspace and shortcuts fire while typing or a dialog is open. |
| Verified     | read, 2026-12-15                                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                                     |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-58 guards > does nothing
  while typing in a field"
- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-58 guards > does nothing
  while an export dialog is open"

### RISK-app-pyr-59 — The history buttons or shortcuts do not reflect or step the history

| Field        | Value                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                        |
| Failure      | Undo/redo stay enabled at an end or do not step the history, so the author cannot reverse an edit and the buttons lie about what is available. The keyboard shortcuts can break the same way. |
| Impact       | 3 (Moderate): An edit cannot be reversed from the toolbar; reloading loses it.                                                                                                                |
| Likelihood   | 3 (Possible): Every commit updates the buttons.                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                        |
| Requirements | `REQ-03`                                                                                                                                                                                      |
| Red if       | After an edit undo is disabled, or at an end of the history a button stays enabled. Or the keyboard undo/redo shortcuts stop stepping the history.                                            |
| Mutation     | Make the history controls always disable undo and redo. Second: remove the Ctrl+Z / Ctrl+Y branches from `bindShortcuts` (`packages/ui/src/builder-app.ts:253-265`).                          |
| Verified     | read, 2026-12-11                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                        |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-59 history > undo and redo
  reflect availability"
- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-33 history shortcuts > Ctrl+Z
  undoes, Ctrl+Shift+Z and Ctrl+Y redo"

### RISK-app-pyr-60 — The theme toggle changes the chrome but not the sheet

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
| Verified     | read, 2026-12-11                                                                                                       |
| Status       | tested                                                                                                                 |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/theme-style.spec.ts` — "RISK-app-pyr-60 theme > toggles between
  light and dark"
- gui — `apps/test-pyramid/tests/e2e/theme-style.spec.ts` — "repaints the sheet ground with the
  theme"

### RISK-app-pyr-61 — The seven-style menu loses an id, its order, a swatch, or a chosen style does not apply

| Field        | Value                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                               |
| Failure      | The app registry drops a style id, reorders the menu or loses a swatch, so a stored `#s=` opens a different look or the menu marks the wrong entry. A chosen style that does not apply or does not write its `#s=` breaks the link. |
| Impact       | 3 (Moderate): A shared link or stored preference opens the wrong look; picking the intended style recovers.                                                                                                                         |
| Likelihood   | 2 (Unlikely): Only an edit to the app registry reaches it.                                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                              |
| Requirements | `REQ-02`                                                                                                                                                                                                                            |
| Red if       | The style menu ids or their order differ from the seven public ids, or a swatch is missing. Or a chosen style does not apply or does not write its `#s=`.                                                                           |
| Mutation     | Reverse the app style registry array in `src/styles/index.ts`. Second: make the style menu pick stop applying the style (`options.styles.apply(id, true)` in `packages/ui/src/builder-app.ts:160`).                                 |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                              |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/theme-style.spec.ts` — "RISK-app-pyr-61 visual styles > lists
  the seven styles in order and refreshes their swatches with the theme"
- unit — `apps/test-pyramid/tests/unit/styles.test.ts` — "style registry > exposes the seven styles
  in their documented order"
- gui — `apps/test-pyramid/tests/e2e/theme-style.spec.ts` — "RISK-app-pyr-61 visual styles > applies
  a style from the menu"
- gui — `apps/test-pyramid/tests/e2e/theme-style.spec.ts` — "RISK-app-pyr-61 visual styles > every
  style applies and keeps its structural signature"

### RISK-app-pyr-62 — A stored export setting is forgotten across a download or reopen

| Field        | Value                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                     |
| Failure      | The export dialog forgets a stored setting when it reads its settings record, so a choice the user made is silently reset and the next download carries the wrong options. |
| Impact       | 3 (Moderate): The wrong output is downloaded or the user re-picks every time; reopening and re-picking recovers.                                                           |
| Likelihood   | 2 (Unlikely): A settings-read edit reaches it.                                                                                                                             |
| Tier         | medium                                                                                                                                                                     |
| Requirements | `REQ-06`                                                                                                                                                                   |
| Red if       | A setting the user stored is reset to its default in a reopened dialog or download.                                                                                        |
| Mutation     | Return the `defaults()` fallback from `read()` in `packages/ui/src/settings.ts`, so the dialog forgets the stored choice.                                                  |
| Verified     | probe (make `read()` return `defaults()`, red the remembers case), 2026-12-11                                                                                              |
| Status       | tested                                                                                                                                                                     |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "RISK-app-pyr-62 PNG dialog > remembers the
  settings after a download, across reloads"

### RISK-app-pyr-64 — A parsed link keeps an out-of-range or fractional width

| Field        | Value                                                                                                                                                                |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                |
| Failure      | The parser stores a width outside 0–100 or a fractional width instead of clamping and rounding it, so a hand-edited or legacy link paints the pyramid off its sheet. |
| Impact       | 3 (Moderate): The silhouette is off the sheet and the editor keeps the invalid value; clearing the hash or reloading the default recovers.                           |
| Likelihood   | 2 (Unlikely): needs a hand-edited or legacy link outside the UI range.                                                                                               |
| Tier         | medium                                                                                                                                                               |
| Requirements | `REQ-app-pyr-01`                                                                                                                                                     |
| Red if       | A link carrying a width of 200 or a fractional width comes back unchanged instead of the bound or a whole number.                                                    |
| Mutation     | In `parseWidths` (`src/model/parse.ts`), push `rawWidth` instead of `clampWidth(rawWidth)`.                                                                          |
| Verified     | read, 2026-12-06                                                                                                                                                     |
| Status       | tested                                                                                                                                                               |

**Tests**

- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "parseModel > defaults absent text and
  clamps widths"
- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "parseModel > rounds fractional widths"

### RISK-app-pyr-65 — A layer insert grows the model past its maximum

| Field        | Value                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                             |
| Failure      | The insert operation adds a layer even at the twenty-layer maximum, so the model grows past its bound and no longer satisfies its own validation. |
| Impact       | 3 (Moderate): The model cannot round-trip through the URL and every later edit works on an invalid pyramid; reloading recovers.                   |
| Likelihood   | 2 (Unlikely): needs the insert affordance at the cap, which the editor hides.                                                                     |
| Tier         | medium                                                                                                                                            |
| Requirements | `REQ-app-pyr-03`                                                                                                                                  |
| Red if       | Inserting at twenty layers leaves twenty-one layers instead of no change.                                                                         |
| Mutation     | Remove the `model.layers.length >= MAX_LAYERS` early return from `insertLayer` (`src/model/layers.ts`).                                           |
| Verified     | read, 2026-12-06                                                                                                                                  |
| Status       | tested                                                                                                                                            |

**Tests**

- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "layer mutations keep the silhouette
  invariant > refuses to grow past the maximum layer count"

### RISK-app-pyr-66 — A layer move moves the silhouette with it

| Field        | Value                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                              |
| Failure      | Moving or reordering a layer moves the edge widths alongside the layer contents, so the pyramid's outline changes when only the contents should move.                                                                              |
| Impact       | 3 (Moderate): The drawing's outline shifts with the moved layer; undo or another move recovers it.                                                                                                                                 |
| Likelihood   | 3 (Possible): every move-up, move-down and drag-reorder takes this path.                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                             |
| Requirements | `REQ-app-pyr-03`                                                                                                                                                                                                                   |
| Red if       | Moving a layer changes an edge width instead of only swapping the layer contents. Or a drag reorder moves the silhouette with the layer.                                                                                           |
| Mutation     | In `moveLayer` (`src/model/layers.ts`), also swap `model.widths[index]` and `model.widths[target]` alongside the layers. Second: in `reorderLayer` (`src/model/layers.ts`), also swap `model.widths[from]` and `model.widths[to]`. |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                             |

**Tests**

- unit — `apps/test-pyramid/tests/unit/model.test.ts` — "layer mutations keep the silhouette
  invariant > swaps layer contents and leaves the silhouette untouched"
- gui — `apps/test-pyramid/tests/e2e/layers.spec.ts` — "RISK-app-pyr-09 reordering > drags a layer
  down without moving the silhouette"

### RISK-app-pyr-67 — The content-aware export offset does not move the drawing

| Field        | Value                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                            |
| Failure      | The renderer ignores the content-aware top offset an export passes, so the layer paths and the sheet layout disagree and the drawing sits at the editing offset.                  |
| Impact       | 3 (Moderate): The exported sheet has the drawing offset from its frame; a fresh export does not fix it.                                                                           |
| Likelihood   | 2 (Unlikely): only an export-path or geometry edit reaches it.                                                                                                                    |
| Tier         | medium                                                                                                                                                                            |
| Requirements | `REQ-app-pyr-08`                                                                                                                                                                  |
| Red if       | Passing an explicit top offset does not move an edge or a layer path.                                                                                                             |
| Mutation     | In `edgeGeometry` (`src/render/geometry.ts`), reassign `bandsTop` to `style.layout.padding + style.layout.titleSpace` at the top, so the explicit offset no longer moves an edge. |
| Verified     | read, 2026-12-06                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                            |

**Tests**

- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "geometry > honours an explicit bandsTop
  (the content-aware export offset)"
- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "layer paths > moves when bandsTop moves"

### RISK-app-pyr-68 — The title baseline drifts from its band share on a size change

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                        |
| Failure      | The title's baseline is placed from a fixed value instead of the band's ink-top share plus the role size, so a larger title overlaps its band or reopens a dead gap above it. |
| Impact       | 3 (Moderate): The title no longer sits consistently in its band across styles; a size change moves the wrong thing.                                                           |
| Likelihood   | 2 (Unlikely): only a title-role or baseline edit reaches it.                                                                                                                  |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-app-pyr-06`                                                                                                                                                              |
| Red if       | The title baseline is not the band's ink-top share plus the role's size, or a larger title leaves the baseline unmoved (the ink top drifts off its band share).               |
| Mutation     | Set `INK_ASCENT` (`src/render/layout.ts:19`) to `0`, so the size term drops out of `titleBaseline`.                                                                           |
| Verified     | read, 2026-12-06                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |

**Tests**

- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "geometry > keeps the title ink top at a
  fixed share of its band when the title size changes"

### RISK-app-pyr-69 — A palette style reads the wrong palette for its theme

| Field        | Value                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                 |
| Failure      | The positional palette is read from the light palette instead of the requested theme, so a palette-driven style paints the wrong colours in dark mode. |
| Impact       | 3 (Moderate): Every layer is visibly the wrong shade; reloading does not repair it until the palette lookup is fixed.                                  |
| Likelihood   | 2 (Unlikely): only a theme or palette edit reaches it.                                                                                                 |
| Tier         | medium                                                                                                                                                 |
| Requirements | `REQ-app-pyr-05`                                                                                                                                       |
| Red if       | A dark-mode palette style paints a layer in its light-mode colour.                                                                                     |
| Mutation     | In `paletteFor` (`src/render/fills.ts`), pass `false` for `isDark` so the light palette is always used.                                                |
| Verified     | read, 2026-12-06                                                                                                                                       |
| Status       | tested                                                                                                                                                 |

**Tests**

- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "fill resolution > uses the positional
  palette for palette styles"

### RISK-app-pyr-70 — A layer's own hatch is replaced by the style's hatch

| Field        | Value                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                  |
| Failure      | The renderer ignores a layer's own hatch and tint and paints the style's cycling hatch instead, so an explicit hatch choice disappears from the canvas. |
| Impact       | 3 (Moderate): The layer is visibly wrong; the user can re-pick the hatch.                                                                               |
| Likelihood   | 3 (Possible): an explicit hatch on a pattern style is an ordinary edit.                                                                                 |
| Tier         | medium                                                                                                                                                  |
| Requirements | `REQ-app-pyr-05`                                                                                                                                        |
| Red if       | A layer with its own hatch paints the style's hatch instead.                                                                                            |
| Mutation     | In `effectiveLayerPattern` (`src/render/fills.ts`), pass `{ ...layer, fillPattern: undefined, patternColor: undefined }` to `patternForShape`.          |
| Verified     | read, 2026-12-06                                                                                                                                        |
| Status       | tested                                                                                                                                                  |

**Tests**

- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "fill resolution > keeps a per-layer
  pattern choice and its tint"

### RISK-app-pyr-73 — The live alpha drag does not repaint until the commit

| Field        | Value                                                                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                           |
| Failure      | Dragging the alpha row on a solid-coloured layer updates the picker and the model through `onInput`, but the painted layer is not repainted until the drag commits, so the canvas shows the previous opacity for the whole drag. |
| Impact       | 2 (Minor): The canvas lags the picker during the drag and catches up when the drag releases; the committed model is correct.                                                                                                     |
| Likelihood   | 3 (Possible): the alpha row is the only opacity control and every solid layer reaches it.                                                                                                                                        |
| Tier         | low                                                                                                                                                                                                                              |
| Requirements | `REQ-app-pyr-05`                                                                                                                                                                                                                 |
| Red if       | An alpha drag on a solid layer leaves the painted layer at its old opacity until the commit.                                                                                                                                     |
| Mutation     | In `patch.opacity` (`src/editor/toolbar.ts`), skip the `fill?.setAttribute('fill-opacity', String(value))` write, keeping `value` referenced so the mutation is not a type error.                                                |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                 |
| Status       | low_risk                                                                                                                                                                                                                         |

**Tests**

### RISK-app-pyr-74 — An unreadable share payload throws instead of decoding to nothing

| Field        | Value                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                               |
| Failure      | A malformed `#p=` payload makes the decoder throw instead of yielding "no model", so the boot path can crash instead of opening the default pyramid with its warning. |
| Impact       | 3 (Moderate): A truncated or hand-edited link can break the page; clearing the hash recovers.                                                                         |
| Likelihood   | 2 (Unlikely): needs a malformed payload.                                                                                                                              |
| Tier         | medium                                                                                                                                                                |
| Requirements | `REQ-app-pyr-01`                                                                                                                                                      |
| Red if       | Decoding an unreadable payload throws instead of returning no model.                                                                                                  |
| Mutation     | Remove the `try`/`catch` from `decodeModel` (`src/model/wire.ts`), so a malformed payload throws out of the decoder.                                                  |
| Verified     | read, 2026-12-06                                                                                                                                                      |
| Status       | tested                                                                                                                                                                |

**Tests**

- unit — `apps/test-pyramid/tests/unit/wire.test.ts` — "encodeModel / decodeModel > returns
  undefined for anything it cannot decode"

### RISK-app-pyr-75 — An old uncompressed share link no longer opens

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                       |
| Failure      | The decoder drops the pre-compression fallback, so a share link written before the payload was compressed opens no model.                                                                                     |
| Impact       | 4 (Major): Every link shared before the format change stops opening; the recipient needs a fresh link.                                                                                                        |
| Likelihood   | 2 (Unlikely): only links written before the compression change reach it.                                                                                                                                      |
| Tier         | high                                                                                                                                                                                                          |
| Requirements | `REQ-app-pyr-01`                                                                                                                                                                                              |
| Red if       | A payload written in the older uncompressed encoding decodes to no model.                                                                                                                                     |
| Mutation     | In `decodeHashPayload` (`packages/builder/src/payload.ts`), remove the final `return JSON.parse(new TextDecoder().decode(decoded))` (`:94`) and keep the `catch`, so a legacy payload decodes to `undefined`. |
| Verified     | read, 2026-12-11                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                        |

**Tests**

- unit — `apps/test-pyramid/tests/unit/wire.test.ts` — "legacy (uncompressed) links > still decodes
  a link written before the payload was compressed"

### RISK-app-pyr-76 — An edge is off-centre or spaced off the layer height

| Field        | Value                                                                                                                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                           |
| Failure      | `edgeGeometry` centres an edge on its own width or spaces consecutive edges by anything but the layer height, so the pyramid's outline steps sideways or bunches instead of tapering evenly.                                                                                     |
| Impact       | 3 (Moderate): The drawing is visibly skewed or stepped; no edit recovers it, and a reload does not help.                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): only a geometry edit reaches it.                                                                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                           |
| Requirements | `REQ-app-pyr-03`, `REQ-app-pyr-06`                                                                                                                                                                                                                                               |
| Red if       | An edge's centre differs from the top edge's, or consecutive edges are not one layer height apart.                                                                                                                                                                               |
| Mutation     | In `edgeGeometry` (`src/render/geometry.ts`), add `half` to `centerX`, so every edge centres on its own width instead of the model's. Second: change `y: bandsTop + edgeIndex * layerHeight` to `y: bandsTop + edgeIndex * (layerHeight + 1)`, so consecutive edges drift apart. |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                                                           |

**Tests**

- unit — `apps/test-pyramid/tests/unit/render.test.ts` — "geometry > centres every edge and spaces
  them by the layer height"

### RISK-app-pyr-78 — The export dialog opens without its live preview

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                         |
| Failure      | The dialog's preview image never receives a `src`, so the user downloads blind and notices a wrong file only after the fact.                                                   |
| Impact       | 3 (Moderate): The wrong output is downloaded without a chance to check it; reopening and re-downloading recovers.                                                              |
| Likelihood   | 2 (Unlikely): only a preview-wiring edit reaches it; every open paints the preview today.                                                                                      |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-06`                                                                                                                                                                       |
| Red if       | A dialog opens with its preview hidden or without a blob URL.                                                                                                                  |
| Mutation     | In `createExportDialog` (`packages/ui/src/export-dialog.ts`), drop the preview refresh from `show()`, so the image keeps its `hidden` markup state and never receives a `src`. |
| Verified     | read, 2026-12-11                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "RISK-app-pyr-62 PNG dialog > opens with a
  preview, the default settings and a size hint"
- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "RISK-app-pyr-62 SVG dialog > opens with a
  preview and no raster-only fields"

### RISK-app-pyr-80 — A header control loses its accessible name

| Field        | Value                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                             |
| Failure      | A header control has no accessible name, so a screen-reader user cannot tell what the control does.                              |
| Impact       | 3 (Moderate): The shell is unreachable without a pointer; a code fix is needed, and reloading does not recover.                  |
| Likelihood   | 2 (Unlikely): Only a markup or chrome edit reaches it; the roles and names ship today.                                           |
| Tier         | medium                                                                                                                           |
| Requirements | `REQ-07`                                                                                                                         |
| Red if       | A header control exposes no accessible name.                                                                                     |
| Mutation     | Remove the `aria-label` from `#btn-theme` in `packages/ui/src/app-shell.html:72`, so the theme button loses its accessible name. |
| Verified     | read, 2026-12-15                                                                                                                 |
| Status       | tested                                                                                                                           |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/accessibility.spec.ts` — "RISK-app-pyr-54 accessible names >
  names every header control"

### RISK-app-pyr-81 — The High contrast style fails its AAA text check

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                             |
| Failure      | The High contrast style's text drops below its AAA 7:1 claim in a theme, so a low-vision reader cannot read the pair.                                            |
| Impact       | 3 (Moderate): low-vision readers cannot read the pair; switching style or theme recovers, but the shipped look is wrong.                                         |
| Likelihood   | 2 (Unlikely): only a palette or validator edit introduces it; every shipped style passes today.                                                                  |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-pkg-styles-07`                                                                                                                                              |
| Red if       | The High contrast style's text pairs read under 7:1 in either theme.                                                                                             |
| Mutation     | In `packages/styles/src/core/colors/contrast.ts`, set `canvas.light.title` (line 23) from `BLACK` to `WHITE`, the light background, so the title pair reads 1:1. |
| Verified     | read, 2026-12-15                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- unit — `apps/test-pyramid/tests/unit/validate.test.ts` — "style contrast claims > passes the High
  contrast style at AAA for text"

### RISK-app-pyr-82 — The preset or shape menu loses an entry or its order

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                     |
| Failure      | A shipped preset or shape drops out of its menu, or the order changes, so an author cannot apply the model they picked and a shared recipe no longer matches the toolbar. |
| Impact       | 3 (Moderate): The chosen preset or shape is unavailable; picking another recovers.                                                                                        |
| Likelihood   | 2 (Unlikely): only a registry edit reaches it; all six presets and eight shapes ship today.                                                                               |
| Tier         | medium                                                                                                                                                                    |
| Requirements | `REQ-app-pyr-02`                                                                                                                                                          |
| Red if       | The preset menu omits a preset or changes its order, or the shape menu omits a shape or changes its order.                                                                |
| Mutation     | Drop one entry from `PRESETS` (`apps/test-pyramid/src/model/presets.ts`). Second: drop one entry from `SHAPES` (`apps/test-pyramid/src/model/shapes.ts`).                 |
| Verified     | read, 2026-12-11                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-32 presets > applies \"Empty\"
  and resets the select"
- gui — `apps/test-pyramid/tests/e2e/toolbar.spec.ts` — "RISK-app-pyr-06 shapes > lists every shape,
  resets the select, and rewrites the edges"

### RISK-app-pyr-83 — The fill picker refuses a kind or previews a colour the renderer does not paint

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Failure      | The picker refuses a fill kind the layer could paint, or its preview shows a colour the painted hatch does not get, so the user picks against a lie or cannot author what the style allows.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Impact       | 3 (Moderate): The layer is visibly wrong and the next edit starts from the wrong state; re-picking recovers.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| Likelihood   | 3 (Possible): a fill choice on a restricted style is a normal but uncommon sequence.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-app-pyr-05`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Red if       | A style that ships no gradients refuses the custom gradient, or the picker's shown colour disagrees with the hatch it paints.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Mutation     | First: in `fillOptionsFor` (`packages/styles/src/core/fill-options.ts:87`), push `grad:custom` only when `fills.mode === 'gradient'`, so a style that ships no gradients offers no custom gradient. Second: in `fillForTab` (`packages/ui/src/color-picker/fill-kind.ts:40`), return `undefined` when the style ships no gradients, so the Gradient tab refuses classic. Third: in `fillBridge.choose` (`packages/ui/src/color-picker/fill-bridge.ts:191`), pass `state.stopColours.at(1) ?? dependencies.currentHex()` as the colour, so the Pattern tab seeds from a different stop than the picker showed. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/fills.spec.ts` — "RISK-app-pyr-30 overrides > a style that
  ships no gradients can still be given one"
- gui — `apps/test-pyramid/tests/e2e/fills.spec.ts` — "RISK-app-pyr-30 overrides > a hatch paints
  the colour the picker showed"
- unit — `apps/test-pyramid/tests/unit/fill-options.test.ts` — "fillOptionsFor > offers a custom
  gradient even in a style that ships none"

### RISK-app-pyr-84 — A PNG export comes out at a size other than the one requested or promised

| Field        | Value                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                        |
| Failure      | The exported PNG's raster size ignores the width the user typed or the size hint the dialog showed, so the downloaded file is the wrong size. |
| Impact       | 3 (Moderate): The wrong output is noticed on inspection; a fresh export is needed.                                                            |
| Likelihood   | 2 (Unlikely): only an export-wiring edit reaches it; the width flows through today.                                                           |
| Tier         | medium                                                                                                                                        |
| Requirements | `REQ-06`                                                                                                                                      |
| Red if       | The produced PNG's width differs from the requested width or from the dialog's size hint.                                                     |
| Mutation     | In `apps/test-pyramid/src/builder.ts`'s `exportSheet.render`, return a fixed `width` (e.g. 1500) instead of the sheet's own.                  |
| Verified     | read, 2026-12-11                                                                                                                              |
| Status       | tested                                                                                                                                        |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/downloads.spec.ts` — "RISK-app-pyr-18 downloads > downloads a
  PNG at the requested width"
- gui — `apps/test-pyramid/tests/e2e/downloads.spec.ts` — "RISK-app-pyr-18 downloads > the size hint
  matches the produced PNG at a high width"

### RISK-app-pyr-85 — Escape clears the selection before closing the open menu

| Field        | Value                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                                             |
| Failure      | Escape closes the selection before the open menu, so pressing Escape to dismiss the style or share menu deletes the author's selected layer.                                                                       |
| Impact       | 3 (Moderate): The author loses a selection or an edit; undo or re-editing recovers.                                                                                                                                |
| Likelihood   | 3 (Possible): Escape and Backspace are ordinary editing keys.                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                             |
| Requirements | `REQ-04`                                                                                                                                                                                                           |
| Red if       | Escape with the style or share menu open clears the selection before it closes the menu.                                                                                                                           |
| Mutation     | In `handleEscape` (`packages/ui/src/builder-app.ts:228`), call `editor.clearSelection()` before `closeMenus()` instead of only when no menu was open, so Escape clears the selection before closing the open menu. |
| Verified     | read, 2026-12-15                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                             |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-58 Escape precedence > closes
  the style menu, then the share menu, then the selection"

### RISK-app-pyr-86 — A disclosure button loses its link to a named popup

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                             |
| Failure      | A disclosure button loses its `aria-controls` link to its popup or its popup loses its accessible name, so a screen-reader user cannot tell which menu it opens. |
| Impact       | 3 (Moderate): The shell is unreachable without a pointer; a code fix is needed, and reloading does not recover.                                                  |
| Likelihood   | 2 (Unlikely): Only a markup or chrome edit reaches it; the roles and names ship today.                                                                           |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-07`                                                                                                                                                         |
| Red if       | A disclosure button does not name its popup or its popup has no accessible name.                                                                                 |
| Mutation     | Remove `aria-controls` from `#btn-style` in `packages/ui/src/app-shell.html:59`, so the disclosure button no longer links its popup.                             |
| Verified     | read, 2026-12-15                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/accessibility.spec.ts` — "RISK-app-pyr-54 accessible names >
  links each disclosure button to a named popup"

### RISK-app-pyr-87 — A dialog loses its accessible name or labelled fields

| Field        | Value                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | a11y                                                                                                                                                         |
| Failure      | A dialog has no accessible name or its width and file-name fields are not labelled, so a screen-reader user cannot tell what the dialog is or what to enter. |
| Impact       | 3 (Moderate): The shell is unreachable without a pointer; a code fix is needed, and reloading does not recover.                                              |
| Likelihood   | 2 (Unlikely): Only a markup or chrome edit reaches it; the roles and names ship today.                                                                       |
| Tier         | medium                                                                                                                                                       |
| Requirements | `REQ-07`                                                                                                                                                     |
| Red if       | A dialog has no accessible name or a field in it has no label.                                                                                               |
| Mutation     | Remove `aria-labelledby` from `#png-dialog` in `packages/ui/src/app-shell.html:127`, so the export dialog loses its accessible name.                         |
| Verified     | read, 2026-12-15                                                                                                                                             |
| Status       | tested                                                                                                                                                       |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/accessibility.spec.ts` — "RISK-app-pyr-54 accessible names >
  gives dialogs an accessible name and labelled fields"

### RISK-app-pyr-88 — Tab lands keyboard focus on a non-interactive element

| Field        | Value                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                    |
| Failure      | The first Tab stop is not a real interactive element, so a keyboard user cannot operate the shell from the start.                                       |
| Impact       | 3 (Moderate): The shell is unreachable without a pointer; a code fix is needed, and reloading does not recover.                                         |
| Likelihood   | 2 (Unlikely): Only a markup or chrome edit reaches it; the roles and names ship today.                                                                  |
| Tier         | medium                                                                                                                                                  |
| Requirements | `REQ-07`                                                                                                                                                |
| Red if       | Tab lands on a non-interactive element rather than a link or control.                                                                                   |
| Mutation     | In `packages/ui/src/app-shell.html`, replace the `.app-back` link (lines 13–29) with a `<span tabindex="0">`, so the first Tab stop is non-interactive. |
| Verified     | read, 2026-12-15                                                                                                                                        |
| Status       | tested                                                                                                                                                  |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/accessibility.spec.ts` — "RISK-app-pyr-54 keyboard and focus >
  puts keyboard focus on a real interactive element"

### RISK-app-pyr-89 — A header control measures under 24 px in a dimension

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                               |
| Failure      | A header control shrinks below the 24 px target size in width or height, so a pointer or touch user cannot reliably hit it.                        |
| Impact       | 3 (Moderate): The shell is unreachable without a pointer; a code fix is needed, and reloading does not recover.                                    |
| Likelihood   | 2 (Unlikely): Only a markup or chrome edit reaches it; the roles and names ship today.                                                             |
| Tier         | medium                                                                                                                                             |
| Requirements | `REQ-07`                                                                                                                                           |
| Red if       | A header control measures under 24 px in either dimension.                                                                                         |
| Mutation     | Set the `button` rule's padding to `0` in `packages/styles/src/chrome/base.css:115`, so a header control measures under 24 px in width and height. |
| Verified     | read, 2026-12-15                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/accessibility.spec.ts` — "RISK-app-pyr-54 keyboard and focus >
  keeps the header controls at least 24px in both dimensions"

### RISK-app-pyr-90 — Chrome text or the dialog px unit falls under 4.5:1

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                     |
| Failure      | The chrome text or the dialog's `px` unit drops below 4.5:1 against its ground in either theme, so low-vision readers cannot read the field.             |
| Impact       | 3 (Moderate): The shell is unreachable without a pointer; a code fix is needed, and reloading does not recover.                                          |
| Likelihood   | 2 (Unlikely): Only a markup or chrome edit reaches it; the roles and names ship today.                                                                   |
| Tier         | medium                                                                                                                                                   |
| Requirements | `REQ-07`                                                                                                                                                 |
| Red if       | The chrome text or the dialog px unit reads under 4.5:1 in either theme.                                                                                 |
| Mutation     | Set `.field-unit`'s `color` to `var(--background)` in `packages/styles/src/chrome/base.css:377`, so the px unit is drawn in the control's ground colour. |
| Verified     | read, 2026-12-15                                                                                                                                         |
| Status       | tested                                                                                                                                                   |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/accessibility.spec.ts` — "RISK-app-pyr-54 contrast and house
  rules > keeps chrome text and the dialog px unit at 4.5:1 in both themes"

### RISK-app-pyr-91 — An asynchronous status message is not announced

| Field        | Value                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                      |
| Failure      | The warning banner loses its `role="alert"`, so an asynchronous status message is not announced to a screen-reader user.  |
| Impact       | 3 (Moderate): The shell is unreachable without a pointer; a code fix is needed, and reloading does not recover.           |
| Likelihood   | 2 (Unlikely): Only a markup or chrome edit reaches it; the roles and names ship today.                                    |
| Tier         | medium                                                                                                                    |
| Requirements | `REQ-07`                                                                                                                  |
| Red if       | The warning banner has no alert role.                                                                                     |
| Mutation     | Remove `role="alert"` from `#warning` in `packages/ui/src/app-shell.html:99`, so the status banner is no longer an alert. |
| Verified     | read, 2026-12-15                                                                                                          |
| Status       | tested                                                                                                                    |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/accessibility.spec.ts` — "RISK-app-pyr-54 known gaps >
  announces asynchronous status messages"

### RISK-app-pyr-92 — An outlined style loses its drawn-boundary exemption

| Field        | Value                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                           |
| Failure      | An outlined style stops being exempt from the fill-vs-ground check and reports issues for fills whose boundary is drawn, so a valid style is rejected.                                         |
| Impact       | 3 (Moderate): low-vision readers cannot read the pair; switching style or theme recovers, but the shipped look is wrong.                                                                       |
| Likelihood   | 2 (Unlikely): only a palette or validator edit introduces it; every shipped style passes today.                                                                                                |
| Tier         | medium                                                                                                                                                                                         |
| Requirements | `REQ-pkg-styles-07`                                                                                                                                                                            |
| Red if       | `validateStyle` reports an issue for an outlined style whose boundaries are drawn.                                                                                                             |
| Mutation     | In `fillList` (`apps/test-pyramid/src/vocabulary.ts:119`), drop the `hasUnoutlinedSolidFills(style.stroke.layerOutline, style.fills.mode)` check so outlined styles are validated against 3:1. |
| Verified     | read, 2026-12-15                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                         |

**Tests**

- unit — `apps/test-pyramid/tests/unit/validate.test.ts` — "style contrast claims > exempts styles
  whose layer boundaries are drawn rather than filled"

### RISK-app-pyr-93 — A shipped palette drops below its contrast claim

| Field        | Value                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                        |
| Failure      | A shipped palette colour drops below its claim against the ground while the validator stays silent, so the style paints an unreadable band.                 |
| Impact       | 3 (Moderate): low-vision readers cannot read the pair; switching style or theme recovers, but the shipped look is wrong.                                    |
| Likelihood   | 2 (Unlikely): only a palette or validator edit introduces it; every shipped style passes today.                                                             |
| Tier         | medium                                                                                                                                                      |
| Requirements | `REQ-pkg-styles-07`                                                                                                                                         |
| Red if       | A shipped palette colour reads under 3:1 against its ground.                                                                                                |
| Mutation     | In `packages/styles/src/core/colors/bartosz.ts`'s `fills.light`, set the first fill from `purple` to `WHITE`, so it matches the white ground and reads 1:1. |
| Verified     | read, 2026-12-15                                                                                                                                            |
| Status       | tested                                                                                                                                                      |

**Tests**

- unit — `apps/test-pyramid/tests/unit/validate.test.ts` — "style contrast claims > reports no
  issues for the current palettes"

### RISK-app-pyr-94 — validateAllStyles stops reporting every issue or fails a registered style

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Failure      | `validateAllStyles` omits an issue from a registered style or reports a false issue against a passing style, so a shipped contrast regression goes unnoticed or a valid style is rejected.                                                                                                                                                                                                                             |
| Impact       | 3 (Moderate): low-vision readers cannot read the pair; switching style or theme recovers, but the shipped look is wrong.                                                                                                                                                                                                                                                                                               |
| Likelihood   | 2 (Unlikely): only a palette or validator edit introduces it; every shipped style passes today.                                                                                                                                                                                                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-pkg-styles-07`                                                                                                                                                                                                                                                                                                                                                                                                    |
| Red if       | `validateAllStyles` returns an issue for a registered style, or misses one.                                                                                                                                                                                                                                                                                                                                            |
| Mutation     | In `createValidator`'s `validateAllStyles` (`packages/styles/src/core/validate.ts:130`), pass `strictText: true` for every registered style instead of only the strict one, so the AAA check reports issues against the other palettes. Second: make `validateAllStyles` return `[]` (`packages/styles/src/core/validate.ts:128`, `validateAllStyles: () => []`), so an issue in a registered style is never reported. |
| Verified     | read, 2026-12-31                                                                                                                                                                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `apps/test-pyramid/tests/unit/validate.test.ts` — "style contrast claims >
  validateAllStyles passes every registered style"
- unit — `apps/test-pyramid/tests/unit/validate.test.ts` — "style contrast claims >
  validateAllStyles reports a low-contrast fill in a registered style"
