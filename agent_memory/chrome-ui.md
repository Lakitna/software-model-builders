# Chrome / UI

Index and rules: `model-builders.md`. Header chrome, shell behaviour, the inline text editor and the
colour picker.

- **A disabled inline checkbox dims its label with it (2026-11-23).**
  `packages/styles/src/chrome/base.css` carries `.field-inline:has(input:disabled)`
  (`opacity: 0.5; cursor: default`, the `button:disabled` strength), so the whole row — box and
  words — reads inert; a dead box beside full-strength label text was the bug. The shell's one
  disabled checkbox is the export dialogs' "Include legend", disabled by
  `packages/ui/src/sheet-export-panels.ts` when the sheet cannot draw a legend. The dim has no GUI
  test; do not treat a green `export.spec.ts` as proof of it. The rule stays in the shared sheet:
  `.field-inline` **is** in `shell-drift.test.ts`'s `SHARED_SELECTORS`, and the drift case matches a
  rule opening at a selector boundary, so the mindsets' scoped `.toolbar .field.field-inline`
  override stays legal while a bare app `.field-inline {` reds.
- **The root reserves no scrollbar gutter (2026-11-29).** `packages/styles/src/chrome/base.css`
  declares no `scrollbar-gutter`, so the app header's band starts at the window's left edge and ends
  at the classic scrollbar, while `.layout`'s `safe center` centres the card in the body — a
  scrolling window's right gap is the scrollbar's width wider than the left. That asymmetry is the
  owner's decision. `html` is not in `shell-drift.test.ts`'s `SHARED_SELECTORS` because no chrome
  sheet declares an `html` rule, and the viewport corner is a press on the page again: the two
  export-dialog dismiss cases press `(2, 2)` and `(5, 5)`.
- **Header chrome is one row:** `.app-heading` = `.app-back` (icon-only link to `../`,
  `aria-label` + `title` "Back to all builders", 32px hit box) then `h1.app-title`, with `.controls`
  opposite. No separate nav row — it pushes the fluid canvas down.
- `applyChromeVariables` writes the CSS vars on `:root` and sets `documentElement.dataset.style`
  (style-keyed chrome CSS); re-apply on theme toggle. Style dropdown beside the theme button
  (`#btn-style` / `#style-menu`, `.style-wrap`). `--accent-ink` is OPTIONAL (`button.primary`),
  defaults to `#ffffff` and is REMOVEd when a style omits it — a light-accent style MUST define it.
- Contrast style: `:root[data-style='contrast']` gets 2px borders and an INVERTED primary button
  (its accent only reached 3.5:1 with white ink). `validate.ts` checks fill-vs-ground only for
  styles without outlines; run it via `?validate-styles`.
- **A press on an already-selected object is a click, not a drag:** the second press must NOT
  re-render (that destroys the node under the pointer and the click never lands), and a press that
  ends without movement opens the inline editor on it. Region names are edit targets the same way as
  the title (`data-edit-field="region-label"` + `data-region-id`).
- **A picker `repaint()` must write the draft before rendering.** `createShapeFillControls` mutates
  the shape and calls the host back; if the host renders from the model (not the draft), a picked
  hatch or gradient never appears. The press that dismisses the popover must also not throw the
  choice away — so **remember what the draft was taken from** (`draftTarget`) and write to that. Do
  NOT withhold pointer presses while `colorPicker.isOpen()`: that early return skips _every_
  pointerdown, so after one fill the sheet has no selection and no hover at all. `fills.spec.ts`
  pins both halves.
- **Toolbar order is the same everywhere:** undo/redo, the preset picker, the add/remove marker pair
  (mindsets only), the colour picker, then the view toggles — dividers between the groups.
- **A region name selects before it edits:** a press on a name selects its region; only a press on
  the _already selected_ region's name opens the editor, so one gesture never both moves the
  selection and starts typing. Icon and text are ONE hit target, `<g data-region-label="<id>">`, and
  both regions and names take the pointer cursor.
