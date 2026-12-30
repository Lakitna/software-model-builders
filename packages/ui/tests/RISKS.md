# Risks — ui (`ui`)

The shared chrome contract every builder composes: history, URL state, settings, gestures, the
inline editor, the colour picker, the export dialogs and the copy control. App editors and renderers
live in their app's ledger; this file owns the shared behaviour they all inherit.

Medium+ totals: 40 tested · 2 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk             | Tier   | Kind           | Status   |
| ---------------- | ------ | -------------- | -------- |
| `RISK-pkg-ui-01` | medium | storage        | tested   |
| `RISK-pkg-ui-02` | medium | export         | tested   |
| `RISK-pkg-ui-03` | medium | export         | tested   |
| `RISK-pkg-ui-04` | medium | storage        | tested   |
| `RISK-pkg-ui-05` | medium | storage        | tested   |
| `RISK-pkg-ui-06` | medium | render         | tested   |
| `RISK-pkg-ui-07` | high   | editor         | tested   |
| `RISK-pkg-ui-08` | medium | editor         | partial  |
| `RISK-pkg-ui-09` | medium | editor         | tested   |
| `RISK-pkg-ui-10` | medium | editor         | tested   |
| `RISK-pkg-ui-11` | medium | editor         | tested   |
| `RISK-pkg-ui-12` | low    | export         | low_risk |
| `RISK-pkg-ui-13` | low    | export         | low_risk |
| `RISK-pkg-ui-14` | medium | model          | tested   |
| `RISK-pkg-ui-15` | medium | model          | tested   |
| `RISK-pkg-ui-16` | low    | editor         | low_risk |
| `RISK-pkg-ui-17` | medium | export         | tested   |
| `RISK-pkg-ui-18` | medium | a11y           | tested   |
| `RISK-pkg-ui-19` | medium | render         | tested   |
| `RISK-pkg-ui-20` | high   | storage        | tested   |
| `RISK-pkg-ui-21` | medium | editor         | tested   |
| `RISK-pkg-ui-22` | medium | export         | tested   |
| `RISK-pkg-ui-23` | medium | storage        | tested   |
| `RISK-pkg-ui-24` | low    | export         | low_risk |
| `RISK-pkg-ui-25` | medium | editor         | tested   |
| `RISK-pkg-ui-26` | medium | test-integrity | tested   |
| `RISK-pkg-ui-27` | medium | storage        | tested   |
| `RISK-pkg-ui-28` | medium | editor         | tested   |
| `RISK-pkg-ui-29` | medium | editor         | tested   |
| `RISK-pkg-ui-30` | high   | storage        | tested   |
| `RISK-pkg-ui-31` | medium | render         | tested   |
| `RISK-pkg-ui-32` | medium | editor         | tested   |
| `RISK-pkg-ui-33` | medium | editor         | tested   |
| `RISK-pkg-ui-34` | medium | editor         | tested   |
| `RISK-pkg-ui-35` | medium | model          | tested   |
| `RISK-pkg-ui-36` | medium | export         | tested   |
| `RISK-pkg-ui-37` | high   | storage        | tested   |
| `RISK-pkg-ui-38` | low    | storage        | low_risk |
| `RISK-pkg-ui-39` | medium | storage        | tested   |
| `RISK-pkg-ui-40` | medium | editor         | tested   |
| `RISK-pkg-ui-41` | medium | model          | tested   |
| `RISK-pkg-ui-42` | medium | editor         | tested   |
| `RISK-pkg-ui-43` | medium | editor         | tested   |
| `RISK-pkg-ui-44` | medium | editor         | tested   |
| `RISK-pkg-ui-45` | medium | export         | partial  |
| `RISK-pkg-ui-46` | medium | export         | tested   |
| `RISK-pkg-ui-47` | low    | editor         | low_risk |
| `RISK-pkg-ui-48` | medium | editor         | tested   |

### RISK-pkg-ui-01 — A junk stored field replaces a valid one when the export dialog opens

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                   |
| Failure      | A junk stored field (a numeric file name, a foreign theme value) is handed back as live settings instead of its per-field default, so the dialog opens on garbage values. |
| Impact       | 3 (Moderate): the dialog shows a wrong file name or mode and the next download carries it; re-setting the field recovers.                                                 |
| Likelihood   | 2 (Unlikely): a corrupt record needs an interrupted write or a hand edit.                                                                                                 |
| Tier         | medium                                                                                                                                                                    |
| Requirements | `REQ-pkg-ui-02`                                                                                                                                                           |
| Red if       | A junk stored field replaces the fallback value for that field.                                                                                                           |
| Mutation     | In `validateExportSettings`, return `stored as Partial<ExportSettingsBase>` without the field guards.                                                                     |
| Verified     | read, 2026-12-11                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |

**Tests**

- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 validateExportSettings >
  replaces junk field by field, keeping the valid ones"

### RISK-pkg-ui-02 — The PNG size hint promises a size the raster does not deliver

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                                         |
| Failure      | `pngExportSize` reports the requested width instead of the size the capped scale actually produces, so the dialog promises a larger file than the download at the 10× ceiling. |
| Impact       | 3 (Moderate): the user notices the wrong dimensions on inspection; a fresh export at a smaller width recovers.                                                                 |
| Likelihood   | 2 (Unlikely): needs a narrow sheet and a target above the 10× cap.                                                                                                             |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-pkg-ui-03`                                                                                                                                                                |
| Red if       | A 100 px sheet asked for 8000 px reports 8000 wide instead of the capped 1000.                                                                                                 |
| Mutation     | Return `{ width: targetWidth, height: ... }` from `pngExportSize` instead of deriving both axes from the scale.                                                                |
| Verified     | read, 2026-12-01                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- unit — `packages/ui/tests/unit/png-size.test.ts` — "RISK-pkg-ui-02 pngExportSize > reports the
  capped size rather than the request"

### RISK-pkg-ui-03 — The export dialog grows when the preview lands

| Field        | Value                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                    |
| Failure      | `reservePreviewHeight` leaves the strip at its CSS minimum, so the preview's arrival grows a vertically centred dialog and moves Download/Cancel under the pointer; the click hits the backdrop and dismisses the dialog. |
| Impact       | 3 (Moderate): the export is silently lost; reopening and downloading again recovers.                                                                                                                                      |
| Likelihood   | 2 (Unlikely): a regression in the reservation; every dialog open goes through it.                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-ui-04`                                                                                                                                                                                                           |
| Red if       | The reserved height disagrees with the preview's rendered size, so the preview strip's or the Download button's bounding box changes after the preview image becomes visible.                                             |
| Mutation     | Make `reservePreviewHeight` return without setting `strip.style.minHeight`, so `keeps the dialog still while the preview arrives` reds.                                                                                   |
| Verified     | read, 2026-12-16                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                    |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` — "RISK-app-slr-28 export dialogs > keeps
  the dialog still while the preview arrives"

### RISK-pkg-ui-04 — An undecodable `#p=` is reported as absent

| Field        | Value                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                |
| Failure      | `createHashState.read` returns `isPresent: false` when the payload fails to decode, so the shell shows the default model with no warning instead of telling the user the link was bad. |
| Impact       | 3 (Moderate): the user believes the link loaded; the model on screen is not the one shared, and reloading or clearing the hash recovers.                                               |
| Likelihood   | 3 (Possible): any truncated or hand-edited share link reaches it.                                                                                                                      |
| Tier         | medium                                                                                                                                                                                 |
| Requirements | `REQ-pkg-ui-06`                                                                                                                                                                        |
| Red if       | An undecodable `#p=` reads as `{ isPresent: false, model: undefined }` instead of `{ isPresent: true, model: undefined }`.                                                             |
| Mutation     | In `read`, return `{ isPresent: false }` whenever `decodeModel` resolves `undefined`.                                                                                                  |
| Verified     | read, 2026-12-01                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                 |

