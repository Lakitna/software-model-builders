# Chrome / UI

Index and rules: `model-builders.md`. Header chrome, shell behaviour, the inline text editor and the
colour picker.

- **A disabled inline checkbox dims its label with it.** `packages/styles/src/chrome/base.css`
  carries `.field-inline:has(input:disabled)` (`opacity: 0.5; cursor: default`), so box and words
  read inert together. The shell's one disabled checkbox is the export dialogs' "Include legend",
  disabled by `packages/ui/src/sheet-export-panels.ts` when the sheet cannot draw a legend. This has
  no GUI test, so a green `export.spec.ts` is not proof of it. `.field-inline` is in
  `shell-drift.test.ts`'s `SHARED_SELECTORS`; the drift case matches a rule opening at a selector
  boundary, so the mindsets' scoped `.toolbar .field.field-inline` override stays legal while a bare
  app `.field-inline {` reds.
- **The root reserves no scrollbar gutter.** `packages/styles/src/chrome/base.css` declares no
  `scrollbar-gutter`, so the app header's band starts at the window's left edge and ends at the
  classic scrollbar while `.layout`'s `safe center` centres the card in the body; a scrolling
  window's right gap is wider than the left by the scrollbar's width. That asymmetry is the owner's
  decision. No chrome sheet declares an `html` rule, so `html` is not in `SHARED_SELECTORS`.
- **Header chrome is one row:** `.app-heading` is `.app-back` (icon-only link to `../`, `aria-label`
  and `title` "Back to all builders", 32px hit box) then `h1.app-title`, with `.controls` opposite.
  Do not add a separate nav row; it pushes the fluid canvas down.
- `applyChromeVariables` writes the CSS variables on `:root` and sets
  `documentElement.dataset.style` for style-keyed chrome CSS; re-apply on theme toggle. The style
  dropdown sits beside the theme button (`#btn-style`, `#style-menu`, `.style-wrap`). `--accent-ink`
  is optional (`button.primary`), defaults to `#ffffff` and is removed when a style omits it, so a
  light-accent style must define it.
- **Contrast style:** `:root[data-style='contrast']` gets 2px borders and an inverted primary button
  (its accent only reached 3.5:1 with white ink). `validate.ts` checks fill against ground only for
  styles without outlines; run it via `?validate-styles`.
- **A press on an already-selected object is a click, not a drag.** The second press must not
  re-render, because that destroys the node under the pointer and the click never lands, and a press
  that ends without movement opens the inline editor on it. Region names are edit targets the same
  way as the title (`data-edit-field="region-label"` plus `data-region-id`).
- **A picker `repaint()` must write the draft before rendering.** `createShapeFillControls` mutates
  the shape and calls the host back; if the host renders from the model rather than the draft, a
  picked hatch or gradient never appears. The press that dismisses the popover must also not throw
  the choice away, so remember what the draft was taken from (`draftTarget`) and write to that. Do
  not withhold pointer presses while `colorPicker.isOpen()`, because that early return skips every
  pointerdown and leaves the sheet with no selection and no hover after one fill.
- **Toolbar order is the same everywhere:** the history pair (undo then redo, titles `Undo (Ctrl+Z)`
  and `Redo (Ctrl+Y or Ctrl+Shift+Z)`, disabled from `canUndo()` and `canRedo()` and re-synced on
  every repaint), the preset picker, the add/remove marker pair (mindsets only), the colour picker,
  then the view toggles, with dividers between groups. All three builders carry the same two history
  buttons in the same place, so keep the strings in step; two specs locate them by title.
- **A region name selects before it edits.** A press on a name selects its region; only a press on
  the already selected region's name opens the editor, so one gesture never both moves the selection
  and starts typing. Icon and text are one hit target, `<g data-region-label="<id>">`, and both
  regions and names take the pointer cursor.
- **The shell follows the style, not only the sheet.** Each style takes its chrome tokens from
  `CHROME_BASE` in `@repo/styles` (per style, per theme) plus `withFontUi`. Do not hard-code one
  neutral block for every style.
- **The default palette has two encodings by design (Architect call).** `@repo/theme`'s `tokens.css`
  is the pre-JS first paint and `CHROME_BASE.classic` repeats it for the booted default style. They
  are one palette, so an edit to either is an edit to both; `--font-ui` and the optional
  `--accent-ink` are the only exceptions. `chrome-tokens.test.ts` parses the stylesheet's `:root`
  and `:root[data-theme='dark']` blocks and compares the eight shared names to
  `CHROME_BASE.classic`, so a one-sided palette edit reds there.
