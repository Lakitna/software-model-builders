# Risks — ui (`ui`)

The shared chrome contract every builder composes: history, URL state, settings, gestures, the
inline editor, the colour picker, the export dialogs and the copy control. App editors and renderers
live in their app's ledger; this file owns the shared behaviour they all inherit.

Medium+ totals: 25 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk             | Tier   | Kind           | Status   |
| ---------------- | ------ | -------------- | -------- |
| `RISK-pkg-ui-01` | high   | storage        | tested   |
| `RISK-pkg-ui-02` | medium | export         | tested   |
| `RISK-pkg-ui-03` | medium | export         | tested   |
| `RISK-pkg-ui-04` | medium | storage        | tested   |
| `RISK-pkg-ui-05` | medium | storage        | tested   |
| `RISK-pkg-ui-06` | medium | render         | tested   |
| `RISK-pkg-ui-07` | high   | editor         | tested   |
| `RISK-pkg-ui-08` | medium | editor         | tested   |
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

### RISK-pkg-ui-01 — A corrupt stored export record breaks the settings dialog

| Field        | Value                                                                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                                                                                                                                      |
| Failure      | A missing, partial, corrupt or foreign-version export record makes the settings store throw or hands a field back as live settings, so the dialog opens broken or on garbage instead of its defaults.                                                        |
| Impact       | 4 (Major): the dialog reads the store on open, so the throw blocks export until storage is cleared by hand.                                                                                                                                                  |
| Likelihood   | 2 (Unlikely): a corrupt record needs an interrupted write or a hand edit.                                                                                                                                                                                    |
| Tier         | high                                                                                                                                                                                                                                                         |
| Requirements | `REQ-pkg-ui-02`                                                                                                                                                                                                                                              |
| Red if       | A junk field replaces a valid one, a corrupt JSON record or a non-object payload is handed back as live settings instead of the defaults, or the dialog throws instead of opening on its defaults.                                                           |
| Mutation     | (1) In `validateExportSettings`, return `stored as Partial<ExportSettingsBase>` without the field guards; (2) in `readJson`, return the parsed value without the `isRecord` check; (3) remove the `try`/`catch` around `localStorage.getItem` in `readJson`. |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                                                                       |

**Tests**

- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 validateExportSettings >
  replaces junk field by field, keeping the valid ones"
- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 createExportSettingsStore >
  survives corrupt JSON and non-object payloads"
- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 createExportSettingsStore >
  keeps working when storage throws"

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

| Field        | Value                                                                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                            |
| Failure      | `reservePreviewHeight` leaves the strip at its CSS minimum, so the preview's arrival grows a vertically centred dialog and moves Download/Cancel under the pointer; the click hits the backdrop and dismisses the dialog.         |
| Impact       | 3 (Moderate): the export is silently lost; reopening and downloading again recovers.                                                                                                                                              |
| Likelihood   | 2 (Unlikely): a regression in the reservation; every dialog open goes through it.                                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                                            |
| Requirements | `REQ-pkg-ui-04`                                                                                                                                                                                                                   |
| Red if       | The reserved height disagrees with the preview's rendered size, so the preview strip's or the Download button's bounding box changes after the preview image becomes visible.                                                     |
| Mutation     | (1) Make `reservePreviewHeight` return without setting `strip.style.minHeight`; (2) drop the `maxHeight` cap in `rasterPreviewHeight`; (3) raise `.modal-preview img`'s `max-width` in `base.css` above `PREVIEW_STRIP.maxWidth`. |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                            |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` — "RISK-app-slr-28 export dialogs > keeps
  the dialog still while the preview arrives"
- unit — `packages/ui/tests/unit/preview-strip.test.ts` — "RISK-pkg-ui-03 rasterPreviewHeight > fits
  a wide sheet into maxWidth and scales the height with it", "never upscales a sheet narrower than
  maxWidth", "caps a tall sheet at maxHeight", "rounds the fitted height"
- unit — `packages/ui/tests/unit/preview-strip.test.ts` — "RISK-pkg-ui-03 vectorPreviewHeight > fits
  into the maxWidth × maxHeight box without upscaling"
- unit — `packages/ui/tests/unit/preview-strip.test.ts` — "RISK-pkg-ui-03 PREVIEW_STRIP mirrors
  `.modal-preview` > derives the strip geometry from chrome/base.css"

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

### RISK-pkg-ui-06 — A link's style overwrites the stored preference