**Tests**

- unit — `packages/ui/tests/unit/hash-state.test.ts` — "RISK-pkg-ui-04 createHashState read >
  reports an undecodable payload as present with no model"

### RISK-pkg-ui-05 — URL sync reports `current` while a newer write is in flight

| Field        | Value                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                               |
| Failure      | The pending counter reports `current` as soon as one write resolves even though a newer write is queued or running, so a copy-link or a spec reads a URL the app is about to replace. |
| Impact       | 3 (Moderate): a copied link omits the latest edit, or a deterministic wait passes on a stale hash; re-copying or waiting again recovers.                                              |
| Likelihood   | 2 (Unlikely): needs a second change to land while the first write is in flight.                                                                                                       |
| Tier         | medium                                                                                                                                                                                |
| Requirements | `REQ-pkg-ui-07`                                                                                                                                                                       |
| Red if       | `onPendingChange(false)` fires once a write resolves while a newer write is still scheduled or in flight.                                                                             |
| Mutation     | In `runWrite`'s `finally`, set `isPending = false` and report `false` regardless of `isScheduled` and `inFlight`.                                                                     |
| Verified     | read, 2026-12-01                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                |

**Tests**

- unit — `packages/ui/tests/unit/url-sync.test.ts` — "RISK-pkg-ui-05 createUrlSync pending signal >
  stays pending when a newer write is scheduled while one is in flight"

### RISK-pkg-ui-06 — A link's style loses to the stored preference

| Field        | Value                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                       |
| Failure      | `pickStyleId` prefers the stored style over the link's, so opening a shared `#s=` link shows the viewer's own style instead of the shared one for that load. |
| Impact       | 3 (Moderate): the wrong look opens; picking the style again recovers.                                                                                        |
| Likelihood   | 2 (Unlikely): needs a shared link plus a stored preference.                                                                                                  |
| Tier         | medium                                                                                                                                                       |
| Requirements | `REQ-pkg-ui-05`                                                                                                                                              |
| Red if       | A valid link style loses to the stored one.                                                                                                                  |
| Mutation     | In `pickStyleId`, return `storedId ?? linkStyleId ?? defaultId`.                                                                                             |
| Verified     | read, 2026-12-11                                                                                                                                             |
| Status       | tested                                                                                                                                                       |

**Tests**

- unit — `packages/ui/tests/unit/style-state.test.ts` — "RISK-pkg-ui-06 pickStyleId > prefers the
  link over the stored preference and the default"

### RISK-pkg-ui-07 — A rejected clipboard write looks like success

| Field        | Value                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                    |
| Failure      | `createShareMenu` shows `Copied!` when the clipboard write or the `prepare()` flush rejects, so a copy that failed looks exactly like one that succeeded. |
| Impact       | 4 (Major): the share link is the save file; a false-success copy loses the current model for the recipient, and a fresh copy after noticing recovers.     |
| Likelihood   | 2 (Unlikely): needs a clipboard rejection or a rate-limited `replaceState`.                                                                               |
| Tier         | high                                                                                                                                                      |
| Requirements | `REQ-pkg-ui-14`                                                                                                                                           |
| Red if       | A rejected clipboard write or a rejected `prepare()` reports `Copied!`.                                                                                   |
| Mutation     | In the `catch`, call `flashButton(copyButton, 'Copied!')` instead of `'Copy failed'`.                                                                     |
| Verified     | read, 2026-12-11                                                                                                                                          |
| Status       | tested                                                                                                                                                    |

**Tests**

- gui — `packages/ui/tests/e2e/chrome.spec.ts` — "RISK-pkg-ui-07 chrome > a rejected clipboard write
  reads as a failure, never as success"
- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — "reports a failed copy when the URL
  write rejects"

### RISK-pkg-ui-08 — The shell's shortcut dispatcher fires while a field is focused

| Field        | Value                                                                                                                                                                                        |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                       |
| Failure      | `bindShortcuts` omits its typing or modal check, so Ctrl+Z, Ctrl+Y, Delete or Escape reaches the model while the user is typing in a field or a dialog is open.                              |
| Impact       | 3 (Moderate): the selected object is deleted or nudged instead of the field being edited; undo recovers the model, but the typed text is lost.                                               |
| Likelihood   | 3 (Possible): every width field and every export dialog takes this path.                                                                                                                     |
| Tier         | medium                                                                                                                                                                                       |
| Requirements | `REQ-04`                                                                                                                                                                                     |
| Red if       | Ctrl+Z or Delete while a width field is focused, or Delete while a dialog is open, changes the model.                                                                                        |
| Mutation     | Remove both guard owners: the `isTyping` and `shortcutOptions.isModalOpen` early returns in `bindShortcuts` (`builder-app.ts`) and the `isTypingTarget` guard in `bindKeymap` (`keymap.ts`). |
| Verified     | read, 2026-12-30                                                                                                                                                                             |
| Status       | partial                                                                                                                                                                                      |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-58 guards > does nothing
  while typing in a field"
- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-58 guards > does nothing
  while an export dialog is open"

> The guard has two owners, so the entry's mutation removes both: deleting only the shell's early
> returns reds the typing case (undo re-renders the toolbar and drops focus) but leaves the dialog
> case green, because the dialog autofocuses `#png-filename` and the keymap's `isTypingTarget` still
> declines the key. The keymap's standalone contract is recorded as `RISK-pkg-ui-16`.

### RISK-pkg-ui-09 — Escape commits an inline edit instead of cancelling

| Field        | Value                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                            |
| Failure      | The inline editor treats `Escape` as a commit, so the value the user meant to discard is written. |
| Impact       | 3 (Moderate): the model takes an unwanted edit; undo recovers.                                    |
| Likelihood   | 3 (Possible): every Escape.                                                                       |
| Tier         | medium                                                                                            |
| Requirements | `REQ-pkg-ui-09`                                                                                   |
| Red if       | Escape writes the field.                                                                          |
| Mutation     | In `inline-text`'s keydown, call `finish(true)` for Escape instead of `finish(false)`.            |
| Verified     | read, 2026-12-11                                                                                  |
| Status       | tested                                                                                            |

**Tests**

- gui — `packages/ui/tests/e2e/inline-editor.spec.ts` — "RISK-pkg-ui-09 finishing an edit > Escape
  cancels: no write, and the app is asked to repaint"

### RISK-pkg-ui-10 — An outside press on an editable target commits the picker and destroys the editor it opens