- **The shell follows the style, not only the sheet:** each style takes its chrome tokens from
  `CHROME_BASE` in `@repo/styles` (per style, per theme) plus `withFontUi`. Hard-coding one neutral
  block for every style is what made the mindsets page look identical in all seven.
- **The default palette has two encodings by design (Architect, 2026-12-07):** `@repo/theme`'s
  `tokens.css` is the pre-JS first paint and `CHROME_BASE.classic` repeats it for the booted default
  style. They are one palette — an edit to either is an edit to both; `--font-ui` (added by
  `withFontUi`) and the optional `--accent-ink` are the only exceptions. The two copies are tied by
  `packages/styles/tests/unit/chrome-tokens.test.ts` (`RISK-pkg-styles-19`), which parses the
  stylesheet's `:root` and `:root[data-theme='dark']` blocks and compares the eight shared names to
  `CHROME_BASE.classic`, so a one-sided palette edit reds there.
- **The graph editor:** `pointer.ts` keeps all hit-testing (its stated contract) and hands a
  resolved curve to `legend-drag.ts`; the toolbar reaches the editor through
  `createGraphToolbar({ context, host, model, shapeFill, anchor })`.
- **The drag loop is per editor; `startGesture` is for a drag whose target is already resolved.**
  `@repo/ui`'s `startGesture` owns the window-level move/up/cancel pair, the threshold and the
  moved-flag, and the caller supplies `onMove`/`onEnd` and its own threshold (the graph passes 6 px
  for axis drags, 4 px for the legend). A canvas drag that also owns the selection and repaints on
  every move keeps its own capture-based move/up pair instead: the pyramid's layer drag (6 px
  vertical, with its width drag beside it) and the mindsets' marker/leader drags (3 px euclidean)
  do, because the drag state is also what a second press and a double-click read. A new gesture
  copies the shape it belongs to; it does not add a third.
- **History buttons lead every toolbar:** `↶` then `↷`, titles `Undo (Ctrl+Z)` and
  `Redo (Ctrl+Y or Ctrl+Shift+Z)`, disabled from `canUndo()`/`canRedo()` and re-synced on every
  repaint. All three builders carry the same two buttons in the same place, so keep the strings in
  step (two specs locate them by title).
- **Shell frame is fully shared.** The base design tokens (light + dark, default accent) are
  `@repo/theme`'s `tokens.css`, which the build concatenates first; the chrome sheets
  (`packages/styles/src/chrome/`: `base`, `color-picker`, `inline-editor`) own the page frame:
  `body`, `.app-header`/`.app-title`, `.controls`/`.actions`, the toolbar skin (`.toolbar`
  container, `.divider`/`.tool-divider`, `.toolbar button` + `.active`, `.toolbar select`),
  `button`/`:disabled`/`.primary`, `.share-menu`, `.warning` (+dark), `.layout`, the
  `.canvas-column` base (`min`/`max-width: var(--canvas-column-width, 1240px)`; `.layout` scrolls a
  narrower window instead of shrinking the sheet — see Canvas sizing for the per-app value), the
  export-dialog skin (`.modal*`/`.field*`/`.segmented`/`.segment`), the global focus ring and the
  contrast 2px-border rule. Each app's `styles.css` keeps only its `--accent`/`--accent-ink`
  overrides plus canvas/editor rules and its own toolbar vocabulary
  (`.tool-segment`/`.tool-group`/`.tool-check` for the graph, `.width-field` for the pyramid). The
  canvas is a **two-card** layout everywhere (toolbar card + sheet card, `gap:12px`). A per-app rule
  opening on a shared selector fails `packages/styles/tests/unit/shell-drift.test.ts` — a scoped
  descendant or compound form does not count — add new shared selectors to its `SHARED_SELECTORS`
  (but not `.canvas-column`, which each app still stacks). Every builder runs `assertShellFrame`
  (`@repo/e2e-support`) from a `shell.spec.ts` (`REQ-07`): computed-style frame check, because a
  canvas-only baseline cannot see the shell.
