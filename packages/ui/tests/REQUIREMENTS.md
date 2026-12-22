# Requirements — pkg-ui

### REQ-pkg-ui-01 — Snapshot history

- `SnapshotHistory` keeps a bounded stack (oldest dropped at the limit), clears the redo branch on a
  new snapshot, and reports undo/redo availability honestly at both ends.
- `createModelHistory` applies a step: `push`/`reset`, `undo`/`redo` through the app's own
  `parse`/`getModel`/`setModel`, with a snapshot the parser rejects leaving the model untouched and
  firing no `onChange`, and the restored model installed before the repaint is requested.

### REQ-pkg-ui-02 — Export settings

- `clampPngWidth` snaps a requested width into the supported range and step; `pngWidthOr` reads a
  usable width or falls back.
- Stored settings are untrusted: a missing, partial, corrupt or foreign-version record yields
  defaults rather than a broken dialog.
- `createExportSettingsStore` persists format, colour mode, transparency, legend and width per
  dialog key (`model-builders:png-export`, `-svg-export`), merges the persisted record so an option
  id or legacy field another dialog wrote survives while the present dialog's values overwrite
  theirs, and never throws when storage is unavailable.

### REQ-pkg-ui-03 — PNG sizing

- `pngScaleForWidth` and `pngExportSize` decide the real output: a raster is capped at the maximum
  scale, so a narrow sheet asked for a huge width produces the largest honest size instead of a lie.
- The numbers the size hint shows are the numbers the produced file has.

### REQ-pkg-ui-04 — The preview strip never lets a dialog reflow

- `rasterPreviewHeight` / `vectorPreviewHeight` reserve the strip's height before an async preview
  arrives. A dialog that grew when its preview landed used to move its own buttons under the pointer
  — the click then hit the backdrop and dismissed the dialog.

### REQ-pkg-ui-05 — Style state

- `pickStyleId` resolves in one order everywhere: a valid style id in the URL wins for that load,
  then the stored preference, then the default; the URL never overwrites the stored choice.
- `createStyleState` applies a style's chrome tokens for the active theme and persists a user pick.

### REQ-pkg-ui-06 — Hash state

- `createHashState` owns `#p=` and `#s=`: it reads them at call time (so tests can stub `location`),
  writes with `replaceState` (no history entries), omits the default style so links stay short, and
  treats a `#s=`-only URL as "no model" rather than as corruption.

### REQ-pkg-ui-07 — URL sync

- Edits are debounced into one write at a time and never push history.
- `onPendingChange` reports `pending` while a write is queued or in flight and `current` once it has
  landed, which is what makes the apps' e2e suites deterministic instead of polling `location.hash`.

### REQ-pkg-ui-08 — File names

- `normalizeFilename` trims whitespace, strips path separators and reserved characters, appends the
  extension case-insensitively, and falls back to a default when nothing usable remains.

### REQ-pkg-ui-09 — Inline text editor

- One editor at a time, centred on the text it edits, focused without a second click; the whole
  value selected for a single line, the caret at the end for a multi-line field.
- `Enter` commits a single-line field; in a multi-line field `Enter` inserts a line break and
  `Ctrl`/`Cmd` + `Enter` commits. `Escape` cancels (the owner is asked to repaint), losing focus
  commits.
- Typing never reaches the canvas, which listens for shortcuts (delete, arrows, undo).

### REQ-pkg-ui-10 — Colour picker

- The colour model is pure: any CSS colour the parser accepts loads, channel patches clamp, the text
  forms agree with the active model, and the chosen model is remembered in
  `model-builders:color-model`.
- The picker opens on the tab matching what the shape paints, before the user has picked anything.
- Anatomy, geometry, commit and dismiss rules: one `onInput` per animation frame and exactly one
  `onChange` per commit (outside press, `Enter`, or `Escape` — which applies, it does not revert),
  no focus on open, draggable and viewport-anchored, and closing never scrolls the page.
- A press on an app's editable target closes the picker **without** committing, so the editor that
  press opens is not destroyed under itself.