| Field        | Value                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                          |
| Failure      | The picker's dismissal commits synchronously, so a press on an editable target both commits the colour and re-renders the canvas under the inline editor that the same press is opening; the editor anchors to a detached node. |
| Impact       | 3 (Moderate): the inline edit is lost; clicking again and re-picking recovers.                                                                                                                                                  |
| Likelihood   | 3 (Possible): every press from the picker onto a label or notes field.                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-ui-10`                                                                                                                                                                                                                 |
| Red if       | A press on an editable target fires `onChange`.                                                                                                                                                                                 |
| Mutation     | In `color-picker/index.ts`'s `dismiss`, call `options.onChange()` before the `isEditableTarget` early return instead of in the deferred `setTimeout`.                                                                           |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                          |

**Tests**

- gui — `packages/ui/tests/e2e/color-picker.spec.ts` — "RISK-pkg-ui-10 commits and dismissal > a
  press on an editable target closes it WITHOUT committing"

### RISK-pkg-ui-11 — Adding a stop stores a one-stop black list

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                           |
| Failure      | The Gradient tab seeds an Add from `target.gradientColors ?? []`, so the first press on a style-default shape stores a one-stop black list the row never showed. |
| Impact       | 3 (Moderate): the ramp does not deepen; re-picking the gradient recovers.                                                                                        |
| Likelihood   | 2 (Unlikely): needs the style-default path the regression came from; every Add on a gradient shape takes it.                                                     |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-pkg-ui-10`                                                                                                                                                  |
| Red if       | Adding a stop to a shape with no stored stops stores `['#000000']`.                                                                                              |
| Mutation     | Seed `addStop`'s base from `target.gradientColors ?? []` instead of the shown ramp.                                                                              |
| Verified     | read, 2026-12-11                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "RISK-pkg-ui-11 fill stop edits > never
  stores a placeholder black or a list outside the stop bounds when added twice"
- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "RISK-pkg-ui-11 fill stop edits > adds a
  stop to the ramp the row shows for a style-default shape"
- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "RISK-pkg-ui-11 fill stop edits > seeds
  the shown ramp for a one-stop list left by the bug"

### RISK-pkg-ui-12 — A typed file name keeps a path separator or loses its extension

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                           |
| Failure      | `normalizeFilename` leaves `\ / : * ? " < > \| ` in the name or appends a second extension, so the download is rejected by the OS or saved under the wrong type. |
| Impact       | 2 (Minor): the user renames the file or downloads again; no work is lost.                                                                                        |
| Likelihood   | 2 (Unlikely): needs a typed path character or a hand-typed extension.                                                                                            |
| Tier         | low                                                                                                                                                              |
| Requirements | `REQ-pkg-ui-08`                                                                                                                                                  |
| Red if       | `normalizeFilename('a/b\\c:d*e?f"g<h>i\|j', fallback, 'png')` keeps any reserved character, or `named.PNG` becomes `named.PNG.png`.                              |
| Mutation     | Remove the `.replaceAll(/[\\/:*?"<>\|]/gu, '')` call from `normalizeFilename`.                                                                                   |
| Verified     | read, 2026-12-10                                                                                                                                                 |
| Status       | low_risk                                                                                                                                                         |

**Tests**

### RISK-pkg-ui-13 — Closing a dialog leaves the preview blob alive

| Field        | Value                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                              |
| Failure      | The dialog's `close` path does not revoke the preview's object URL or clear its `src`, so every open-close leaks the preview bytes for the rest of the page's life. |
| Impact       | 2 (Minor): memory grows over a long session; a reload recovers and no file is wrong.                                                                                |
| Likelihood   | 3 (Possible): every Cancel, backdrop press and download.                                                                                                            |
| Tier         | low                                                                                                                                                                 |
| Requirements | `REQ-pkg-ui-13`                                                                                                                                                     |
| Red if       | A closed dialog's preview image still has a `src` or a live object URL.                                                                                             |
| Mutation     | Delete the `element.dialog.addEventListener('close', ...)` block that calls `preview.hidePreview()`.                                                                |
| Verified     | read, 2026-12-10                                                                                                                                                    |
| Status       | low_risk                                                                                                                                                            |

**Tests**

### RISK-pkg-ui-14 — Undo restores a rejected snapshot

| Field        | Value                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                  |
| Failure      | `SnapshotHistory.step` moves the index before the parser revalidates a snapshot, so a rejected step still moves the position and `canUndo`/`canRedo` report a state that is not there. |
| Impact       | 3 (Moderate): the buttons offer a step that does nothing or skips; another undo or reload recovers.                                                                                    |
| Likelihood   | 2 (Unlikely): needs a corrupt snapshot.                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                 |
| Requirements | `REQ-pkg-ui-01`                                                                                                                                                                        |
| Red if       | A failed parse still moves `canRedo`/`canUndo`.                                                                                                                                        |
| Mutation     | Move `this.index = target` above the `this.parse(...)` call in `SnapshotHistory.step`.                                                                                                 |
| Verified     | read, 2026-12-11                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                 |

**Tests**

- unit — `packages/ui/tests/unit/history.test.ts` — "RISK-pkg-ui-14 SnapshotHistory > leaves the
  position untouched when a snapshot fails to parse"

### RISK-pkg-ui-15 — The restored model is installed after the repaint is requested

| Field        | Value                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                             |
| Failure      | `createModelHistory.step` calls `onChange` before `setModel`, so the app repaints the model it had and only then installs the restored one; the canvas shows the wrong state until the next edit. |
| Impact       | 3 (Moderate): undo/redo appears to do nothing or lags one step; a second step or a reload recovers.                                                                                               |
| Likelihood   | 2 (Unlikely): only a reorder of the two calls reaches it.                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                            |
| Requirements | `REQ-pkg-ui-01`                                                                                                                                                                                   |
| Red if       | The observed order for one undo is `change` before `set`, or the model read inside `onChange` is the pre-undo one.                                                                                |
| Mutation     | Swap `options.setModel(restored)` and `options.onChange()` in `createModelHistory`'s `step`.                                                                                                      |
| Verified     | read, 2026-12-01                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                            |

**Tests**

- unit — `packages/ui/tests/unit/model-history.test.ts` — "RISK-pkg-ui-15 createModelHistory > undo
  restores the previous model, then asks for one repaint"

### RISK-pkg-ui-16 — A keymap used on its own swallows a keystroke meant for a field

| Field        | Value                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                                                         |
| Failure      | `bindKeymap`'s own `isTypingTarget` guard misses an input, textarea, select, contenteditable or open dialog, so a consumer that calls the keymap without the shell's duplicate guard edits the model while the user is typing. |
| Impact       | 2 (Minor): no shipped consumer bypasses the shell today, and undo recovers the model; the failure is a latent package contract for the next consumer.                                                                          |
| Likelihood   | 1 (Remote): every current call site goes through the shell's own typing guard first.                                                                                                                                           |
| Tier         | low                                                                                                                                                                                                                            |
| Requirements | `REQ-04`                                                                                                                                                                                                                       |
| Red if       | A `bindKeymap` handler returns `true` for a Delete event whose target is an `<input>`, a contenteditable region, or an open dialog.                                                                                            |
| Mutation     | Make `isTypingTarget` return `false`.                                                                                                                                                                                          |
| Verified     | read, 2026-12-10                                                                                                                                                                                                               |
| Status       | low_risk                                                                                                                                                                                                                       |

**Tests**

### RISK-pkg-ui-17 — The download URL is revoked before the browser reads the blob

| Field        | Value                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                         |
| Failure      | `triggerDownload` revokes the object URL too soon after the anchor click, so an engine that starts reading the blob later (Firefox under load) cancels the download with no error and no file. |
| Impact       | 4 (Major): the user asked for an export and receives nothing; there is no in-page repair path, and a fresh download after a fix is needed.                                                     |
| Likelihood   | 1 (Remote): the 60-second delay is measured and the only way to shorten it is a deliberate code edit.                                                                                          |
| Tier         | medium                                                                                                                                                                                         |
| Requirements | `REQ-06`, `REQ-pkg-ui-11`                                                                                                                                                                      |
| Red if       | The object URL is revoked before 60 seconds (or before the browser has been given the blob).                                                                                                   |
| Mutation     | Change the `60_000` delay in `triggerDownload` to `2_000` (the measured failure).                                                                                                              |
| Verified     | read, 2026-12-02                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                         |