- **The graph editor:** `pointer.ts` keeps all hit-testing and hands a resolved curve to
  `legend-drag.ts`; the toolbar reaches the editor through
  `createGraphToolbar({ context, host, model, shapeFill, anchor })`.
- **The drag loop is per editor; `startGesture` is for a drag whose target is already resolved.**
  `@repo/ui`'s `startGesture` owns the window-level move/up/cancel pair, the threshold and the
  moved-flag; the caller supplies `onMove`/`onEnd` and its own threshold (the graph passes 6 px for
  axis drags and 4 px for the legend). A canvas drag that also owns the selection and repaints on
  every move keeps its own capture-based move/up pair instead: the pyramid's layer drag (6 px
  vertical, with its width drag beside it) and the mindsets' marker and leader drags (3 px
  euclidean) do, because the drag state is also what a second press and a double-click read. A new
  gesture copies the shape it belongs to and does not add a third.
- **The canvas-pointer kit owns the shared press-dispatch skeleton.** `createCanvasPointer` in
  `packages/ui/src/canvas-pointer/index.ts` walks the app's ordered `{ match, consume }` candidates
  (the first matched press stops the list; `onUnhandled` is the empty-canvas fallthrough), defers a
  press inside `.inline-editor` to the browser, and commits the active editor before any other
  press, so `resolveTarget`'s `isCommitted` argument is true only when that commit ran. It gives a
  press the `startDrag` capture/move/up/cancel lifecycle that detaches its listeners and commits
  once on pointerup, never on cancel. Hit rules, drag math, model operations, selection chrome and
  app actions stay in the app; a resolved drag stays on `startGesture`, and the per-editor capture
  carve-out stands. All three apps route their `editor/pointer.ts` candidates and inline-editor
  deferral through the kit while keeping their per-editor capture loops.
- **The shell frame is fully shared.** `@repo/theme`'s `tokens.css` supplies the base design tokens
  (light and dark, default accent) and is concatenated first. The chrome sheets
  (`packages/styles/src/chrome/`: `base`, `color-picker`, `inline-editor`) own the page frame:
  `body`, the header, `.controls`/`.actions`, the toolbar skin, `button`/`.primary`, `.share-menu`,
  `.warning`, `.layout`, the `.canvas-column` base, the export-dialog skin, the global focus ring
  and the contrast 2px-border rule. Each app's `styles.css` keeps only its `--accent`/`--accent-ink`
  overrides plus canvas and editor rules and its own toolbar vocabulary (`.tool-segment`,
  `.tool-group` and `.tool-check` for the graph; `.width-field` for the pyramid). The canvas is a
  two-card layout everywhere (toolbar card plus sheet card, `gap:12px`). A per-app rule opening on a
  shared selector fails `shell-drift.test.ts`; a scoped descendant or compound form does not count.
  Add new shared selectors to its `SHARED_SELECTORS`, but not `.canvas-column`, which each app still
  stacks. Every builder runs `assertShellFrame` (`@repo/e2e-support`) from a `shell.spec.ts`,
  because a canvas-only baseline cannot see the shell.
- **A unit inside a field is a wrapper, never an overlay (owner rule).** The PNG width field is
  `.field.field-row`: `.field-label` ("Width", flexing) plus `.field-control` (the bordered box,
  `flex: 0 0 50%`) around `#png-width` and an `aria-hidden` `.field-unit` "px", with
  `#png-size-hint` carrying `.field-hint-end` for `text-align: right`. The border, including the
  contrast style's 2px, belongs to `.field-control`; the inner input is borderless and its
  `:focus-visible` ring is replaced by `.field-control:focus-within`. `aria-hidden` on the unit
  keeps the input's accessible name `Width`. The control's own fill is `var(--background)` inside a
  `var(--surface)` dialog, so the unit's `--text-muted` is a text-on-fill pair of its own, not the
  label's `--text-muted` on `--surface`; the contrast case reads both pairs. An absolutely
  positioned unit over a native number input collides with its spinner arrows, so do not. All four
  classes are in `SHARED_SELECTORS`.
