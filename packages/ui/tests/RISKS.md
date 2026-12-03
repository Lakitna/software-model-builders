# Risks — ui (`ui`)

The shared chrome contract every builder composes: history, URL state, settings, gestures, the
inline editor, the colour picker, the export dialogs and the copy control. App editors and renderers
live in their app's ledger; this file owns the shared behaviour they all inherit.

Medium+ totals: 14 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk             | Tier   | Kind    | Status |
| ---------------- | ------ | ------- | ------ |
| `RISK-pkg-ui-01` | high   | storage | tested |
| `RISK-pkg-ui-02` | medium | export  | tested |
| `RISK-pkg-ui-03` | medium | export  | tested |
| `RISK-pkg-ui-04` | medium | storage | tested |
| `RISK-pkg-ui-05` | medium | storage | tested |
| `RISK-pkg-ui-06` | medium | render  | tested |
| `RISK-pkg-ui-07` | high   | editor  | tested |
| `RISK-pkg-ui-08` | medium | editor  | tested |
| `RISK-pkg-ui-09` | medium | editor  | tested |
| `RISK-pkg-ui-10` | medium | editor  | tested |
| `RISK-pkg-ui-11` | medium | editor  | tested |
| `RISK-pkg-ui-12` | low    | export  | tested |
| `RISK-pkg-ui-13` | low    | export  | tested |
| `RISK-pkg-ui-14` | medium | model   | tested |
| `RISK-pkg-ui-15` | medium | model   | tested |
| `RISK-pkg-ui-16` | low    | editor  | gap    |
| `RISK-pkg-ui-17` | medium | export  | tested |

### RISK-pkg-ui-01 — A corrupt stored export record breaks the settings dialog

| Field        | Value                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                               |
| Failure      | A missing, partial, corrupt or foreign-version export record makes the settings store throw or hands a field back as live settings, so the dialog opens broken or on garbage instead of its defaults. |
| Impact       | 4 (Major): the dialog reads the store on open, so the throw blocks export until storage is cleared by hand.                                                                                           |
| Likelihood   | 2 (Unlikely): a corrupt record needs an interrupted write or a hand edit.                                                                                                                             |
| Tier         | high                                                                                                                                                                                                  |
| Requirements | `REQ-pkg-ui-02`                                                                                                                                                                                       |
| Red if       | A corrupt JSON record or a non-object payload is handed back as live settings instead of the defaults, or a junk field replaces a valid one.                                                          |
| Mutation     | In `validateExportSettings`, return `stored as Partial<ExportSettingsBase>` without the field guards.                                                                                                 |
| Verified     | read, 2026-12-01                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                |

**Tests**

- unit — `packages/ui/tests/unit/settings.test.ts` — "REQ-pkg-ui-02 validateExportSettings >
  replaces junk field by field, keeping the valid ones"
- unit — `packages/ui/tests/unit/settings.test.ts` — "REQ-pkg-ui-02 createExportSettingsStore >
  survives corrupt JSON and non-object payloads"
- unit — `packages/ui/tests/unit/settings.test.ts` — "REQ-pkg-ui-02 createExportSettingsStore >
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

- unit — `packages/ui/tests/unit/png-size.test.ts` — "REQ-pkg-ui-03 pngExportSize > reports the
  capped size rather than the request"
- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "REQ-06 PNG size hint > the downloaded file
  is exactly the size the hint promised"

### RISK-pkg-ui-03 — The export dialog grows when the preview lands

| Field        | Value                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                                                    |
| Failure      | `reservePreviewHeight` leaves the strip at its CSS minimum, so the preview's arrival grows a vertically centred dialog and moves Download/Cancel under the pointer; the click hits the backdrop and dismisses the dialog. |
| Impact       | 3 (Moderate): the export is silently lost; reopening and downloading again recovers.                                                                                                                                      |
| Likelihood   | 2 (Unlikely): a regression in the reservation; every dialog open goes through it.                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-ui-04`                                                                                                                                                                                                           |
| Red if       | The preview strip's or the Download button's bounding box changes after the preview image becomes visible.                                                                                                                |
| Mutation     | Make `reservePreviewHeight` return without setting `strip.style.minHeight`.                                                                                                                                               |
| Verified     | read, 2026-12-01 (gui probe owed)                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                    |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/export.spec.ts` — "REQ-06 export dialogs > keeps the dialog
  still while the preview arrives"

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