**Tests**

- unit — `packages/ui/tests/unit/download.test.ts` — "RISK-pkg-ui-17 triggerDownload > keeps the
  object URL alive for a full 60 seconds after the click"

### RISK-pkg-ui-18 — The theme toggle names the mode it left, not the action it performs

| Field        | Value                                                                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                                                                     |
| Failure      | The theme control writes its icon, tooltip and accessible name from the wrong branch, so after a flip it still says `Switch to dark mode` while the page is dark; a screen-reader user is told the opposite of what the next press does. |
| Impact       | 3 (Moderate): the control misleads the next action; the theme still toggles, and a second press or reload recovers.                                                                                                                      |
| Likelihood   | 2 (Unlikely): only an edit to the label branch reaches it; the three strings ship correctly today.                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                                   |
| Requirements | `REQ-01`                                                                                                                                                                                                                                 |
| Red if       | After a toggle, the theme button's accessible name still states the mode it left instead of the action it now performs.                                                                                                                  |
| Mutation     | Hardcode `const action = 'Switch to dark mode'` in `createThemeToggle`.                                                                                                                                                                  |
| Verified     | read, 2026-12-03                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/theme-style.spec.ts` — "describes the next action in its
  accessible name"

### RISK-pkg-ui-19 — The style menu opens with no active entry

| Field        | Value                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                    |
| Failure      | The shared menu renderer stops marking the applied style, so the menu opens with no active row and a viewer cannot tell which look is on. |
| Impact       | 3 (Moderate): the active look is not identifiable in the menu; picking the known style again recovers.                                    |
| Likelihood   | 2 (Unlikely): only an edit to the menu renderer reaches it.                                                                               |
| Tier         | medium                                                                                                                                    |
| Requirements | `REQ-02`                                                                                                                                  |
| Red if       | The style menu opens with no entry marked `active` for the applied style.                                                                 |
| Mutation     | Make `renderMenuEntries` ignore `activeId` (`if (false && entry.id === activeId)`).                                                       |
| Verified     | read, 2026-12-03                                                                                                                          |
| Status       | tested                                                                                                                                    |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/theme-style.spec.ts` — "the style menu marks the active entry"

### RISK-pkg-ui-20 — The copied link is read before the pending write lands

| Field        | Value                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                                                              |
| Failure      | The copy control writes `location.href` before the app's pending URL write resolves, so the clipboard holds the previous model and the recipient opens a link missing the last edit. |
| Impact       | 4 (Major): the share link is the save file; the copied URL is one edit behind, and a fresh copy after noticing recovers.                                                             |
| Likelihood   | 2 (Unlikely): needs a copy pressed while a debounced write is still queued or in flight.                                                                                             |
| Tier         | high                                                                                                                                                                                 |
| Requirements | `REQ-05`                                                                                                                                                                             |
| Red if       | The clipboard write precedes the `prepare()` flush, so the copied URL can be the one from before the pending edit.                                                                   |
| Mutation     | In `createShareMenu`, write `globalThis.location.href` to the clipboard before `await options.prepare()`.                                                                            |
| Verified     | read, 2026-12-03                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                               |

**Tests**

- gui — `packages/ui/tests/e2e/chrome.spec.ts` — "RISK-pkg-ui-20 copying prepares the URL before it
  writes, then reports success"

### RISK-pkg-ui-21 — A cancelled pointer leaves its move and up listeners attached

| Field        | Value                                                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                      |
| Failure      | The gesture tracker stops listening for `pointercancel`, so a cancelled touch leaves its move and release handlers on the page and the next unrelated pointerup finishes the stale gesture. |
| Impact       | 3 (Moderate): a later press finishes a drag nobody started, or commits the wrong target; reloading the page recovers.                                                                       |
| Likelihood   | 2 (Unlikely): needs a cancelled touch or pen gesture.                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                      |
| Requirements | `REQ-pkg-ui-12`                                                                                                                                                                             |
| Red if       | A `pointercancel` does not fire `onEnd` exactly once, or a later `pointerup` adds a second end to the gesture's log.                                                                        |
| Mutation     | Delete the `globalThis.addEventListener('pointercancel', finish)` line in `startGesture`.                                                                                                   |
| Verified     | read, 2026-12-03                                                                                                                                                                            |
| Status       | tested                                                                                                                                                                                      |

**Tests**

- gui — `packages/ui/tests/e2e/gesture.spec.ts` — "RISK-pkg-ui-21 gestures > pointercancel ends the
  gesture once, and the next pointerup does nothing"

### RISK-pkg-ui-22 — A stored export option is ignored when the dialog opens

| Field        | Value                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                 |
| Failure      | The dialog restores every `data-export-option` box to its markup default instead of the id-keyed stored choice, so a title the author unchecked comes back checked on the next open and the next download includes it. |
| Impact       | 3 (Moderate): the exported file contains text the author removed; reopening and unchecking again, then exporting, recovers.                                                                                            |
| Likelihood   | 3 (Possible): every reopen of a dialog whose option was changed hits it.                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                 |
| Requirements | `REQ-pkg-ui-15`                                                                                                                                                                                                        |
| Red if       | An option stored as false in the id-keyed record opens checked on the next open.                                                                                                                                       |
| Mutation     | Replace `storedOption(settings, id) ?? input.defaultChecked` with `input.defaultChecked` in `show()`.                                                                                                                  |
| Verified     | read, 2026-12-11                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                 |

**Tests**

- gui — `packages/ui/tests/e2e/export.spec.ts` — "RISK-pkg-ui-22 export options beyond the legend >
  defaults a title option to checked, refreshes on change, and persists the choice"
- gui — `packages/ui/tests/e2e/export.spec.ts` — "RISK-pkg-ui-22 export options beyond the legend >
  restores a stored choice for an option id it does not know by name"

### RISK-pkg-ui-23 — The debounce writes once per window

| Field        | Value                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                        |
| Failure      | A burst of edits writes to the URL once per change instead of once per debounce window, so a drag sprays writes while it runs. |
| Impact       | 3 (Moderate): the drag janks under a write per change; the URL still lands, and a later write recovers.                        |
| Likelihood   | 2 (Unlikely): a regression in the replacement; every drag reschedules the write.                                               |
| Tier         | medium                                                                                                                         |
| Requirements | `REQ-pkg-ui-07`                                                                                                                |
| Red if       | A burst of edits inside one debounce window writes to the URL more than once.                                                  |
| Mutation     | In `schedule`, drop the `cancel()` so each change queues its own write.                                                        |
| Verified     | read, 2026-12-11                                                                                                               |
| Status       | tested                                                                                                                         |

**Tests**

- unit — `packages/ui/tests/unit/url-sync.test.ts` — "RISK-pkg-ui-23 createUrlSync > replaces a
  pending write instead of queueing one per change"