| Field        | Value                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                        |
| Failure      | `pickStyleId` prefers the stored style over the link, or a link's style is persisted, so opening a shared `#s=` link changes the viewer's own next visit (or ignores the link for that load). |
| Impact       | 3 (Moderate): the wrong look opens, or the viewer's preference is silently replaced; picking the style again recovers.                                                                        |
| Likelihood   | 2 (Unlikely): needs a shared link plus a stored preference.                                                                                                                                   |
| Tier         | medium                                                                                                                                                                                        |
| Requirements | `REQ-pkg-ui-05`                                                                                                                                                                               |
| Red if       | A valid link style loses to the stored one, or a style applied from a link is written to `model-builders:style`.                                                                              |
| Mutation     | (1) In `pickStyleId`, return `storedId ?? linkStyleId ?? defaultId`; (2) make `setActiveStyle(id, shouldPersist = true)` ignore the caller's flag.                                            |
| Verified     | read, 2026-12-10                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                        |

**Tests**

- unit — `packages/ui/tests/unit/style-state.test.ts` — "RISK-pkg-ui-06 pickStyleId > prefers the
  link over the stored preference and the default"
- unit — `packages/ui/tests/unit/style-state.test.ts` — "RISK-pkg-ui-06 createStyleState > does not
  persist a style that came from a link"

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
| Verified     | read, 2026-12-10                                                                                                                                          |
| Status       | tested                                                                                                                                                    |

**Tests**

- gui — `packages/ui/tests/e2e/chrome.spec.ts` — "RISK-pkg-ui-07 chrome > a rejected clipboard write
  reads as a failure, never as success"

### RISK-pkg-ui-08 — The shell's shortcut dispatcher fires while a field is focused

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
| Verified     | read, 2026-12-04                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-58 guards > does nothing
  while typing in a field"
- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "RISK-app-pyr-58 guards > does nothing
  while an export dialog is open"

> The separate `isTypingTarget` guard inside `bindKeymap` is not what these cases prove: the shell
> returns before the keymap runs, so removing the keymap's clauses leaves them green. Its standalone
> contract is recorded as `RISK-pkg-ui-16`.

### RISK-pkg-ui-09 — Escape commits an inline edit instead of cancelling

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                           |
| Failure      | The inline editor treats `Escape` as a commit (or a blur as a drop), so the value the user meant to discard is written, or the value they typed is lost.         |
| Impact       | 3 (Moderate): the model takes an unwanted edit or loses a wanted one; undo or retyping recovers.                                                                 |
| Likelihood   | 3 (Possible): every Escape and every click-away.                                                                                                                 |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-pkg-ui-09`                                                                                                                                                  |
| Red if       | Escape writes the field, or losing focus does not commit it.                                                                                                     |
| Mutation     | (1) In `inline-text`'s keydown, call `finish(true)` for Escape instead of `finish(false)`; (2) make the blur handler call `finish(false)` instead of committing. |
| Verified     | read, 2026-12-10                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- gui — `packages/ui/tests/e2e/inline-editor.spec.ts` — "RISK-pkg-ui-09 finishing an edit > Escape
  cancels: no write, and the app is asked to repaint"
- gui — `packages/ui/tests/e2e/inline-editor.spec.ts` — "RISK-pkg-ui-09 finishing an edit > losing
  focus commits instead of dropping the edit"

### RISK-pkg-ui-10 — An outside press commits the picker twice or destroys the editor it opens

| Field        | Value                                                                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                                                                                                           |
| Failure      | The picker's dismissal commits synchronously, so a press on an editable target both commits the colour and re-renders the canvas under the inline editor that the same press is opening; the editor anchors to a detached node or commits twice. |
| Impact       | 3 (Moderate): the inline edit is lost or the picker's colour is applied twice; clicking again and re-picking recovers.                                                                                                                           |
| Likelihood   | 3 (Possible): every press from the picker onto a label or notes field.                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                           |
| Requirements | `REQ-pkg-ui-10`                                                                                                                                                                                                                                  |
| Red if       | A press on an editable target fires `onChange`, or two `onChange`s fire for one outside press.                                                                                                                                                   |
| Mutation     | (1) In `color-picker/index.ts`'s `dismiss`, call `options.onChange()` before the `isEditableTarget` early return instead of in the deferred `setTimeout`; (2) also call it synchronously for an outside press while keeping the deferred call.   |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                           |

**Tests**

- gui — `packages/ui/tests/e2e/color-picker.spec.ts` — "RISK-pkg-ui-10 commits and dismissal > a
  press on an editable target closes it WITHOUT committing"
- gui — `packages/ui/tests/e2e/color-picker.spec.ts` — "RISK-pkg-ui-10 commits and dismissal > an
  outside press commits exactly once"

### RISK-pkg-ui-11 — Adding or removing a stop leaves the ramp outside its bounds

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                                    |
| Failure      | The Gradient tab seeds an Add from `target.gradientColors ?? []` (or removes past the floor), so the first press on a style-default shape stores a one-stop black list or the row and the model disagree. |
| Impact       | 3 (Moderate): the ramp does not deepen or disappears; re-picking the gradient recovers.                                                                                                                   |
| Likelihood   | 2 (Unlikely): needs the style-default path the regression came from; every Add/Remove on a gradient shape takes it.                                                                                       |
| Tier         | medium                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-ui-10`                                                                                                                                                                                           |
| Red if       | Adding a stop to a shape with no stored stops stores `['#000000']`, or the stored list leaves 2–8.                                                                                                        |
| Mutation     | Seed `addStop` from `target.gradientColors ?? []` instead of the shown ramp.                                                                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                    |