- **Canvas sizing:** `#graph-container` has `overflow: auto`, so a narrow column scrolls instead of
  downscaling, which keeps it WYSIWYG with the exports; do not reintroduce `max-width: 100%`. The
  column is sized from `--canvas-column-width`, never from a measured drawing; one width per app is
  the owner's decision, and the 26 px of card chrome (12 px padding plus 1 px border each side)
  lives in each app's own sheet, so padding and column width must move together.
  `column-width.test.ts` reads that chrome back out of the card rule (`cardChrome()`), so raising
  padding reddens that app's test. `rootBlock()` reds unless the sheet carries exactly one `:root`
  rule at a selector boundary, and `cardBlock()` unless it carries exactly one card rule. Every app
  proves the never-downscaled half in `layout.spec.ts`: at a 600 px viewport the sheet's rendered
  width must equal its own `viewBox` and `.layout` must overflow. The graph and the mindsets also
  pin the svg's `width` attribute; the pyramid's sheet is a fixed `viewBox` render. No baseline can
  prove this; a regression shows up as a reseed, not as a red.
- **The picker is fifteen modules** in `@repo/ui/src/color-picker/`. `index.ts` is the assembly
  (state, DOM wiring, the commit and dismiss lifecycle), `assemble.ts` the public contract, `dom.ts`
  every element and no state, `paint.ts` the render pass, and `interaction.ts` the handlers that
  mutate the model. The rest own a named concern each (`model`, `channels`, `placement`, `presets`,
  `fills-panel`, `fill-kind`, `fill-stops`, `fill-bridge`, `lifecycle`, `live-edit`). `dom.ts`
  reports which channel moved and `interaction.ts` decides what that writes; behaviour must not
  migrate back into the DOM module, and a new rule goes into the joint module above, never into
  `index.ts`. `lifecycle.ts` owns visibility, the listener set, the focus rules and the dismiss
  guard; `live-edit.ts` owns one `onInput` per frame and one `onChange` per interaction.
