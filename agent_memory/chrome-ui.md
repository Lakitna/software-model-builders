# Chrome / UI

Index and rules: `model-builders.md`. Header chrome, shell behaviour, the inline text editor and the
colour picker.

- **Header chrome is one row:** `.app-heading` = `.app-back` (icon-only link to `../`,
  `aria-label` + `title` "Back to all builders", 32px hit box) then `h1.app-title`; `.controls` sits
  opposite. The old `<nav class="app-nav">` was removed — do not bring it back (it pushed the fluid
  canvas down and cost the site suite a case).
- `styleState.applyChromeVars` writes the CSS vars on `:root` and `documentElement.dataset.style`
  (style-keyed chrome CSS); re-apply on theme toggle. Style dropdown beside the theme button
  (`#btn-style` / `#style-menu`, `.style-wrap`).
- `--accent-ink` is OPTIONAL (`button.primary`); `styles.css` defaults it to `#ffffff` and
  `applyChromeVars` REMOVEs it when a style omits it. Any light-accent style MUST define it — the
  draftsman white-on-paper bug.
- Contrast styles: `:root[data-style='contrast']` gets 2px borders and an INVERTED primary button
  (`background: var(--text); color: var(--surface)`, 21:1 either theme) because its accent only
  reached 3.5:1 with white ink. `validate.ts` checks fill-vs-ground 3:1 only for styles without
  outlines; run it in the browser via `?validate-styles`.
- Canvas sizing: `#graph-container` has `overflow: auto`, so a narrow column SCROLLS instead of
  downscaling — WYSIWYG with the exports. Do not reintroduce `max-width: 100%`.