- unit — `packages/ui/tests/unit/hash-state.test.ts` — "REQ-pkg-ui-06 createHashState read > reports
  an undecodable payload as present with no model"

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

- unit — `packages/ui/tests/unit/url-sync.test.ts` — "REQ-pkg-ui-07 createUrlSync pending signal >
  stays pending when a newer write is scheduled while one is in flight"
- unit — `packages/ui/tests/unit/url-sync.test.ts` — "REQ-pkg-ui-07 createUrlSync pending signal >
  reports the flush as pending until its write resolves"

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
| Mutation     | In `pickStyleId`, return `storedId ?? linkStyleId ?? defaultId`.                                                                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                        |

**Tests**

- unit — `packages/ui/tests/unit/style-state.test.ts` — "REQ-pkg-ui-05 pickStyleId > prefers the
  link over the stored preference and the default"
- unit — `packages/ui/tests/unit/style-state.test.ts` — "REQ-pkg-ui-05 createStyleState > does not
  persist a style that came from a link"

### RISK-pkg-ui-07 — A failed copy looks like success, or copies a stale URL

| Field        | Value                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                                         |
| Failure      | `createShareMenu` shows `Copied!` when the clipboard or the `prepare()` flush rejects, or writes the URL before the pending model write has landed, so the user shares a stale or broken link. |
| Impact       | 4 (Major): the share link is the save file; a stale or false-success copy loses the current model for the recipient, and a fresh copy after noticing recovers.                                 |
| Likelihood   | 2 (Unlikely): needs a clipboard rejection or a rate-limited `replaceState`.                                                                                                                    |
| Tier         | high                                                                                                                                                                                           |
| Requirements | `REQ-pkg-ui-14`                                                                                                                                                                                |
| Red if       | A rejected clipboard write reports `Copied!`, or the copied URL does not contain the edit whose write is still pending.                                                                        |
| Mutation     | In the `catch`, call `flashButton(copyButton, 'Copied!')` instead of `'Copy failed'`.                                                                                                          |
| Verified     | read, 2026-12-01 (gui probe owed)                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                         |

**Tests**

- gui — `packages/ui/tests/e2e/chrome.spec.ts` — "REQ-pkg-ui-14 chrome > a rejected clipboard write
  reads as a failure, never as success"
- gui — `packages/ui/tests/e2e/chrome.spec.ts` — "REQ-pkg-ui-14 chrome > copying prepares the URL
  before it writes, then reports success"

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
| Verified     | read, 2026-12-01 (gui probe owed)                                                                                                                               |
| Status       | tested                                                                                                                                                          |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "REQ-04 guards > does nothing while typing
  in a field"
- gui — `apps/test-pyramid/tests/e2e/keyboard.spec.ts` — "REQ-04 guards > does nothing while an
  export dialog is open"

> The separate `isTypingTarget` guard inside `bindKeymap` is not what these cases prove: the shell
> returns before the keymap runs, so removing the keymap's clauses leaves them green. Its standalone
> contract is recorded as `RISK-pkg-ui-16`.

### RISK-pkg-ui-09 — Escape commits an inline edit instead of cancelling

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                   |
| Failure      | The inline editor treats `Escape` as a commit (or a blur as a drop), so the value the user meant to discard is written, or the value they typed is lost. |
| Impact       | 3 (Moderate): the model takes an unwanted edit or loses a wanted one; undo or retyping recovers.                                                         |
| Likelihood   | 3 (Possible): every Escape and every click-away.                                                                                                         |
| Tier         | medium                                                                                                                                                   |
| Requirements | `REQ-pkg-ui-09`                                                                                                                                          |
| Red if       | Escape writes the field, or losing focus does not commit it.                                                                                             |
| Mutation     | In `inline-text`'s keydown, call `finish(true)` for Escape instead of `finish(false)`.                                                                   |
| Verified     | read, 2026-12-01 (gui probe owed)                                                                                                                        |
| Status       | tested                                                                                                                                                   |

