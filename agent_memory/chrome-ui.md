# Chrome / UI

Index and rules: `model-builders.md`.

- Header chrome is one row: `.app-heading` = `.app-back` (icon-only link to `../`, `aria-label` +
  `title` "Back to all builders", 32px hit box) then the `h1.app-title`; `.controls` sits opposite.
  The old cross-builder `<nav class="app-nav">` was removed — do not bring it back: it pushed the
  fluid graph canvas down and cost the site suite a "switch to sibling" case.
- `styleState.applyChromeVars` writes CSS vars (--font-ui etc.) on :root and
  `documentElement.dataset.style = style.id` (enables style-keyed chrome CSS); re-apply on theme
  toggle. Style selector dropdown beside theme button (#btn-style / #style-menu, .style-wrap).
- `--accent-ink`: OPTIONAL (button.primary). styles.css :root defaults #ffffff; applyChromeVars
  REMOVEs the property when a style omits it. Any light-accent style MUST define it (draftsman
  white-on-paper bug was fixed this way).
- Contrast chrome rule: `:root[data-style='contrast']` gets 2px borders (modal, fields, segments,
  action buttons) and an INVERTED primary button (`background: var(--text); color: var(--surface)` =
  21:1 either theme) — its accent #6c8cff only reached 3.5:1 with white ink, breaking the style's
  ≥7:1 promise. Its CANVAS was always AAA; only chrome needed this.
- `validate.ts`: fill-vs-ground 3:1 checked only for styles without outlines (contrast); run in
  browser via `?validate-styles`.
- Canvas sizing: The container has `overflow: auto`, so a narrow column SCROLLS instead of
  downscaling — WYSIWYG with the exports, no fractional blur. Do not reintroduce `max-width: 100%`.
- Inline text editor (ONE implementation, `@repo/ui`'s `createInlineTextEditor`): each app supplies
  only a `data-edit-field` → `{ value, multiline, write }` resolver; placement, focus timing, the
  one-open-at-a-time rule and the keyboard contract are shared. Contract: `Enter` commits a
  single-line field, `Enter` is a line break in a multi-line field and `Ctrl`/`Cmd` + `Enter`
  commits it, `Escape` cancels, blur commits. The input is centred on the text
  (`translate(-50%, -50%)` in the chrome sheet) and focus is deferred by a timeout because the
  opening mousedown is still dispatching. Two traps: the cancel path must remove its listeners
  BEFORE `input.remove()` (removing a focused element fires `blur`, which would commit the cancel),
  and `createElement(multiline ? 'textarea' : 'input')` types as a union, so `addEventListener`
  needs an `(event: Event)` handler narrowed with `instanceof KeyboardEvent`.
- Colour picker (ONE implementation, `@repo/ui`'s `createColorPicker`, styled in the chrome sheet):
  the native `<input type="color">` is GONE from both apps — it has no alpha channel, cannot show
  `hsla()`, cannot show our presets, and its popup is the one untestable, unthemed piece of UI.
  Contract: a `.color-trigger` button (accessible name is the stable test hook: `Layer colour`,
  `Pattern colour`, `Curve colour`, `Gradient start`, …), a popover appended to `<body>` (never to
  the toolbar — the pyramid rebuilds its toolbar with `textContent = ''`), removed on close so only
  one popover exists, `fixed`-positioned from the trigger or a supplied `anchor()` (the graph's
  legend swatch). Live edits coalesce to one `onInput` per animation frame; `onChange` fires once
  (an outside pointerdown, `Escape`, or `Enter` in a field — there is no Done button, and `Escape`
  applies rather than reverting). `setValue` is ignored while open so a background sync cannot fight
  a drag. Presets come from `presetSwatchesFor` (the style's palette → hatch colours → gradient
  stops, cap `PRESET_SWATCH_LIMIT` = 24), plus a session-only `Recently used` row (max 8, in memory,
  never localStorage).
- The picker's alpha row IS the only opacity control (owner decision 2026-10-29): the range sliders
  were deleted from both toolbars (and `range()`/`RangeSpec` from the graph's toolbar kit, plus the
  `.tool-range` block from the chrome sheet). Alpha writes the shape's `opacity`; `alpha.read()`
  re-seeds it on open. Stop pickers pass no `alpha`, so a custom-gradient shape has no opacity
  control at all — a stated limitation in both REQUIREMENTS files, asserted by a test.
- Shape of the popover after the 2026-10-29 UX pass (inspired by colorpicker.dev): a **preview
  strip** (`.color-preview-swatch`, the colour at its real alpha over the standard checkerboard,
  with the exact `rgb()`/`hsl()` readout beneath), then presets, recents, the SV square, then ONE
  ROW PER CHANNEL: label · slider · exact value · unit. The Hue and Alpha rows are permanent (every
  track is relative to them) and the `RGB`/`HSL` tabs swap the other three, so the HSL tab shows
  Sat + Light beside the permanent Hue and Alpha — HSLA is complete rather than
  alpha-as-an-afterthought. Each slider's track is a `--track` gradient written by `paint()` that
  holds the other channels still; its thumb (`--thumb-color`) is the colour at its own position.
  Names: slider `Red`, field `Red value` — never two controls sharing one accessible name.
- COMMIT RULE (owner, 2026-10-29): **a slider never commits.** `input` updates the model live and
  that is all; the popover closes and the app commits only on `Done`, an outside press, or `Escape`
  (which reverts). Committing on the slider's `change` used to dismiss the popover on every
  mouse-up. Consequence: the app must paint live itself — the pyramid's `onInput` sets
  `fill-opacity` surgically, the graph's calls `liveUpdates.updateCurveOpacity`.
- An outside press on an editable field must NOT commit: `isEditableTarget` (each app supplies
  `target.closest('[data-edit-field]')`) makes the picker close _silently_, because the app's commit
  re-renders the canvas and `render()` closes an active inline editor — the very editor that press
  is opening. That editor's own commit persists the colour. Other outside presses close immediately
  and defer `onChange` by one task, for the same re-render reason.
- Sizing (owner, 2026-10-29): popover 300px wide; channel rows are grid `40px · 1fr · 52px · 10px`
  with `line-height: 1`, a **30px track** (26px thumb, 15px radius), `gap: 2px` between rows, and
  `cursor: ew-resize` on the track. Preset and recent chips are 30px squares — the same target size
  as a track. The value column is as narrow as three digits (plus the spinner) allow; `.color-text`
  needs `min-width: 0` or the two code inputs' intrinsic width blows the popover's fixed width out.
- Second pass (owner, 2026-10-29): the popover has a header drag handle (`.color-drag`) whose glyph
  is the legend's 2×3 dot grip (`GRIP_COLUMNS`/`GRIP_ROWS` circles) — dragging moves the fixed
  popover and `isMoved` stops a resize re-anchoring it until reopen. Each tab owns its own three
  channels again (RGB = R/G/B, HSL = H/S/L, in that order) and alpha sits in the same
  `.color-channels` group, so every row shares the 2px gap (the old alpha row inherited the
  popover's 8px section gap). The two text forms are side-by-side `.color-codes` inputs —
  `Colour code` (rgb/hsl, follows the tab) and `Hex colour` — both editable and both driving the
  model. Presets paint but never commit, so the popover stays open. Opening focuses the dialog,
  never an input.
- Third and fourth passes (owner, 2026-10-29): **three tabs, in the order `HSV` · `RGB` · `HSL`**,
  HSV being the default so the 2D square is what opens — exactly one input method on screen. The hue
  row is _moved_ into the visible panel (`hslPanel.prepend` / `hsvPanel.append`) rather than
  duplicated. The chosen model persists under `model-builders:color-model`
  (`readStoredTab`/`storeTab`, best-effort). **No Done button and nothing cancels**: outside press
  commits (deferred), `Escape` **applies** (no `revert`/`openedColour` any more — recents are the
  way back), `Enter` in any field commits — and that commit must NOT restore focus to the trigger,
  or the same Enter activates the button and reopens the picker (`close({ restoreFocus: false })`).
  Presets come from the style's palette even when `colorSource` is `data`, so classic has presets;
  `presetSwatchesFor` no longer takes `ink`. `.color-text` is quiet (transparent border/background,
  muted ink) until `:hover`/`:focus`.
- PICKER FILL WIRING IS ONE IMPLEMENTATION (2026-10-30): `@repo/ui`'s `createShapeFillControls` owns
  `ColorPickerFills` and `onInput`. The app supplies `shape()` (undefined = nothing selected),
  `fills()`, `index()`, `ink()`, `repaint()` (canvas only — see below), `onLive()`,
  `defaultOpacity`, `opacityBounds`, `solidLabel`, `onClose`, and a `patch` triplet whose methods
  may ignore their `shape` argument (positional skips are not allowed, so an impl that needs nothing
  takes no parameters). `seed()` is the hatch ink, else the stop being edited, else the colour;
  `label()` is `Pattern colour` / `Gradient colour` / the app's own `Layer colour`·`Curve colour`.
- PICKER vs APP RE-RENDER (settled 2026-10-29, T1/T2; repaint rule revised same day): **a fill
  choice repaints the canvas live, but must never rebuild the toolbar that owns the open picker.**
  `ColorPickerFills.select` runs the app's _canvas-only_ path: the pyramid calls `renderCanvas()`
  (canvas + selection chrome) and the graph calls `render()` (its toolbar is not rebuilt per open
  picker, and its picker is created once). Neither commits history - the popover's close stays the
  single history entry - and `host.onLive()` is banned here (it drops the pyramid's selection, so
  the toolbar comes back with no colour trigger). Why it matters: a mutation-only `select` left the
  canvas stale until the popover closed, which reads as "the model does not re-render". A fill-tab
  click may likewise apply its kind (`Colour` -> solid, `Pattern` -> first hatch, `Gradient` -> a
  gradient) and stay open.
- PICKER PREVIEW vs TAB (settled 2026-10-29): the preview swatch is driven by data, not by gesture -
  hatch mask when the current value _is_ a pattern **or** when the Pattern tab is active (so it
  shows a hatch even after a tint or on a solid value), the gradient built from its live stops on a
  gradient value, else `--preview-fill: none`. A tint therefore never flattens the preview back to a
  solid block. A picker _registry_ (create once, sync per render) proved unnecessary: live repaints
  were the problem, not the rebuild.
- GRADIENT AUTHORING (settled 2026-10-29): a gradient is edited **inside the popover**, never with
  one toolbar swatch per stop. The toolbar keeps one trigger (named `Gradient colour` while the
  shape paints one); the Gradient tab shows the gradient chips plus a round stop row
  (`chips.gradientStops`), and picking a stop points the shared editor at it while the editor
  heading names it (`Gradient start` / `Gradient middle` / `Gradient end` / `Gradient stop N`). The
  **picker owns "the stop being edited"** and tells the app through `fills.selectStop(index)`; the
  app's `onInput` writes `gradientColors[activeStop]` and patches the shape's own `<stop>` element
  (`#pyr-grad-<i> stop`, `#graph-grad-<i> stop`), because `host.onLive()` only syncs the URL and
  never repaints. `fills.select(value)` therefore **returns the chips**, so a pick that rewrites the
  stops re-seeds the row at once instead of showing the previous gradient, and `renderFills` hands
  the app back the clamped `activeStop` on every sync. **Stop count and direction live here too**
  (2026-10-30): `＋ Add stop` inserts after the active stop in the midpoint of its neighbours and
  `－ Remove stop` drops it, both disabled at the shared bounds (`GRADIENT_STOP_BOUNDS`, 2–8); the
  Angle row (0–360°, plain track) sets the direction. They write through
  `fills.gradient.setAngle/addStop/removeStop`, which hand the chips back like every other mutation;
  the picker re-points `activeStop` (add → +1, remove → clamped) and tells the app through
  `selectStop`, and its preview ramp uses `chips.gradientAngle` so the swatch rotates with the
  slider.
- NO FILL KIND IS EVER REFUSED (settled 2026-10-29): `Custom gradient` is offered in **every**
  style, including one that ships no gradients at all (classic is solid-only). The Gradient tab then
  seeds two _different_ stops — the shape's colour plus a shade of it (`gradientSeedStops`) —
  because a flat `[c, c]` seed reads as "nothing happened". "This style offers no gradients." is
  gone: the owner's rule is that no style may limit what can be authored. The Colour tab
  consequently lost its one `Custom color` chip **and** its `Colour` heading (the tab applying its
  own kind is the way back to a solid fill; the editor is all that tab holds, so a chip row and a
  repeated label were noise).
- NO "PLAIN (NO FILL)" PATTERN (settled 2026-10-29): `PATTERN_ORDER` lists the five hatches only,
  and `fillOptionsFor` never offers a `none` pattern. Transparency is a first-class control now (the
  alpha row), so "no fill" is not a look. `PatternName`'s `'none'` survives for two reasons and must
  stay in `PATTERN_LABELS`: a style uses it to say "no hatch at this position", and stored
  models/links may still carry `pat:none` — dropping it would make `isPatternName` reject those
  whole payloads. A **pattern style's cycle holds hatches only**, too: draftsman used to end its
  list on `{ name: 'none' }`, so every sixth layer painted nothing — the same complaint from the
  other side ("the plain pattern still exists when I make new layers").
- THE PICKER OPENS ON WHAT THE SHAPE PAINTS (settled 2026-10-29): `firstFillTab` reads the value's
  prefix (`pat:` / `grad:`) and, for `Style default`, falls back to `chips.defaultKind` — the kind
  the style itself paints (`pattern` when it ships any hatch other than `none`, `gradient` when it
  ships gradients, else `color`). **And it opens on the right chip**: the style's cycles are
  positional, so `chips.defaultPattern` (resolved by `patternForShape` from the shape's `index` and
  the theme `ink`) is what the picker marks active and previews, in the hatch's own colour. Before
  that a style-default shape marked no chip and previewed the style's _first_ hatch, so preview and
  model disagreed. Opening only _selects_ a tab: nothing is applied until a click, and a Pattern
  click keeps the hatch the style already paints.
- THE TRIGGER SHOWS THE FILL (settled 2026-10-29): the button that opens the picker wears the fill,
  not a solid dot — `paintFillSwatch` writes `--preview-color` / `--preview-fill` / `--preview-mask`
  / `--preview-mask-size` on the trigger swatch and on the popover preview alike
  (`.color-trigger-swatch::after` mirrors `.color-preview-swatch::after`), so a hatch shows as the
  same tile the shape paints and a gradient as its ramp. The trigger's base colour is the opaque
  hex, with the element's own `opacity` holding the alpha; the preview's is the alpha-composed
  `rgb(...)`. **TRAP:** the swatch element itself must paint no background — only the masked
  `::after` may carry the colour. A solid `background-color` behind it fills the hatch's gaps and
  the tile renders as a block; gradients hide the bug because their image is opaque. That is exactly
  what "patterns do not work on the trigger" looked like. Its `title` is the accessible name and
  nothing more — the hex code that used to ride along in it was noise.
- CLOSING NEVER SCROLLS (settled 2026-10-29): the focus restore in `close()` is
  `trigger.focus({ preventScroll: true })`. That focus is what used to jump the page to the top when
  a popover was closed while scrolled down; `open()` has always focused the popover with
  `preventScroll` for the same reason.
- ONE PICKER PER APP (settled 2026-10-29): the graph's legend swatch does **not** own a second
  picker. A swatch click selects its curve and re-anchors the toolbar's own popover on itself
  (`swatch-picker.ts` is a thin bridge; the anchor arrives through the picker's `anchor: () => …,`
  option and the app clears it on close). It used to be a colour-only duplicate — no fill tabs, no
  hatches, no gradients, and an `onInput` that flattened every fill — which read as "the legend
  picker is broken". Never add a second picker instance: extend the shared one.
- HATCH SCALE (settled 2026-10-29): the Pattern tab carries a `Scale` row (50–300%, i.e. the 0.5–3
  multiplier) writing through `fills.pattern.setScale`. Its **current value is read from
  `chips.patternScale`**, never from a copy taken when the picker was built: a fill choice can reset
  the density while the popover is open, and the chips are what the picker actually draws. The app
  stores `patternScale`, repaints canvas-only and hands the chips back, so the chip masks re-tile
  with the slider. Without `fills.pattern` the row is hidden — a colour-only picker shows no
  disabled controls.
- TRAP found doing it: the picker's `Escape` handler must call `event.stopPropagation()`. The apps
  bind Escape on `window` to clear the selection; without it, closing the picker also deselected the
  shape, and the toolbar came back with no colour trigger at all.
- TRAPS in `color-picker.ts`: the hygiene rule is "a dismissing pointerdown must not also reopen it"
  (`dismissedAt` + `DISMISS_GUARD_MS`) because the legend swatch commits and reopens in one gesture;
  number fields are synced only when NOT focused (assigning `value` mid-edit kills multi-digit
  entry); the saturation/value square is pointer-only and everything it sets is reachable from a
  slider or field. **The alpha row must be a GRID** (`auto minmax(0,1fr) auto` = caption · slider ·
  58px percent field): as a flex row the slider (which is `width: 100%`) took the whole row as its
  flex basis and its track — checkerboard and all — sat under the number field, so it looked present
  but could not be grabbed. The e2e asserts the two boxes are side by side AND drags the track,
  because `toBeVisible()`/`fill()` on the number field both pass with the slider unreachable.
- Drag performance (pyramid): width drags call `updateGeometryLive()` (paths, outline, handles,
  toolbar, `updateDragBadge()`); layer drags dim the dragged layer once and move the line via
  `updateDropIndicator()`. Only pointerup commits and rebuilds.
