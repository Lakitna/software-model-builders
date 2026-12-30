# Requirements — app shell (generic)

What every builder app inherits from the shared shell: `packages/ui/src/app-shell.html` and its
modules (`builder-app.ts`, `builder-styles.ts`, `theme-toggle.ts`, `share-menu.ts`, the export
dialogs), over `packages/theme` and `packages/styles`.

Ids here are generic and carry no tag; app requirements are `REQ-app-<name>-NN` and package
requirements `REQ-pkg-<name>-NN`. An app's `tests/REQUIREMENTS.md` cites these ids and lists only
what it does differently, and the tests are the evidence: a spec's `describe` name carries the id it
proves.

### REQ-01 — Light/dark theme

- A header control toggles between light and dark; the icon is `🌙` in light and `☀️` in dark, and
  its tooltip and accessible name both name the action (`Switch to dark mode` /
  `Switch to light mode`).
- Toggling re-applies the active style's chrome tokens (surface/text/accent follow the theme).
- The theme is chrome, not model data: never in the URL hash, never in a payload.
- Storage key, boot before first paint and the system-preference fallback: `REQ-pkg-theme-01`,
  `REQ-pkg-theme-02`.

### REQ-02 — Style menu

- The menu lists the registry's styles in registry order, marks the active entry, shows up to four
  palette swatches per entry and reflects the current theme whenever it is opened; the header button
  reads `Style: <name> ▾`.
- Selecting a style repaints the canvas **and** the chrome.
- The style travels in `#s=`, omitted for the default style. A stored style is restored, a URL style
  wins for that load without overwriting it, an unknown `#s=` is ignored, and removing `#s=`
  restores the stored/default style.
- Registry, ids and tokens: `REQ-pkg-styles-01`, `REQ-pkg-styles-02`; the hash: `REQ-pkg-ui-06`.

### REQ-03 — Toolbar and history

- The toolbar sits directly above the canvas and exposes `role="toolbar"`.
- Undo and redo are always present and reflect whether an undo/redo is possible.
- Applying a preset replaces the model in one step, clears the selection, resets the select to its
  placeholder and is undoable. The app supplies the preset list.
- Style and Share are plain disclosures: `aria-expanded` and `aria-controls` onto a popup with
  `role="group"` and an accessible name (no `aria-haspopup`).
- The history mechanism itself is `REQ-pkg-ui-01` and `REQ-pkg-ui-07`.

### REQ-04 — Keyboard

- `Ctrl`/`Cmd` + `Z` undoes; `Ctrl`/`Cmd` + `Shift` + `Z` and `Ctrl`/`Cmd` + `Y` redo.
- `Escape` closes the style menu first, then the share menu, then clears the selection.
- Shortcuts do nothing while typing in a field, while an inline editor is focused, and while a
  dialog is open.
- What an object-level shortcut acts on (Delete, arrow nudges) is the app's.

### REQ-05 — Sharing via URL

- **Copy link** copies a URL that reproduces the model and style, flashing `Copied!` (or
  `Copy failed` when the clipboard rejects); the menu closes on outside click, `Escape` and after
  copying.
- The URL tracks edits with `replaceState` — no history entries — and the app's own writes never
  trigger a spurious reload.
- Encoding (`#p=` / `#s=`), the pending/current signal and the envelope: `REQ-pkg-ui-06`,
  `REQ-pkg-ui-07` and `REQ-pkg-builder-03`.

### REQ-06 — Export dialogs

- The share menu offers `Download .svg…` and `Download .png…`; each opens a modal with a live
  preview, colour mode (independent of the app theme), transparent background, file name and Cancel.
- PNG adds a target width (120–8000 px, default 1500, step 10) and a size hint whose numbers match
  the dimensions of the file it produces, saying so when the 10× raster cap bites.
- The SVG is standalone: no editing overlays, the attribution URL kept, the style's faces embedded
  as base64 `@font-face` data URIs (a style that ships no faces carries none). The PNG is rasterised
  at the requested width without tainting the canvas.
- Every text node in the file names its face — a label included — so nothing a viewer paints depends
  on a page it does not have (`REQ-pkg-svg-05`).
- Settings persist per dialog; Cancel and backdrop close without exporting; closing releases the
  preview blob URL; a failed export is announced in the warning banner; global shortcuts are inert
  while a dialog is open.
- Mechanics: `REQ-pkg-ui-02` … `REQ-pkg-ui-04`, `REQ-pkg-ui-08`, `REQ-pkg-ui-11`; the embedded
  faces: `REQ-pkg-fonts-01`, `REQ-pkg-fonts-02`.

### REQ-07 — Chrome accessibility and house rules

- Target **WCAG 2.2 Level AA**: every control exposes a role and an accessible name, icon-only
  buttons carry an `aria-label`, dialog fields have visible labels, text meets 4.5:1 (3:1 for large
  text) in both themes, every control is keyboard reachable and operable in a sensible order with a
  visible focus indicator, every pointer target is at least 24 × 24 CSS px, and asynchronous status
  messages are announced by an alert live region.
- **House rules (owner has dyslexia):** no all-caps text, letter spacing ≤ 0.2 px, emphasis from
  weight and colour blocks rather than tracking, nothing justified.
- The High contrast style targets AAA (7:1) where reasonable; per-style contrast claims are
  `REQ-pkg-styles-07`.
- Canvas objects are pointer-operated by design: each app states its own selection, target-size and
  keyboard claims for them.

### REQ-08 — WYSIWYG canvas sizing

- The canvas shows the sheet at its intrinsic (export) size — 1:1, never downscaled — so on-screen
  text and rules match what a download produces.
- The canvas column has one fixed width per app (`REQ-pkg-styles-02`). When the window is narrower
  than it, the canvas frame (`.layout`) scrolls horizontally instead of shrinking the sheet; the
  page itself does not scroll sideways.

### REQ-09 — Visual regression baselines

- Characterization only, never a statement of desired behaviour.
- Baselines live beside the spec that owns them, folded by browser
  (`__screenshots__/<browser>/<spec>/`), and are re-seeded only in a deliberate, reviewed commit —
  never inside a refactor.
- The visual suite runs on **both** engines, which is what makes its cross-engine comparison
  meaningful; Firefox additionally runs only the app's `crossEngineSpecs` opt-ins where the engine
  is the subject (`apps/test-pyramid` `downloads.spec.ts`, `apps/shift-left-right`
  `export.spec.ts`), and every other spec runs on Chromium alone (`crossEngineSpecs` in
  `@repo/app-test-config`), because engine-agnostic behaviour does not need a second browser and the
  GUI budget is absolute.
- Which states are captured is the app's, and its own `REQUIREMENTS.md` says so.