- **A unit inside a field is a wrapper, never an overlay** (owner, 2026-11-24): the PNG width field
  is `.field.field-row` = `.field-label` ("Width", flexing) + `.field-control` (the bordered box,
  `flex: 0 0 50%`) around `#png-width` and an `aria-hidden` `.field-unit` "px", with
  `#png-size-hint` carrying `.field-hint-end` for `text-align: right`. The border — including the
  contrast style's 2px — belongs to `.field-control`; the inner input is borderless and its
  `:focus-visible` ring is replaced by `.field-control:focus-within`. `aria-hidden` on the unit is
  what keeps the input's accessible name `Width`. The control's own fill is `var(--background)`
  inside a `var(--surface)` dialog, so the unit's `--text-muted` is a text-on-fill pair of its own —
  not the label's `--text-muted` on `--surface`. `REQ-07`'s contrast case reads both pairs
  (`keeps chrome text and the dialog px unit at 4.5:1 in both themes`,
  `apps/test-pyramid/tests/e2e/accessibility.spec.ts`). An absolutely positioned unit over a native
  number input collides with its spinner arrows, so don't. All four classes are in
  `shell-drift.test.ts`'s `SHARED_SELECTORS`.
- Canvas sizing: `#graph-container` has `overflow: auto`, so a narrow column SCROLLS instead of
  downscaling — WYSIWYG with the exports. Do not reintroduce `max-width: 100%`. The column is sized
  from `--canvas-column-width`, never from a measured drawing: "one width per app" is the owner's
  decision (2026-11-14), and the 26 px of card chrome (12 px padding + 1 px border each side) lives
  in each app's own sheet, so a card's padding and its app's column width must move together.
  `apps/<app>/tests/unit/column-width.test.ts` reads that chrome back out of the card rule —
  `cardChrome()` parses `padding` and `border` from the app's own `CARD` selector — so raising a
  card's padding reddens that app's test instead of shipping a card that stops hugging its sheet
  (2026-11-17). `rootBlock()` also counts the `:root` rules at a selector boundary (`ROOT_RULE`),
  alone or anywhere in a selector list, and reds unless there is exactly one, so a duplicate that
  would win the cascade for `--canvas-column-width` cannot leave it reading the earlier block. The
  test also counts the rules targeting the card (`CARD_RULE` in `cardBlock()`), alone or anywhere in
  a selector list, and reds unless the sheet carries exactly one, so a duplicate that would win the
  cascade cannot leave it reading the earlier rule. Every app proves the never-downscaled half in
  its own `tests/e2e/layout.spec.ts` (`REQ-08`): at a 600 px viewport the sheet's rendered width
  must equal its own `viewBox`, and `.layout` must overflow (the graph and the mindsets app also pin
  the svg's `width` attribute; the pyramid's sheet is a fixed `viewBox` render, so that assertion
  would add nothing there). No baseline can prove that — a regression here shows up as a reseed, not
  as a red.
- **The picker is fifteen modules** (`@repo/ui/src/color-picker/`): `index.ts` is the assembly
  (state, the DOM wiring, the commit/dismiss lifecycle), `assemble.ts` is the public contract and
  the returned handle, `dom.ts` is every element and no state, `paint.ts` owns the render pass,
  `interaction.ts` the handlers that mutate the model, then `model.ts`, `channels.ts`,
  `placement.ts`, `presets.ts`, `fills-panel.ts` (tabs and panels), `fill-kind.ts` (the tab
  vocabulary and the tab a fill implies), `fill-stops.ts` (the stop row and the chip-preview
  painter), and three that own a rule of their own: `fill-bridge.ts` (what a fill choice does; what
  the swatches show), `lifecycle.ts` (visibility, the listener set, the focus rules, the dismiss
  guard) and `live-edit.ts` (one `onInput` per frame, one `onChange` per interaction). `dom.ts`
  reports _which_ channel moved and `interaction.ts` decides what that writes — behaviour must not
  migrate back into the DOM module, and a new rule goes into the module above, never into
  `index.ts`.