- **Preset pickers are `@repo/ui`'s `createPresetPicker`.** It owns the `Use preset` accessible name
  (the suites' locator, so never find this control by tag) and the reset-to-placeholder after a
  pick; each app passes only `onPick` and its own title and placeholder text.
- **Inline text editor** (one implementation, `createInlineTextEditor`): each app supplies only a
  `data-edit-field` to `{ value, multiline, write }` resolver; placement, focus timing, the
  one-open-at-a-time rule and the keyboard contract are shared. `Enter` commits a single-line field
  and is a line break in a multi-line one (`Ctrl`/`Cmd` plus `Enter` commits); `Escape` cancels;
  blur commits. TRAPS: remove the listeners before `input.remove()`, because a focused element fires
  `blur` and would commit the cancel; the `createElement(multiline ? 'textarea' : 'input')` union
  needs an `instanceof KeyboardEvent` narrowing; and whatever opens the editor must resolve its
  element after the last repaint, because a node captured before one measures 0×0 and parks the
  input at the canvas origin.
- **Colour picker** (one implementation, `@repo/ui`'s `createColorPicker`, styled in the chrome
  sheet; no native `<input type="color">` anywhere). Contract: a `.color-trigger` button whose
  accessible name is the stable test hook (`Layer colour`, `Pattern colour`, `Curve colour`,
  `Gradient start`, and so on); a popover appended to `<body>`, never to a toolbar because the
  pyramid clears its toolbar with `textContent = ''`; removed on close so only one exists;
  `fixed`-positioned from the trigger or a supplied `anchor()` (the graph's legend swatch).
- Anatomy: a preview swatch (colour at real alpha over the checkerboard) with the exact `rgb()` and
  `hsl()` readout, then presets, recents, the SV square and one row per channel. Tabs are `HSV`,
  `RGB` and `HSL`, with HSV default; hue and alpha are permanent; the model is stored in
  `model-builders:color-model`. Opening focuses no input. `close()` restores focus with
  `{ preventScroll: true }`, because closing must never scroll. There is one picker per app: the
  graph's legend swatch re-anchors the toolbar's popover through the `anchor` option
  (`swatch-picker.ts` is a bridge), never a second instance.
- Commits: an outside press, `Enter` in a field, or `Escape` (which applies and does not revert)
  commits (`close({ restoreFocus: false })`, or the same `Enter` reopens the button). **A slider
  never commits:** `input` updates live and the close is the single history entry. Presets paint but
  never commit; recents are session-only (max 8). **The alpha row is the only opacity control;**
  stop pickers pass no `alpha`, so a custom-gradient shape has none, stated in both `REQUIREMENTS`
  files and asserted by a test. **A text commit reports only a colour that changed:** `applyText` in
  `packages/ui/src/color-picker/interaction.ts` compares the field's canonical text and the rendered
  hex before scheduling a live report, so an untouched `Enter` fires no `onInput` (the HSL code
  field's rounded readout parses back a byte off) while still firing one `onChange`; the apps'
  payload then gains no redundant `colorCustom` override.
- **A press on an editable target closes it without committing.** `isEditableTarget`, each app
  supplying `target.closest('[data-edit-field]')`, handles this, because the app's commit re-renders
  and `render()` closes the editor that press is opening.
- **A fill choice repaints the canvas live but never rebuilds the toolbar that owns the open
  picker.** `createShapeFillControls` owns `ColorPickerFills` and the `onInput` chain; the app
  supplies the selected shape, `fills()`, a canvas-only `repaint()`, `onLive()`, the opacity default
  and bounds, the solid label and a `patch` triplet (`ShapeFillHost` is the full contract).
  `host.onLive()` is banned there because it drops the pyramid's selection and the toolbar returns
  with no colour trigger. `fills.select(value)` returns the chips so a stop rewrite re-seeds the
  row.
- **Opening the picker only selects.** The active tab and chip come from what the shape paints
  (`firstFillTab` plus `chips.defaultKind` and `chips.defaultPattern`), and the preview swatch
  follows the data (hatch mask, else the live ramp), so a tint never flattens it.
- **No fill kind is ever refused.** `Custom gradient` is offered in every style, seeded with the
  shape's colour plus a shade when the style ships none. `fillOptionsFor` never offers a "none"
  pattern (transparency is the alpha row), but `'none'` must stay in `PATTERN_LABELS` because a
  style uses it for "no hatch here" and stored links carry `pat:none`. A pattern style's cycle holds
  hatches only, or every Nth layer paints nothing.
- **`Custom gradient` previews the ramp its click can seed.** `fillChipsFor` resolves the chip and
  stop row through `gradientForShape(fills, { ...shape, fillPattern: undefined }, index)`, the shape
  the click reads, because `applyFillChoiceToShape` clears an explicit hatch first. The result is
  the style gradient at the shape's index when the style is gradient-filled, else
  `gradientSeedStops` on the shape's colour. The chip, the stop row and the click all read from that
  same shape, so a shape that already carries its own `gradientColors` and `gradientAngle` keeps
  them when `Custom gradient` is pressed again. The `mode` gate stays in `styleGradientAt()`. A
  hand-picked colour suppresses the stops, not the direction: the angle comes from the same
  `gradientForShape` with `colorCustom` lifted, so it is the shape's own `gradientAngle`, else the
  style ramp's angle at the index, else 135, which is exactly what the press paints.
- **Add and Remove stop seed from the ramp the row shows.** In `packages/ui/src/fill-controls.ts`,
  `gradient.addStop` and `gradient.removeStop` both pass `chipsFor(target).gradientStops` to
  `insertGradientStop` and `removeGradientStop` when the shape's `gradientColors` is absent or
  shorter than `MIN_GRADIENT_STOPS`, because `gradientForShape` ignores such a list and the row
  shows the style ramp. `fill-stops.ts`'s `applyGradientAction` clamps `activeStop` from the fresh
  chips, so no clamp lives in `fill-controls.ts`.
- **The trigger shows the fill, not a dot.** `paintFillSwatch` writes `--preview-color`,
  `--preview-fill`, `--preview-mask` and `--preview-mask-size`. TRAP: the swatch element itself must
  paint no background; only the masked `::after` may carry colour, or a hatch's gaps fill in and the
  tile renders as a block. Its `title` is the accessible name and nothing more.
- **Picker TRAPS:** the `Escape` handler must `stopPropagation()`, or closing also clears the app's
  selection. A dismissing pointerdown must not reopen it (`dismissedAt` plus `DISMISS_GUARD_MS`,
  because a legend-swatch commit reopens in one gesture). Number fields sync only when not focused.
  The alpha row must be a grid (`auto minmax(0,1fr) auto`), because as a flex row a `width: 100%`
  slider takes the whole row and its track sits under the number field, which is why the e2e drags
  the track.
- Live drags patch geometry only (`updateGeometryLive()`, `updateDragBadge()`,
  `updateDropIndicator()`); only pointerup commits and rebuilds.
- **The builder shell's contract is its own module.** `packages/ui/src/builder-app-types.ts` holds
  the nine exported declarations (`BuilderApp`, `BuilderAppDom`, `BuilderAppDomIds`,
  `BuilderAppOptions`, `BuilderStyles`, `EditableApp`, `EditorHandlers`, `ShortcutOptions`,
  `FontFaceKey`) as types only. `builder-app.ts` imports the names its body uses and re-exports all
  nine, so `src/index.ts` and the three apps need no edit, and no runtime import of the contract
  module survives bundling.