**Tests**

- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "RISK-pkg-ui-11 fill stop edits > never
  stores a placeholder black or a list outside the stop bounds when added twice"
- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "RISK-pkg-ui-11 fill stop edits > adds a
  stop to the ramp the row shows for a style-default shape"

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

- unit — `packages/ui/tests/unit/ui.test.ts` — "RISK-pkg-ui-12 normalizeFilename > strips path
  separators and reserved characters" → remove
- unit — `packages/ui/tests/unit/ui.test.ts` — "RISK-pkg-ui-12 normalizeFilename > keeps an
  extension already present, case-insensitively" → remove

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

- gui — `packages/ui/tests/e2e/export.spec.ts` — "RISK-pkg-ui-13 export dialog > a shown preview is
  released when the dialog closes" → remove

### RISK-pkg-ui-14 — Undo restores a rejected snapshot or keeps a stale redo branch

| Field        | Value                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                   |
| Failure      | `SnapshotHistory.step` moves the index before the parser revalidates a snapshot, or a new push keeps the redo tail, so undo installs a rejected state or redo offers a branch that no longer follows the current model. |
| Impact       | 3 (Moderate): the model jumps to an invalid or abandoned state; another undo/redo or reload recovers.                                                                                                                   |
| Likelihood   | 2 (Unlikely): needs a corrupt snapshot or an undo followed by a new edit.                                                                                                                                               |
| Tier         | medium                                                                                                                                                                                                                  |
| Requirements | `REQ-pkg-ui-01`                                                                                                                                                                                                         |
| Red if       | A failed parse still moves `canRedo`/`canUndo`, or a push after undo leaves a redo step available.                                                                                                                      |
| Mutation     | (1) Move `this.index = target` above the `this.parse(...)` call in `SnapshotHistory.step`; (2) remove the `this.snapshots.splice(this.index + 1)` call from `push`.                                                     |
| Verified     | read, 2026-12-10                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                  |

**Tests**

- unit — `packages/ui/tests/unit/history.test.ts` — "RISK-pkg-ui-14 SnapshotHistory > leaves the
  position untouched when a snapshot fails to parse"
- unit — `packages/ui/tests/unit/history.test.ts` — "RISK-pkg-ui-14 SnapshotHistory > drops the redo
  tail when a new state is pushed"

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

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                        |
| Failure      | The dialog restores every `data-export-option` box to its markup default instead of the stored choice, so a title the author unchecked comes back checked on the next open and the next download includes it. |
| Impact       | 3 (Moderate): the exported file contains text the author removed; reopening and unchecking again, then exporting, recovers.                                                                                   |
| Likelihood   | 3 (Possible): every reopen of a dialog whose option was changed hits it.                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                        |
| Requirements | `REQ-pkg-ui-15`                                                                                                                                                                                               |
| Red if       | An option stored as false opens checked on the next open.                                                                                                                                                     |
| Mutation     | Replace `storedOption(settings, id) ?? input.defaultChecked` with `input.defaultChecked` in `show()`.                                                                                                         |
| Verified     | read, 2026-12-03                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                        |

**Tests**

- gui — `packages/ui/tests/e2e/export.spec.ts` — "RISK-pkg-ui-22 export options beyond the legend >
  defaults a title option to checked, refreshes on change, and persists the choice"