- The trigger's swatch shows the real fill — solid, hatch tile or gradient ramp.
- Adding or removing a stop edits the ramp the Gradient tab shows — the shape's own stops, else the
  resolved style ramp — so every press keeps `gradientColors` within 2–8 and the row never disagrees
  with the model.

### REQ-pkg-ui-11 — Sheet export plumbing

- `createSheetExporter` asks the caller to render only when it needs content: measuring for a size
  hint must not pay for a full render.
- The dialogs and panels own their own wiring; what they export and which sheet they export stay app
  decisions.

### REQ-pkg-ui-12 — Pointer gestures

- `startGesture` tracks a pointerdown at window level until pointerup **or pointercancel**, and
  reports the total delta plus `hasMoved`.
- A move under the configured threshold is not a drag: `onMove` never fires for it, and `onEnd`
  still fires exactly once with `hasMoved: false`.
- `pointercancel` ends the gesture and detaches every listener, so a later pointerup anywhere on the
  page cannot finish a stale gesture.
- Each gesture starts from scratch: a new pointerdown begins with `hasMoved` false.

### REQ-pkg-ui-13 — Export dialogs

- `createExportDialog` shows the persisted settings on open (file name, colour mode, transparency,
  and the legend choice when the markup has that control), then focuses and selects the file name.
- The open hooks run in one order: `applyExtraSettings` (format-specific controls), `onBeforeOpen`
  (work that must land in the first painted frame), then `onOptionsChanged` (the first preview).
- A download normalises the file name against the caller's complete fallback (reserved path
  characters stripped, extension recognised case-insensitively), persists the merged settings,
  closes the dialog and reports them.
- Cancel, a backdrop press and a download all close the dialog and release the preview's blob URL,
  so a closed dialog holds no preview bytes.
- Any visual option change asks for a new preview.

### REQ-pkg-ui-14 — Chrome dropdowns

- A trigger toggles its menu and mirrors `aria-expanded`, so the disclosure state is never inferred
  from pixels.
- One document-level pointerdown closes any open menu whose wrapper does not contain the pointer,
  and only that menu.
- The share menu's copy button runs the app's `prepare` first (the pending URL write must land
  before the URL is read), then writes the location to the clipboard and reports the outcome on the
  button: `Copied!` or `Copy failed`. A failure must never look like success, and the menu closes
  after either.
- The button is restored (label and enabled state) so a second copy works.

### REQ-pkg-ui-15 — Export option controls beyond the legend

- Every `data-export-option` checkbox the markup offers is shown from the stored setting on open,
  defaulting to the markup's checked state when nothing is stored.
- A download reads each option's checked state into the common export values, so the choice is
  persisted beside the legend and the next open reflects it.
- A change to any such option asks for a new preview, exactly as the legend and transparency
  controls do.

### REQ-pkg-ui-16 — The harness pages link the shared chrome sheets

- Every page under `packages/ui/tests/e2e/` links exactly the sheets `CHROME_SHEETS` names, in the
  list's order. The copy entries in `packages/ui/tsdown.config.ts` derive from that list, so a page
  on a hand-maintained order would link a copied but unlinked sheet, or the old cascade after a
  reorder. A page's chrome `<link>` set and order are pinned to `CHROME_SHEETS` by a test.

### REQ-pkg-ui-17 — The canvas-pointer press skeleton

- Presses are handed to an ordered candidate list (`{ match, consume }`): the first candidate whose
  hit test matches consumes the press and no later candidate is consulted, while a press no
  candidate matches reaches the caller's unhandled action.
- A press inside the open inline editor (`.inline-editor`) is left to the browser; any other press
  with an editor open commits it before dispatch. `resolveTarget`'s second argument is true only
  when the open inline editor was committed before dispatch (a deferred press never reaches
  `resolveTarget`).
- A capture drag captures the pointer on the canvas, follows pointermove, commits once on pointerup,
  detaches its move/up/cancel listeners when it ends, and never commits on pointercancel.
- `pressCandidate` builds one `{ match, consume }` candidate from one hit test and one action, so
  both call the same hit test with the same target and pointer event and the action runs only with
  the value the hit test matched. The hit test receives `(target, event)`, so a target-only hit test
  is assignable too.