### RISK-pkg-ui-24 — A superseded preview build replaces the newer image

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                        |
| Failure      | An earlier preview build resolves after a newer one, so the export dialog shows the image for a width or option the user has already left; the user reads the stale image as the file about to be downloaded. |
| Impact       | 2 (Minor): the download itself reads the current controls, so only the confirmation image is wrong; changing an option again or reopening the dialog recovers.                                                |
| Likelihood   | 3 (Possible): changing two options inside the 150 ms preview debounce lets the first async raster finish last.                                                                                                |
| Tier         | low                                                                                                                                                                                                           |
| Requirements | `REQ-pkg-ui-13`                                                                                                                                                                                               |
| Red if       | A preview build that finishes after a newer build replaces the dialog's image with the older build's blob.                                                                                                    |
| Mutation     | In `createPreviewRefresher.run`, drop the `my !== token` guard before `dialog.setPreviewUrl(...)`.                                                                                                            |
| Verified     | read, 2026-12-10                                                                                                                                                                                              |
| Status       | low_risk                                                                                                                                                                                                      |

**Tests**

### RISK-pkg-ui-25 — A preset click applies no colour or commits the pick

| Field        | Value                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                  |
| Failure      | A preset swatch click does not apply its colour to the curve, or commits an edit, so the shape keeps its old colour or the picker closes before the user is done.       |
| Impact       | 3 (Moderate): a visible pick does not take, or the picker closes and the edit lands early; picking again or undoing recovers.                                           |
| Likelihood   | 2 (Unlikely): needs a one-line wiring change in the preset row; every preset click takes the path.                                                                      |
| Tier         | medium                                                                                                                                                                  |
| Requirements | `REQ-pkg-ui-10`                                                                                                                                                         |
| Red if       | A preset click does not apply the preset colour as one live edit (or fires a commit).                                                                                   |
| Mutation     | Make `swatchButton`'s click `void onPick;`.                                                                                                                             |
| Verified     | probe (`void onPick;` in `swatchButton`, `pnpm --filter @repo/ui exec playwright test tests/e2e/color-picker.spec.ts --grep "a preset click applies"`, red), 2026-12-06 |
| Status       | tested                                                                                                                                                                  |

**Tests**

- gui — `packages/ui/tests/e2e/color-picker.spec.ts` — "RISK-pkg-ui-25 preset apply > a preset click
  applies its colour as one live edit and does not commit"

### RISK-pkg-ui-26 — A harness page links a stale or incomplete chrome-sheet order

| Field        | Value                                                                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                      |
| Failure      | The five fixture pages under `packages/ui/tests/e2e/` spell the chrome sheets by hand, so a fourth `CHROME_SHEETS` entry is copied into `dist/e2e` and linked by no page, or a reorder leaves the pages on the old cascade, with every suite green. |
| Impact       | 3 (Moderate): a component harness paints without a shared sheet, or with a stale cascade, so a geometry assertion is measured against the wrong CSS; one page edit recovers.                                                                        |
| Likelihood   | 2 (Unlikely): only a chrome-sheet add, remove or reorder reaches it.                                                                                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                              |
| Requirements | `REQ-pkg-ui-16`                                                                                                                                                                                                                                     |
| Red if       | A page's local stylesheet `<link>`s are not exactly `CHROME_SHEETS`, in the list's order.                                                                                                                                                           |
| Mutation     | Add a `'scratch'` entry to `CHROME_SHEETS` whose sheet no page links, or drop the `./inline-editor.css` `<link>` from `index.html`.                                                                                                                 |
| Verified     | probe (`'scratch'` added to `CHROME_SHEETS`, `pnpm --filter @repo/ui exec vitest run tests/unit/e2e-chrome.test.ts`, red at the page's `toEqual`), 2026-12-08                                                                                       |
| Status       | tested                                                                                                                                                                                                                                              |

**Tests**

- unit — `packages/ui/tests/unit/e2e-chrome.test.ts` — "RISK-pkg-ui-26 the harness pages link the
  chrome sheets > %s links exactly CHROME_SHEETS in order" (generated for the five pages:
  `index.html`, `inline.html`, `gesture.html`, `export.html` and `chrome.html`)

### RISK-pkg-ui-27 — A dialog's write erases another dialog's stored export options

| Field        | Value                                                                                                                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                                                           |
| Failure      | A download from one builder overwrites the shared settings record without merging, so an option id or legacy field the other builder stored is erased and its next export silently drops — or re-adds — a section the author set.                                 |
| Impact       | 3 (Moderate): the next export from the other dialog includes or omits a section the author had set; reopening and re-setting it recovers.                                                                                                                         |
| Likelihood   | 3 (Possible): any download from the other builder after a customisation.                                                                                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                            |
| Requirements | `REQ-pkg-ui-02`                                                                                                                                                                                                                                                   |
| Red if       | A write from one dialog drops an option id or legacy field another dialog stored.                                                                                                                                                                                 |
| Mutation     | In `write`, persist `structuredClone(settings)` instead of `Object.assign(structuredClone(existing ?? {}), settings)`, dropping the stored record's other fields; the merge case reds at `expect(stored).toMatchObject({ ... shouldIncludeDescription: false })`. |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                            |

**Tests**

- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 createExportSettingsStore
  merges the persisted record > keeps an option id and legacy field another dialog wrote"

### RISK-pkg-ui-28 — The copy button stays disabled and mislabelled after a flash

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                             |
| Failure      | `flashButton` leaves the copy button on its `Copied!` label and disabled, so a second copy does nothing and the user has to reload to share again. |
| Impact       | 3 (Moderate): the share flow is blocked until reload; a reload or a new page recovers.                                                             |
| Likelihood   | 2 (Unlikely): only a regression in the restore timer reaches it; every copy goes through it.                                                       |
| Tier         | medium                                                                                                                                             |
| Requirements | `REQ-pkg-ui-14`                                                                                                                                    |
| Red if       | After a copy's flash expires the button still reads `Copied!` or is still disabled, and a second copy does not work.                               |
| Mutation     | Remove the `setTimeout` restore in `flashButton`, leaving the label and the `disabled` state set.                                                  |
| Verified     | read, 2026-12-10                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- gui — `packages/ui/tests/e2e/chrome.spec.ts` — "RISK-pkg-ui-07 chrome > the button is usable again
  after the flash"

### RISK-pkg-ui-29 — A press under the drag threshold is treated as a drag

| Field        | Value                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                |
| Failure      | `startGesture` marks the gesture as moved on the first pointermove regardless of the configured threshold, so every click nudges the selected target. |
| Impact       | 3 (Moderate): the model is nudged by an ordinary click; undo recovers.                                                                                |
| Likelihood   | 2 (Unlikely): only a regression in the threshold check reaches it; every canvas press takes the path.                                                 |
| Tier         | medium                                                                                                                                                |
| Requirements | `REQ-pkg-ui-12`                                                                                                                                       |
| Red if       | A move shorter than the threshold fires `onMove` or reports `hasMoved: true`.                                                                         |
| Mutation     | In `state`, set `isMoved = true` on every move instead of only once `Math.hypot(dx, dy) >= threshold`.                                                |
| Verified     | read, 2026-12-11                                                                                                                                      |
| Status       | tested                                                                                                                                                |

**Tests**

- gui — `packages/ui/tests/e2e/gesture.spec.ts` — "RISK-pkg-ui-21 gestures > a move under the
  threshold is a click: no onMove, and onEnd reports hasMoved false"

### RISK-pkg-ui-30 — An unreadable stored export record breaks the settings dialog