- **Preset pickers are `@repo/ui`'s `createPresetPicker`:** it owns the `Use preset` accessible name
  (the suites' locator — never find this control by tag) and the reset-to-placeholder after a pick;
  each app passes only `onPick` and its own title/placeholder text.
- **Inline text editor** (ONE implementation, `createInlineTextEditor`): each app supplies only a
  `data-edit-field` → `{ value, multiline, write }` resolver; placement, focus timing, the
  one-open-at-a-time rule and the keyboard contract are shared. `Enter` commits a single-line field
  and is a line break in a multi-line one (`Ctrl`/`Cmd`+`Enter` commits); `Escape` cancels; blur
  commits. TRAPS: remove the listeners BEFORE `input.remove()` (a focused element fires `blur`,
  which would commit the cancel); the `createElement(multiline ? 'textarea' : 'input')` union needs
  an `instanceof KeyboardEvent` narrowing; and whatever opens the editor must resolve its element
  AFTER the last repaint — a node captured before one measures 0×0 and parks the input at the canvas
  origin.
- **Colour picker** (ONE implementation, `@repo/ui`'s `createColorPicker`, styled in the chrome
  sheet; no native `<input type="color">` anywhere). Contract: a `.color-trigger` button whose
  accessible name is the stable test hook (`Layer colour`, `Pattern colour`, `Curve colour`,
  `Gradient start`, …), a popover appended to `<body>` (never to a toolbar — the pyramid clears its
  toolbar with `textContent = ''`), removed on close so only one exists, `fixed`-positioned from the
  trigger or a supplied `anchor()` (the graph's legend swatch).
- Anatomy: preview swatch (colour at real alpha over the checkerboard) with the exact
  `rgb()`/`hsl()` readout, then presets, recents, the SV square, one row per channel. **Tabs are
  `HSV` · `RGB` · `HSL`, HSV default**, hue and alpha permanent, the model stored in
  `model-builders:color-model`. Opening focuses no input, `close()` restores focus with
  `{ preventScroll: true }` (closing must never scroll), and **one picker per app** — the graph's
  legend swatch re-anchors the toolbar's popover through the `anchor` option (`swatch-picker.ts` is
  a bridge), never a second instance.
- Commits: an **outside press, `Enter` in a field, or `Escape` — which APPLIES, it does not revert**
  (`close({ restoreFocus: false })`, or the same `Enter` reopens the button). **A slider never
  commits:** `input` updates live and the close is the single history entry. Presets paint but never
  commit; recents are session-only (max 8). **The alpha row is the only opacity control**; stop
  pickers pass no `alpha`, so a custom-gradient shape has none — stated in both `REQUIREMENTS` files
  and asserted by a test. **A text commit reports only a colour that changed:** `applyText` in
  `packages/ui/src/color-picker/interaction.ts` compares the field's canonical text and the rendered
  hex before scheduling a live report, so an untouched `Enter` fires no `onInput` (the HSL code
  field's rounded readout parses back a byte off) while still firing one `onChange`; the apps'
  payload then gains no redundant `colorCustom` override.
- **A press on an editable target closes it WITHOUT committing** (`isEditableTarget`, each app
  supplying `target.closest('[data-edit-field]')`): the app's commit re-renders, and `render()`
  closes the editor that press is opening.
- **A fill choice repaints the canvas live but never rebuilds the toolbar that owns the open
  picker.** `createShapeFillControls` owns `ColorPickerFills` and the `onInput` chain; the app
  supplies the selected shape, `fills()`, a canvas-only `repaint()`, `onLive()`, the opacity default
  and bounds, the solid label and a `patch` triplet (`ShapeFillHost` is the full contract).
  `host.onLive()` is banned there (it drops the pyramid's selection, so the toolbar returns with no
  colour trigger). `fills.select(value)` returns the chips so a stop rewrite re-seeds the row.
- **Opening the picker only selects**: the active tab and chip come from what the shape paints
  (`firstFillTab` + `chips.defaultKind`/`defaultPattern`), and the preview swatch follows the data
  (hatch mask, else the live ramp), so a tint never flattens it.
- **No fill kind is ever refused:** `Custom gradient` is offered in every style, seeded with the
  shape's colour plus a shade when the style ships none. `fillOptionsFor` never offers a "none"
  pattern (transparency is the alpha row) — but `'none'` must stay in `PATTERN_LABELS`: a style uses
  it for "no hatch here" and stored links carry `pat:none`. A pattern style's cycle holds hatches
  only, or every Nth layer paints nothing.
- **`Custom gradient` previews the ramp its click can seed.** `fillChipsFor` resolves the chip and
  stop row through `gradientForShape(fills, { ...shape, fillPattern: undefined }, index)` — the
  shape the click reads, because `applyFillChoiceToShape` clears an explicit hatch first: the style
  gradient at the shape's index when the style is gradient-filled, else `gradientSeedStops` on the
  shape's colour. So a solid-mode policy carrying a palette of gradients (a TAM marker) shows the
  two-stop colour seed, a gradient style at index 3 shows its fourth ramp, not `gradients[0]`, and a
  hatched shape shows the ramp its click writes. The `mode` gate stays in `styleGradientAt()`. The
  chip, the stop row and the click all read from that same shape, so a shape that already carries
  its own `gradientColors` and `gradientAngle` keeps them when `Custom gradient` is pressed again. A
  hand-picked colour suppresses the stops, not the direction: the angle comes from the same
  `gradientForShape` with `colorCustom` lifted, so it is the shape's own `gradientAngle`, else the
  style ramp's angle at the index, else 135 — exactly what the press paints.
- **Add/Remove stop seed from the ramp the row shows** (`packages/ui/src/fill-controls.ts`,
  `gradient.addStop` / `gradient.removeStop`): both pass `chipsFor(target).gradientStops` to
  `insertGradientStop` / `removeGradientStop` when the shape's `gradientColors` is absent or shorter
  than `MIN_GRADIENT_STOPS`, because `gradientForShape` ignores such a list and the row is showing
  the style ramp. The old `?? []` seed stored a one-stop `['#000000']` on the first Add (a silent
  no-op on screen) and `[]` on Remove. `fill-stops.ts`'s `applyGradientAction` clamps `activeStop`
  from the fresh chips, so no clamp lives in `fill-controls.ts`.
- **The trigger shows the fill**, not a dot: `paintFillSwatch` writes
  `--preview-color/-fill/-mask/-mask-size`. TRAP: the swatch element itself must paint no background
  — only the masked `::after` may carry colour, or a hatch's gaps fill in and the tile renders as a
  block. Its `title` is the accessible name and nothing more.
- Picker TRAPS: the `Escape` handler must `stopPropagation()`, or closing also clears the app's
  selection; a dismissing pointerdown must not reopen it (`dismissedAt` + `DISMISS_GUARD_MS`,
  because a legend-swatch commit reopens in one gesture); number fields sync only when NOT focused;
  **the alpha row must be a GRID** (`auto minmax(0,1fr) auto`) — as a flex row a `width: 100%`
  slider takes the whole row and its track sits under the number field, which is why the e2e drags
  the track.
- Live drags patch geometry only (`updateGeometryLive()`, `updateDragBadge()`,
  `updateDropIndicator()`); only pointerup commits and rebuilds.
- **The builder shell's contract is its own module (2026-11-26).**
  `packages/ui/src/builder-app-types.ts` holds the nine exported declarations — `BuilderApp`,
  `BuilderAppDom`, `BuilderAppDomIds`, `BuilderAppOptions`, `BuilderStyles`, `EditableApp`,
  `EditorHandlers`, `ShortcutOptions`, `FontFaceKey` — as types only; `builder-app.ts` imports the
  names its body uses and re-exports all nine, so `src/index.ts` and the three apps need no edit,
  and no runtime import of the contract module survives bundling.