- gui — `packages/ui/tests/e2e/export.spec.ts` — "RISK-pkg-ui-22 export options beyond the legend >
  restores a stored choice for an option id it does not know by name"

### RISK-pkg-ui-23 — The debounce or flush contract is lost

| Field        | Value                                                                                                                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                                                                                         |
| Failure      | A burst of edits writes to the URL once per change instead of once per debounce window, a flush is followed by the write it was meant to replace, or a copy-link reads the URL before an async write has updated it — so a drag sprays history-sized writes or a copied link is one edit stale. |
| Impact       | 3 (Moderate): the URL is written repeatedly, or a copied link is one edit stale; a fresh copy or a later write recovers.                                                                                                                                                                        |
| Likelihood   | 3 (Possible): copy-link is pressed while a write is pending — a normal but uncommon sequence; the same debounce window is what a drag reschedules.                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-ui-07`                                                                                                                                                                                                                                                                                 |
| Red if       | A burst of edits inside one debounce window writes to the URL more than once, a flush is followed by the write it was meant to replace, or a copy-link reads the URL before an async write settles.                                                                                             |
| Mutation     | In `schedule`, drop the `cancel()` so each change queues its own write; in `flush`, drop the `cancel()` so the scheduled write still fires; in `runWrite`, change `await options.write()` to `void options.write()`.                                                                            |
| Verified     | probe (throwaway runWrite no-await edit, pnpm --filter @repo/ui exec vitest run tests/unit/url-sync.test.ts, red; earlier debounce/flush probe), 2026-12-04                                                                                                                                     |
| Status       | tested                                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `packages/ui/tests/unit/url-sync.test.ts` — "RISK-pkg-ui-23 createUrlSync > replaces a
  pending write instead of queueing one per change"
- unit — `packages/ui/tests/unit/url-sync.test.ts` — "RISK-pkg-ui-23 createUrlSync > writes
  immediately on flush and cancels the pending write"
- unit — `packages/ui/tests/unit/url-sync.test.ts` — "RISK-pkg-ui-23 createUrlSync > resolves the
  flush only once an async write has finished"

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

| Field        | Value                                                                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                                                                                                        |
| Failure      | A download from one builder overwrites the shared settings record without merging, so an option or legacy field the other builder stored is erased and its next export silently drops — or re-adds — a section the author set. |
| Impact       | 3 (Moderate): the next export from the other dialog includes or omits a section the author had set; reopening and re-setting it recovers.                                                                                      |
| Likelihood   | 3 (Possible): any download from the other builder after a customisation.                                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                                                         |
| Requirements | `REQ-pkg-ui-02`                                                                                                                                                                                                                |
| Red if       | A write from one dialog drops an option id or legacy field another dialog stored, or carries a hand-edited non-record `optionValues` forward instead of replacing it.                                                          |
| Mutation     | (1) In `write`, persist `{ ...settings }` instead of `{ ...existing, ...settings }`; (2) carry `existing.optionValues` through without the `storedBooleans` filter and the presence branch.                                    |
| Verified     | read, 2026-12-10                                                                                                                                                                                                               |
| Status       | tested                                                                                                                                                                                                                         |

**Tests**

- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 createExportSettingsStore
  merges the persisted record > keeps an option id and legacy field another dialog wrote"
- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 createExportSettingsStore
  merges the persisted record > drops a stored non-boolean entry and overwrites a present id"
- unit — `packages/ui/tests/unit/settings.test.ts` — "RISK-pkg-ui-01 createExportSettingsStore
  merges the persisted record > clears a stored non-record option field"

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
| Red if       | A move shorter than the threshold fires `onMove` or reports `hasMoved: true`, or a move before the threshold is reported as the start of the drag.    |
| Mutation     | In `state`, set `isMoved = true` on every move instead of only once `Math.hypot(dx, dy) >= threshold`.                                                |
| Verified     | read, 2026-12-10                                                                                                                                      |
| Status       | tested                                                                                                                                                |

**Tests**

- gui — `packages/ui/tests/e2e/gesture.spec.ts` — "RISK-pkg-ui-21 gestures > a move under the
  threshold is a click: no onMove, and onEnd reports hasMoved false"
- gui — `packages/ui/tests/e2e/gesture.spec.ts` — "RISK-pkg-ui-21 gestures > crossing the threshold
  turns it into a drag, from the first move past it"