| Field        | Value                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                    |
| Failure      | A corrupt JSON record or a throwing storage makes the settings store throw instead of yielding its defaults, so the dialog fails to open until storage is cleared by hand. |
| Impact       | 4 (Major): the dialog reads the store on open, so the throw blocks export until storage is cleared by hand.                                                                |
| Likelihood   | 2 (Unlikely): a corrupt record needs an interrupted write or a hand edit.                                                                                                  |
| Tier         | high                                                                                                                                                                       |
| Requirements | `REQ-pkg-ui-02`                                                                                                                                                            |
| Red if       | `read()` throws instead of returning the defaults for a corrupt JSON record or a throwing `localStorage`.                                                                  |
| Mutation     | Remove the `try`/`catch` around the `readJson` body (the `localStorage.getItem` call and the `JSON.parse`).                                                                |
| Verified     | read, 2026-12-11                                                                                                                                                           |
| Status       | tested                                                                                                                                                                     |

**Tests**

- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 createExportSettingsStore >
  survives corrupt JSON and non-object payloads"
- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 createExportSettingsStore >
  keeps working when storage throws"

### RISK-pkg-ui-31 — A style applied from a link overwrites the stored preference

| Field        | Value                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                      |
| Failure      | `setActiveStyle` persists a style that came from a link, so opening a shared `#s=` link silently replaces the viewer's own stored style for the next visit. |
| Impact       | 3 (Moderate): the viewer's preference is silently replaced; picking the style again recovers.                                                               |
| Likelihood   | 2 (Unlikely): needs a shared link plus a stored preference.                                                                                                 |
| Tier         | medium                                                                                                                                                      |
| Requirements | `REQ-pkg-ui-05`                                                                                                                                             |
| Red if       | A style applied with `shouldPersist: false` is written to `model-builders:style`.                                                                           |
| Mutation     | In `setActiveStyle`, ignore the caller's `shouldPersist` flag and persist unconditionally.                                                                  |
| Verified     | read, 2026-12-11                                                                                                                                            |
| Status       | tested                                                                                                                                                      |

**Tests**

- unit — `packages/ui/tests/unit/style-state.test.ts` — "RISK-pkg-ui-06 createStyleState > does not
  persist a style that came from a link"

### RISK-pkg-ui-32 — Losing focus drops an inline edit instead of committing

| Field        | Value                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                 |
| Failure      | The inline editor treats a blur as a cancel, so the value the user typed before clicking away is lost. |
| Impact       | 3 (Moderate): a wanted edit disappears; retyping recovers.                                             |
| Likelihood   | 3 (Possible): every click-away.                                                                        |
| Tier         | medium                                                                                                 |
| Requirements | `REQ-pkg-ui-09`                                                                                        |
| Red if       | Losing focus does not write the field's value.                                                         |
| Mutation     | Make the blur handler in `inline-text.ts` call `finish(false)` instead of committing.                  |
| Verified     | read, 2026-12-11                                                                                       |
| Status       | tested                                                                                                 |

**Tests**

- gui — `packages/ui/tests/e2e/inline-editor.spec.ts` — "RISK-pkg-ui-09 finishing an edit > losing
  focus commits instead of dropping the edit"

### RISK-pkg-ui-33 — An outside press commits the picker twice

| Field        | Value                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                          |
| Failure      | An outside press fires `onChange` twice (once synchronously, once deferred), so the app commits the pick twice and the colour is applied twice. |
| Impact       | 3 (Moderate): the picker's colour is applied twice; undoing recovers.                                                                           |
| Likelihood   | 3 (Possible): every outside press takes the path.                                                                                               |
| Tier         | medium                                                                                                                                          |
| Requirements | `REQ-pkg-ui-10`                                                                                                                                 |
| Red if       | Two `onChange`s fire for one outside press.                                                                                                     |
| Mutation     | In `color-picker/index.ts`'s `dismiss`, also call `options.onChange()` synchronously for an outside press while keeping the deferred call.      |
| Verified     | read, 2026-12-11                                                                                                                                |
| Status       | tested                                                                                                                                          |

**Tests**

- gui — `packages/ui/tests/e2e/color-picker.spec.ts` — "RISK-pkg-ui-10 commits and dismissal > an
  outside press commits exactly once"

### RISK-pkg-ui-34 — Removing a stop past the floor stores a list outside the stop bounds

| Field        | Value                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                 |
| Failure      | The Gradient tab seeds a Remove from `target.gradientColors ?? []`, so removing a stop on a style-default shape stores an empty (or one-stop) list and the row and the model disagree. |
| Impact       | 3 (Moderate): the ramp disappears while the row still shows it; re-picking the gradient recovers.                                                                                      |
| Likelihood   | 2 (Unlikely): needs the style-default path a regression would reintroduce; every Remove on a gradient shape takes it.                                                                  |
| Tier         | medium                                                                                                                                                                                 |
| Requirements | `REQ-pkg-ui-10`                                                                                                                                                                        |
| Red if       | Removing a stop from a shape with no stored stops stores a list outside 2–8.                                                                                                           |
| Mutation     | Seed `removeStop`'s base from `target.gradientColors ?? []` instead of the shown ramp.                                                                                                 |
| Verified     | read, 2026-12-11                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                 |

**Tests**

- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "RISK-pkg-ui-34 style-default remove >
  removes a stop from the shown ramp without storing an out-of-bounds list"

### RISK-pkg-ui-35 — A push after undo keeps the redo tail

| Field        | Value                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                 |
| Failure      | A new snapshot keeps the redo tail, so redo offers a branch that no longer follows the current model. |
| Impact       | 3 (Moderate): redo jumps to an abandoned state; another undo recovers.                                |
| Likelihood   | 2 (Unlikely): needs an undo followed by a new edit.                                                   |
| Tier         | medium                                                                                                |
| Requirements | `REQ-pkg-ui-01`                                                                                       |
| Red if       | A push after undo leaves a redo step available.                                                       |
| Mutation     | Remove the `this.snapshots.splice(this.index + 1)` call from `SnapshotHistory.push`.                  |
| Verified     | read, 2026-12-11                                                                                      |
| Status       | tested                                                                                                |

**Tests**

- unit — `packages/ui/tests/unit/history.test.ts` — "RISK-pkg-ui-14 SnapshotHistory > drops the redo
  tail when a new state is pushed"

### RISK-pkg-ui-36 — A legacy stored export option is ignored when the dialog opens

| Field        | Value                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                            |
| Failure      | The dialog restores the three legacy option fields from their markup default instead of the stored value, so a choice an old build persisted comes back checked on the next open. |
| Impact       | 3 (Moderate): the exported file contains text the author removed; reopening and unchecking again recovers.                                                                        |
| Likelihood   | 2 (Unlikely): needs a stored record written before the id-keyed record existed.                                                                                                   |
| Tier         | medium                                                                                                                                                                            |
| Requirements | `REQ-pkg-ui-15`                                                                                                                                                                   |
| Red if       | A legacy field stored as false opens checked on the next open.                                                                                                                    |
| Mutation     | In `storedOption`, return `undefined` instead of the `LEGACY_OPTION_SETTINGS` fallback when `optionValues` carries no id.                                                         |
| Verified     | read, 2026-12-11                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                            |

**Tests**

- gui — `packages/ui/tests/e2e/export.spec.ts` — "RISK-pkg-ui-36 legacy option fields > restores a
  legacy stored option field when no optionValues record exists"

### RISK-pkg-ui-37 — The flush resolves before the URL write lands

