# Requirements → test traceability

What `@repo/ui` promises: the browser-side chrome that every builder shares — history, settings,
style and hash state, URL sync, export plumbing, and the two components with a life of their own
(the colour picker and the inline text editor). What is app-specific (which shape is selected, what
a commit does to a canvas, how a toolbar survives a repaint) stays with the apps.

**Tiers.**

| Tier      | Tool                                     | Location      | Encodes                                                       |
| --------- | ---------------------------------------- | ------------- | ------------------------------------------------------------- |
| Unit      | vitest (`node`)                          | `tests/unit/` | Every pure rule below: stores, codecs, maths, size decisions. |
| Component | Playwright (Chromium), one page per spec | `tests/e2e/`  | The picker's and the editor's DOM contract.                   |
| GUI       | Playwright (Chromium + Firefox), in apps | app suites    | That an app wires these pieces to its own model correctly.    |

The component tier keeps **one page per spec file** and resets the harness between tests (`#reset`):
a browser context per test is the expensive part of a component suite and buys nothing here.

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — Snapshot history

- `SnapshotHistory` keeps a bounded stack (oldest dropped at the limit), clears the redo branch on a
  new snapshot, and reports undo/redo availability honestly at both ends.

### REQ-02 — Export settings

- `clampPngWidth` snaps a requested width into the supported range and step; `pngWidthOr` reads a
  usable width or falls back.
- Stored settings are untrusted: a missing, partial, corrupt or foreign-version record yields
  defaults rather than a broken dialog.
- `createExportSettingsStore` persists format, colour mode, transparency, legend and width per
  dialog key (`model-builders:png-export`, `-svg-export`) and never throws when storage is
  unavailable.

### REQ-03 — PNG sizing

- `pngScaleForWidth` and `pngExportSize` decide the real output: a raster is capped at the maximum
  scale, so a narrow sheet asked for a huge width produces the largest honest size instead of a lie.
- The numbers the size hint shows are the numbers the produced file has.

### REQ-04 — The preview strip never lets a dialog reflow

- `rasterPreviewHeight` / `vectorPreviewHeight` reserve the strip's height before an async preview
  arrives. A dialog that grew when its preview landed used to move its own buttons under the pointer
  — the click then hit the backdrop and dismissed the dialog.

### REQ-05 — Style state

- `pickStyleId` resolves in one order everywhere: a valid style id in the URL wins for that load,
  then the stored preference, then the default; the URL never overwrites the stored choice.
- `createStyleState` applies a style's chrome tokens for the active theme and persists a user pick.

### REQ-06 — Hash state

- `createHashState` owns `#p=` and `#s=`: it reads them at call time (so tests can stub `location`),
  writes with `replaceState` (no history entries), omits the default style so links stay short, and
  treats a `#s=`-only URL as "no model" rather than as corruption.

### REQ-07 — URL sync

- Edits are debounced into one write at a time and never push history.
- `onPendingChange` reports `pending` while a write is queued or in flight and `current` once it has
  landed, which is what makes the apps' e2e suites deterministic instead of polling `location.hash`.

### REQ-08 — File names

- `normalizeFilename` trims whitespace, strips path separators and reserved characters, appends the
  extension case-insensitively, and falls back to a default when nothing usable remains.

### REQ-09 — Inline text editor

- One editor at a time, centred on the text it edits, focused without a second click; the whole
  value selected for a single line, the caret at the end for a multi-line field.
- `Enter` commits a single-line field; in a multi-line field `Enter` inserts a line break and
  `Ctrl`/`Cmd` + `Enter` commits. `Escape` cancels (the owner is asked to repaint), losing focus
  commits.
- Typing never reaches the canvas, which listens for shortcuts (delete, arrows, undo).

### REQ-10 — Colour picker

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

### REQ-11 — Sheet export plumbing

- `createSheetExporter` asks the caller to render only when it needs content: measuring for a size
  hint must not pay for a full render.
- The dialogs and panels own their own wiring; what they export and which sheet they export stay app
  decisions.

## Traceability

| REQ | Suite                              | Representative tests                                                                                                                                                                                                                       |
| --- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 01  | `tests/unit/history.test.ts`       | `SnapshotHistory`                                                                                                                                                                                                                          |
| 02  | `tests/unit/settings.test.ts`      | `clampPngWidth` · `stored-value guards` · `validateExportSettings` · `pngWidthOr` · `createExportSettingsStore`                                                                                                                            |
| 03  | `tests/unit/png-size.test.ts`      | `pngScaleForWidth` · `pngExportSize`                                                                                                                                                                                                       |
| 04  | `tests/unit/preview-strip.test.ts` | `rasterPreviewHeight` · `vectorPreviewHeight`                                                                                                                                                                                              |
| 05  | `tests/unit/style-state.test.ts`   | `pickStyleId` · `createStyleState`                                                                                                                                                                                                         |
| 06  | `tests/unit/hash-state.test.ts`    | `createHashState read` · `createHashState write`                                                                                                                                                                                           |
| 07  | `tests/unit/url-sync.test.ts`      | `createUrlSync` · `createUrlSync pending signal`                                                                                                                                                                                           |
| 08  | `tests/unit/ui.test.ts`            | `normalizeFilename`                                                                                                                                                                                                                        |
| 09  | `tests/e2e/inline-editor.spec.ts`  | `an input centred on the text…` · `a textarea… caret at the end` · `typing … never reaches the canvas` · `Escape cancels…` · `losing focus commits…`                                                                                       |
| 10  | `tests/unit/color-model.test.ts`   | `didLoadColour` · `channel patches` · `textOf` · `trackStrings` · `readStoredTab`                                                                                                                                                          |
| 10  | `tests/unit/fill-tab.test.ts`      | `firstFillTab`                                                                                                                                                                                                                             |
| 10  | `tests/e2e/color-picker.spec.ts`   | `opens with the fill tabs…` · `a slider drag repaints live and never commits` · `Escape applies…` · `an outside press commits exactly once` · `a press on an editable target closes it WITHOUT committing` · `the trigger shows the fill…` |
| 11  | `tests/unit/sheet-export.test.ts`  | `createSheetExporter.measureSheet`                                                                                                                                                                                                         |

`chrome.css`, `app-shell.html` and the dialog panels are excluded from these tiers on purpose: they
are markup and layout, and each app's visual, accessibility and export suites assert them where they
are actually painted.