- **Inline text editor** (ONE implementation, `@repo/ui`'s `createInlineTextEditor`): each app
  supplies only a `data-edit-field` → `{ value, multiline, write }` resolver; placement, focus
  timing, the one-open-at-a-time rule and the keyboard contract are shared. `Enter` commits a
  single-line field and is a line break in a multi-line one (`Ctrl`/`Cmd`+`Enter` commits); `Escape`
  cancels; blur commits. The input is centred on the text, and focus is deferred by a timeout
  because the opening mousedown is still dispatching. TRAPS: the cancel path must remove its
  listeners BEFORE `input.remove()` (removing a focused element fires `blur`, which would commit the
  cancel), and `createElement(multiline ? 'textarea' : 'input')` types as a union, so the handler
  needs an `instanceof KeyboardEvent` narrowing. Anything that opens the editor must resolve its
  element AFTER the last repaint — a node captured before a repaint measures 0×0 and parks the input
  at the canvas origin.
- **Colour picker** (ONE implementation, `@repo/ui`'s `createColorPicker`, styled in the chrome
  sheet; the native `<input type="color">` is gone from both apps). Contract: a `.color-trigger`
  button whose accessible name is the stable test hook (`Layer colour`, `Pattern colour`,
  `Curve colour`, `Gradient start`, …), a popover appended to `<body>` (never to a toolbar — the
  pyramid clears its toolbar with `textContent = ''`), removed on close so only one exists,
  `fixed`-positioned from the trigger or a supplied `anchor()` (the graph's legend swatch).
- Anatomy: 300px wide; a preview swatch (the colour at real alpha over the checkerboard) with the
  exact `rgb()`/`hsl()` readout, then presets, recents, the SV square, then one row per channel
  (label · slider · value · unit). **Tabs are `HSV` · `RGB` · `HSL`, HSV default**, hue and alpha
  rows permanent, the chosen model persisted in `model-builders:color-model`. Rows are grid
  `40px · 1fr · 52px · 10px`, 30px tracks with `cursor: ew-resize`, 30px preset chips, and the value
  column is three digits wide; `.color-text` needs `min-width: 0`. Opening focuses no input.
- Commits: an **outside press, `Enter` in a field, or `Escape` — which APPLIES, it does not revert**
  (`close({ restoreFocus: false })`, or the same `Enter` reopens the button). **A slider never
  commits:** `input` updates the model live and the close is the single history entry. Presets paint
  but never commit; recents are session-only (max 8). **The alpha row is the only opacity control**
  (it replaced both range sliders); stop pickers pass no `alpha`, so a custom-gradient shape has no
  opacity control — stated in both `REQUIREMENTS` files and asserted by a test.
- **A press on an editable target closes it WITHOUT committing:** `isEditableTarget` (each app
  supplies `target.closest('[data-edit-field]')`) closes silently, because the app's commit
  re-renders and `render()` closes the editor that press is opening.
- **A fill choice repaints the canvas live but never rebuilds the toolbar that owns the open
  picker.** `createShapeFillControls` (`@repo/ui/src/fill-controls.ts`) owns `ColorPickerFills` and
  the `onInput` chain; the app supplies `shape()` (undefined = nothing selected), `fills()`,
  `index()`, `ink()`, `repaint()` (canvas only), `onLive()`, `defaultOpacity`, `opacityBounds`,
  `solidLabel`, `onClose` and a `patch` triplet. `host.onLive()` is banned here (it drops the
  pyramid's selection, so the toolbar comes back with no colour trigger). `fills.select(value)`
  returns the chips so a stop rewrite re-seeds the row; `selectStop(index)` tells the app which stop
  is edited, and the app patches its own live `<stop>` element.
- The opening tab and chip come from what the shape paints (`firstFillTab` + `chips.defaultKind` /
  `chips.defaultPattern`), and opening only _selects_ — nothing is applied until a click. The
  preview swatch follows the data (hatch mask for a pattern value or the active Pattern tab, else
  the live gradient ramp), so a tint never flattens it. The Pattern tab carries a `Scale` row
  (50–300%) read from `chips.patternScale`; without `fills.pattern` the row is hidden. Stop count
  (2–8) and direction (0–360°) live in the popover too.
- **No fill kind is ever refused:** `Custom gradient` is offered in every style, seeded with the
  shape's colour plus a shade when the style ships none. `PATTERN_ORDER` lists the five hatches and
  `fillOptionsFor` never offers a "none" pattern (transparency is the alpha row) — but `'none'` must
  stay in `PATTERN_LABELS`: a style uses it for "no hatch here", and stored links carry `pat:none`.
  A pattern style's cycle holds hatches only, or every Nth layer paints nothing.
- **The trigger wears the fill**, not a dot: `paintFillSwatch` writes
  `--preview-color/-fill/-mask/-mask-size` on the trigger and the popover preview. TRAP: the swatch
  element itself must paint no background — only the masked `::after` may carry colour, or a hatch's
  gaps fill in and the tile renders as a block (gradients hide the bug). Its `title` is the
  accessible name and nothing more.
- **Closing never scrolls:** `close()` restores focus with `{ preventScroll: true }`, as `open()`
  focuses the popover. **One picker per app:** the graph's legend swatch re-anchors the toolbar's
  popover through the `anchor` option (`swatch-picker.ts` is a bridge) — never a second instance,
  which is what "the legend picker is broken" looked like.
- Picker TRAPS: the `Escape` handler must `stopPropagation()`, or closing also clears the app's
  selection; a dismissing pointerdown must not reopen it (`dismissedAt` + `DISMISS_GUARD_MS`,
  because a legend-swatch commit reopens in one gesture); number fields are synced only when NOT
  focused (assigning `value` mid-edit kills multi-digit entry); the SV square is pointer-only and
  everything it sets is reachable from a slider or field; **the alpha row must be a GRID**
  (`auto minmax(0,1fr) auto`) — as a flex row, a `width: 100%` slider took the whole row and its
  track sat under the number field, looking present but ungrabbable. The e2e drags the track,
  because `toBeVisible()`/`fill()` both pass with it unreachable.
- Drag performance (pyramid): width drags call `updateGeometryLive()` (paths, outline, handles,
  toolbar, `updateDragBadge()`); layer drags dim once and move the line via `updateDropIndicator()`.
  Only pointerup commits and rebuilds.