| Field        | Value                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                            |
| Failure      | `flush()` resolves while the async URL write is still running, so a copy-link reads `location.href` before the pending edit has landed and the clipboard holds the previous model. |
| Impact       | 4 (Major): the share link is the save file; the copied URL is one edit behind, and a fresh copy after noticing recovers.                                                           |
| Likelihood   | 2 (Unlikely): needs a copy pressed while a debounced write is still in flight.                                                                                                     |
| Tier         | high                                                                                                                                                                               |
| Requirements | `REQ-pkg-ui-07`                                                                                                                                                                    |
| Red if       | `flush()` resolves before the async write it started has finished.                                                                                                                 |
| Mutation     | In `runWrite`, change `await options.write()` to `void options.write()`.                                                                                                           |
| Verified     | probe (throwaway runWrite no-await edit, pnpm --filter @repo/ui exec vitest run tests/unit/url-sync.test.ts, red; earlier debounce/flush probe), 2026-12-04                        |
| Status       | tested                                                                                                                                                                             |

**Tests**

- unit — `packages/ui/tests/unit/url-sync.test.ts` — "RISK-pkg-ui-23 createUrlSync > resolves the
  flush only once an async write has finished"

### RISK-pkg-ui-38 — A flush is followed by the write it was meant to replace

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                            |
| Failure      | `flush()` writes immediately but leaves the scheduled write pending, so the same URL is written a second time after the copy-link already read it. |
| Impact       | 2 (Minor): a redundant URL write; nothing visible is wrong and no work is lost.                                                                    |
| Likelihood   | 2 (Unlikely): needs a flush while a debounced write is scheduled.                                                                                  |
| Tier         | low                                                                                                                                                |
| Requirements | `REQ-pkg-ui-07`                                                                                                                                    |
| Red if       | A flush is followed by a second write for the same model.                                                                                          |
| Mutation     | In `flush`, drop the `cancel()` so the scheduled write still fires.                                                                                |
| Verified     | read, 2026-12-11                                                                                                                                   |
| Status       | low_risk                                                                                                                                           |

**Tests**

### RISK-pkg-ui-39 — A hand-edited non-record optionValues is carried into the stored record

| Field        | Value                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                         |
| Failure      | A write carries a stored non-record `optionValues` (a string, array or null) forward instead of replacing it, so junk entries are re-persisted beside the dialog's own options. |
| Impact       | 3 (Moderate): the stored record accumulates junk; reopening and re-setting recovers.                                                                                            |
| Likelihood   | 2 (Unlikely): needs a hand-edited non-record `optionValues`.                                                                                                                    |
| Tier         | medium                                                                                                                                                                          |
| Requirements | `REQ-pkg-ui-02`                                                                                                                                                                 |
| Red if       | A stored non-record `optionValues` is carried forward by a write instead of being replaced.                                                                                     |
| Mutation     | In `write`, carry `existing.optionValues` through without the `storedBooleans` filter and the presence branch.                                                                  |
| Verified     | read, 2026-12-11                                                                                                                                                                |
| Status       | tested                                                                                                                                                                          |

**Tests**

- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 createExportSettingsStore
  merges the persisted record > drops a stored non-boolean entry and overwrites a present id"
- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 createExportSettingsStore
  merges the persisted record > clears a stored non-record option field"

### RISK-pkg-ui-40 — A drag past the threshold is reported as a click

| Field        | Value                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                    |
| Failure      | `startGesture` never marks the gesture moved, so a drag past the threshold reports `hasMoved: false` and the caller treats it as a click. |
| Impact       | 3 (Moderate): a drag moves nothing or commits the wrong target; redoing recovers.                                                         |
| Likelihood   | 2 (Unlikely): only a regression in the threshold check reaches it; every canvas drag takes the path.                                      |
| Tier         | medium                                                                                                                                    |
| Requirements | `REQ-pkg-ui-12`                                                                                                                           |
| Red if       | A move past the threshold fires no `onMove` or reports `hasMoved: false`.                                                                 |
| Mutation     | In `startGesture`'s `state`, stop setting `isMoved` once the threshold is crossed (drop the `Math.hypot` branch).                         |
| Verified     | read, 2026-12-11                                                                                                                          |
| Status       | tested                                                                                                                                    |

**Tests**

- gui — `packages/ui/tests/e2e/gesture.spec.ts` — "RISK-pkg-ui-21 gestures > crossing the threshold
  turns it into a drag, from the first move past it"

### RISK-pkg-ui-41 — A rejected snapshot is installed or repainted at the app layer

| Field        | Value                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                    |
| Failure      | `createModelHistory.step` applies a snapshot the parser rejected, so undo/redo installs an invalid state or fires a repaint for nothing. |
| Impact       | 3 (Moderate): the model jumps to an invalid state; another undo or reload recovers.                                                      |
| Likelihood   | 2 (Unlikely): needs a corrupt snapshot.                                                                                                  |
| Tier         | medium                                                                                                                                   |
| Requirements | `REQ-pkg-ui-01`                                                                                                                          |
| Red if       | A parser-rejected snapshot replaces the model or fires `onChange`.                                                                       |
| Mutation     | In `createModelHistory`'s `step`, drop the `restored === undefined` early return and always install and notify.                          |
| Verified     | read, 2026-12-11                                                                                                                         |
| Status       | tested                                                                                                                                   |

**Tests**

- unit — `packages/ui/tests/unit/model-history.test.ts` — "RISK-pkg-ui-15 createModelHistory > a
  snapshot the parser rejects changes nothing and fires no repaint"

### RISK-pkg-ui-42 — Adding a stop extends the wrong style ramp

| Field        | Value                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                        |
| Failure      | The Gradient tab seeds an Add from the style's first ramp instead of the ramp at the shape's own index, so a shape at another index stores the wrong colours. |
| Impact       | 3 (Moderate): the ramp deepens with colours the row did not show; re-picking the gradient recovers.                                                           |
| Likelihood   | 2 (Unlikely): needs a shape at a non-zero fill index; every Add on such a shape takes it.                                                                     |
| Tier         | medium                                                                                                                                                        |
| Requirements | `REQ-pkg-ui-10`                                                                                                                                               |
| Red if       | Adding a stop to a shape at index 1 stores the style's first ramp instead of its second.                                                                      |
| Mutation     | In `fill-controls.ts`'s `chipsFor`, pass `index: 0` instead of `host.index()`.                                                                                |
| Verified     | read, 2026-12-11                                                                                                                                              |
| Status       | tested                                                                                                                                                        |

**Tests**

- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "RISK-pkg-ui-11 fill stop edits > extends
  the ramp at the shape’s index, not the style’s first ramp"

### RISK-pkg-ui-43 — Adding a stop discards a shape's own stops

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Failure      | The Gradient tab seeds an Add from the shown style ramp even when the shape carries its own stops, so a custom ramp is replaced instead of extended.                                                                                                                                                                                                                                                                                                                                                  |
| Impact       | 3 (Moderate): the author's custom ramp disappears; re-picking recovers.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Likelihood   | 2 (Unlikely): needs a shape with its own stops; every Add on such a shape takes it.                                                                                                                                                                                                                                                                                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Requirements | `REQ-pkg-ui-10`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Red if       | Adding a stop to a shape with its own stops reseeds the list from the style ramp, losing the shape's colours.                                                                                                                                                                                                                                                                                                                                                                                         |
| Mutation     | In `addStop` (`packages/ui/src/fill-controls.ts:250-256`), seed from the style ramp regardless of the shape's own stops: compute the base from `chipsFor` on a clone with `gradientColors` removed, e.g. `const base = chipsFor(Object.assign(structuredClone(target), { gradientColors: undefined })).gradientStops.map((chip) => chip.background);` — so `edits a shape that already carries its own stops, leaving the others in place` reds at `expect(added.gradientColors.at(0)).toBe(own[0])`. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |

**Tests**

- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "RISK-pkg-ui-11 fill stop edits > edits a
  shape that already carries its own stops, leaving the others in place"

### RISK-pkg-ui-44 — Removing a stop drops the wrong stop

| Field        | Value                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                     |
| Failure      | The Gradient tab removes a stop other than the selected one, so the wrong colour disappears from the ramp. |
| Impact       | 3 (Moderate): the ramp loses a colour the author kept; undoing recovers.                                   |
| Likelihood   | 2 (Unlikely): needs a remove after a selection move; every Remove takes the path.                          |
| Tier         | medium                                                                                                     |
| Requirements | `REQ-pkg-ui-10`                                                                                            |
| Red if       | Removing the selected stop leaves a different list than the ramp minus that stop.                          |
| Mutation     | In `removeStop`, remove at index 0 regardless of the selected stop.                                        |
| Verified     | read, 2026-12-11                                                                                           |
| Status       | tested                                                                                                     |

**Tests**

- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "RISK-pkg-ui-11 fill stop edits > removes
  a stop back to the ramp the shape showed"

### RISK-pkg-ui-45 — The preview height arithmetic exceeds the strip's maxWidth/maxHeight box

| Field        | Value                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                    |
| Failure      | `rasterPreviewHeight` or `vectorPreviewHeight` drops the `maxHeight` cap, upscales a small sheet, or mis-rounds the fitted height, so the reserved strip height disagrees with the rendered preview and the dialog grows. |
| Impact       | 3 (Moderate): the preview reflow moves the dialog and can lose the export; reopening and downloading again recovers.                                                                                                      |
| Likelihood   | 2 (Unlikely): a regression in one of the pure sizing helpers; every dialog preview goes through it.                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-ui-04`                                                                                                                                                                                                           |
| Red if       | The fitted preview height is not capped at `maxHeight`, is upscaled, or is not rounded to the nearest pixel.                                                                                                              |
| Mutation     | Drop the `maxHeight` cap in `rasterPreviewHeight` (`packages/ui/src/preview-strip.ts`), so `caps a tall sheet at maxHeight` reds.                                                                                         |
| Verified     | read, 2026-12-30                                                                                                                                                                                                          |
| Status       | partial                                                                                                                                                                                                                   |

**Tests**

- unit — `packages/ui/tests/unit/preview-strip.test.ts` — "RISK-pkg-ui-03 rasterPreviewHeight > fits
  a wide sheet into maxWidth and scales the height with it"
- unit — `packages/ui/tests/unit/preview-strip.test.ts` — "RISK-pkg-ui-03 rasterPreviewHeight >
  never upscales a sheet narrower than maxWidth"
- unit — `packages/ui/tests/unit/preview-strip.test.ts` — "RISK-pkg-ui-03 rasterPreviewHeight > caps
  a tall sheet at maxHeight"
- unit — `packages/ui/tests/unit/preview-strip.test.ts` — "RISK-pkg-ui-03 rasterPreviewHeight >
  rounds the fitted height"
- unit — `packages/ui/tests/unit/preview-strip.test.ts` — "RISK-pkg-ui-03 vectorPreviewHeight > fits
  into the maxWidth × maxHeight box without upscaling"

### RISK-pkg-ui-46 — The CSS preview strip geometry drifts from `PREVIEW_STRIP`

| Field        | Value                                                                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                           |
| Failure      | `.modal-preview` or `.modal-preview img` in `base.css` changes its min-height, chrome, max-width or max-height away from `PREVIEW_STRIP`, so the reserved strip height disagrees with the rendered preview and the dialog grows. |
| Impact       | 3 (Moderate): the preview reflow moves the dialog and can lose the export; restoring the matching CSS or constant recovers.                                                                                                      |
| Likelihood   | 2 (Unlikely): a stylesheet or constant edit reaches it; both sides are pinned.                                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                                                           |
| Requirements | `REQ-pkg-ui-04`                                                                                                                                                                                                                  |
| Red if       | The strip geometry derived from `chrome/base.css` differs from `PREVIEW_STRIP`.                                                                                                                                                  |
| Mutation     | Raise `.modal-preview img`'s `max-width` in `base.css` above `PREVIEW_STRIP.maxWidth`, so `derives the strip geometry from chrome/base.css` reds.                                                                                |
| Verified     | read, 2026-12-16                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                           |

**Tests**

- unit — `packages/ui/tests/unit/preview-strip.test.ts` — "RISK-pkg-ui-03 PREVIEW_STRIP mirrors
  `.modal-preview` > derives the strip geometry from chrome/base.css"

### RISK-pkg-ui-47 — A cancelled capture drag leaves its listeners attached

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                     |
| Failure      | `startCaptureDrag` leaves the pointermove, pointerup or pointercancel listener attached after a pointercancel, so a cancelled drag keeps following moves and a later pointerup commits it. |
| Impact       | 3 (Moderate): a cancelled touch or pen gesture moves the model or commits a stale drag; redoing the edit recovers.                                                                         |
| Likelihood   | 1 (Remote): no shipped consumer calls `startDrag`; the only caller is the unit test.                                                                                                       |
| Tier         | low                                                                                                                                                                                        |
| Requirements | `REQ-pkg-ui-17`                                                                                                                                                                            |
| Red if       | The capture drag leaves a listener attached after pointerup or pointercancel.                                                                                                              |
| Mutation     | In `startCaptureDrag`'s `finish`, drop `canvas.removeEventListener('pointercancel', onPointerCancel)`, so the pointercancel detach case reds.                                              |
| Verified     | read, 2026-12-16                                                                                                                                                                           |
| Status       | low_risk                                                                                                                                                                                   |

**Tests**

- unit — `packages/ui/tests/unit/canvas-pointer.test.ts` — "detaches the move, up and cancel
  listeners on pointerup and pointercancel" → remove
- unit — `packages/ui/tests/unit/canvas-pointer.test.ts` — "commits only on pointerup, never on a
  move or a cancel" → remove

### RISK-pkg-ui-48 — The press-candidate helper's match and consume disagree

| Field        | Value                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                                                                                                                                                                                                          |
| Failure      | `pressCandidate` calls a different hit test for `match` and `consume` or passes different arguments, so a press matches one element and consumes another.                                                                                                                                                                                                                                       |
| Impact       | 3 (Moderate): a press acts on the wrong element or a matching candidate runs no action; a second press recovers.                                                                                                                                                                                                                                                                                |
| Likelihood   | 2 (Unlikely): the helper pairs both calls once and all three apps share it.                                                                                                                                                                                                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-ui-17`                                                                                                                                                                                                                                                                                                                                                                                 |
| Red if       | `match` and `consume` disagree on the hit test call or its arguments.                                                                                                                                                                                                                                                                                                                           |
| Mutation     | In `pressCandidate` (`packages/ui/src/canvas-pointer/dispatch.ts`), have `consume` call `hit(target, target as unknown as PointerEvent)` instead of `hit(target, event)`, so `match` and `consume` disagree on the event argument; `calls one hit test for both match and consume with the same target and event, and passes the matched value to the action` reds at its `hitCalls` assertion. |
| Verified     | read, 2026-12-22                                                                                                                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `packages/ui/tests/unit/canvas-pointer.test.ts` — "RISK-pkg-ui-48 the press-candidate
  helper > calls one hit test for both match and consume with the same target and event, and passes
  the matched value to the action"