**Tests**

- gui — `packages/ui/tests/e2e/inline-editor.spec.ts` — "REQ-pkg-ui-09 finishing an edit > Escape
  cancels: no write, and the app is asked to repaint"
- gui — `packages/ui/tests/e2e/inline-editor.spec.ts` — "REQ-pkg-ui-09 finishing an edit > losing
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
| Mutation     | In `color-picker/index.ts`'s `dismiss`, call `options.onChange()` immediately instead of in the deferred `setTimeout`.                                                                                                                           |
| Verified     | read, 2026-12-01 (gui probe owed)                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                           |

**Tests**

- gui — `packages/ui/tests/e2e/color-picker.spec.ts` — "REQ-pkg-ui-10 commits and dismissal > a
  press on an editable target closes it WITHOUT committing"
- gui — `packages/ui/tests/e2e/color-picker.spec.ts` — "REQ-pkg-ui-10 commits and dismissal > an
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

- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "REQ-pkg-ui-10 fill stop edits > never
  stores a placeholder black or a list outside the stop bounds when added twice"
- unit — `packages/ui/tests/unit/fill-controls.test.ts` — "REQ-pkg-ui-10 fill stop edits > adds a
  stop to the ramp the row shows for a style-default shape"

### RISK-pkg-ui-12 — A typed file name keeps a path separator or loses its extension

| Field        | Value                                                                     |
| ------------ | ------------------------------------------------------------------------- |
| Kind         | export                                                                    |
| Failure      | `normalizeFilename` leaves `\ / : * ? " < >                               | ` in the name or appends a second extension, so the download is rejected by the OS or saved under the wrong type. |
| Impact       | 2 (Minor): the user renames the file or downloads again; no work is lost. |
| Likelihood   | 2 (Unlikely): needs a typed path character or a hand-typed extension.     |
| Tier         | low                                                                       |
| Requirements | `REQ-pkg-ui-08`                                                           |
| Red if       | `normalizeFilename('a/b\\c:d*e?f"g<h>i                                    | j', fallback, 'png')`keeps any reserved character, or`named.PNG`becomes`named.PNG.png`.                           |
| Mutation     | Remove the `.replaceAll(/[\\/:*?"<>                                       | ]/gu, '')`call from`normalizeFilename`.                                                                           |
| Verified     | read, 2026-12-01                                                          |
| Status       | tested                                                                    |

**Tests**

- unit — `packages/ui/tests/unit/ui.test.ts` — "REQ-pkg-ui-08 normalizeFilename > strips path
  separators and reserved characters"
- unit — `packages/ui/tests/unit/ui.test.ts` — "REQ-pkg-ui-08 normalizeFilename > keeps an extension
  already present, case-insensitively"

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
| Verified     | read, 2026-12-01 (gui probe owed)                                                                                                                                   |
| Status       | tested                                                                                                                                                              |

**Tests**

- gui — `packages/ui/tests/e2e/export.spec.ts` — "REQ-pkg-ui-13 export dialog > a shown preview is
  released when the dialog closes"
- gui — `apps/test-pyramid/tests/e2e/export.spec.ts` — "REQ-06 PNG dialog > releases the preview
  blob when the dialog closes"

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
| Mutation     | Move `this.index = target` above the `this.parse(...)` call in `SnapshotHistory.step`.                                                                                                                                  |
| Verified     | read, 2026-12-01                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                  |

**Tests**

- unit — `packages/ui/tests/unit/history.test.ts` — "REQ-pkg-ui-01 SnapshotHistory > leaves the
  position untouched when a snapshot fails to parse"
- unit — `packages/ui/tests/unit/history.test.ts` — "REQ-pkg-ui-01 SnapshotHistory > drops the redo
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

- unit — `packages/ui/tests/unit/model-history.test.ts` — "REQ-pkg-ui-01 createModelHistory > undo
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
| Verified     | read, 2026-12-01                                                                                                                                                                                                               |
| Status       | gap                                                                                                                                                                                                                            |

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

- unit — `packages/ui/tests/unit/download.test.ts` — "REQ-pkg-ui-11 triggerDownload > keeps the
  object URL alive for a full 60 seconds after the click"
