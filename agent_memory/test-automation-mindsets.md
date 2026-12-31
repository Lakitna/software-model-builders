# Test Automation Mindsets builder

Index: `index.md`; rules: `process.md`, `model-builders.md`.

- **Contract:** `REQUIREMENTS.md` holds requirements only and is written before the tests;
  `tests/REQUIREMENTS.md` holds what is proven. The id tag is **`tam`**. `verify:risks` reads the
  tag the doc declares, not the app's dashed directory name, and a tag may contain dashes.
- **The e2e port is 8100.** Do not share it; the root `pnpm test` serializes the suites.
- **The descriptor is the model's own sentence** (`presets.ts`), drawn under the title, editable,
  exported and carried in `#p=`, so it must be true on the default sheet. The descriptor, the grid
  majors and the title are drawn on every sheet, so a change to any of them moves every canvas
  baseline. Reseed per `tests.md` §Baselines.
- **One grid rule set:** every log subdivision (1 to 9, 10 to 90, 100 to 900, 1000) is a solid
  hairline at 40% opacity snapped to a half pixel and drawn under the fills. The unit changes (10
  and 100) are fully opaque and drawn over them, or a region hides them.
- **The rotated y descriptor hugs the widest tick word.** `render/axes.ts`'s
  `yAxisTitleX(style, plot)` measures every `AXIS_Y` tick's word with `fontSpec` and `textWidth` in
  the style's `tickLabel` role and returns `plot.x - layout.tickGap - widest - clearance`; the pad
  is `titleClearance(style.typography.roles.axisTitle)` in `@repo/svg` (`packages/svg/src/text.ts`),
  shared with SLR's `yTitleX`. `appendAxes` places the rotated name at that x.
- **The title's vertical placement follows its role size, not the band (owner rule).**
  `render/layout.ts`'s `titleBaseline(marginTop, band, size)` puts the title's ink top at
  `TITLE_INK_TOP` (0.25) of the band and adds `INK_ASCENT` (0.7) times the title size for the
  baseline. A smaller title rises: `plot.y`, `LAYOUT.titleSpace` (64) and the sheet height never
  move, and no style states a title offset of its own.
- **The frame's top and left blanks are the sheet's padding (owner rule).** `LAYOUT.margin.top` is
  `padding - titleSpace * TITLE_INK_TOP` (12), so `titleBaseline` puts the title's ink top 28 px
  below the frame in every style; `plot.y` is 76 and a no-title sheet's `plot.y` is 40.
  `LAYOUT.margin.left` is
  `ceil(widest y tick word) + tickGap(10) + titleClearance(12) + (axisTitle.size + 6)/2 (10) + padding(28)`,
  so the tightest rotated y name sits just over 28 px from the frame. `SHEET_WIDTH` is 1205, the
  column 1231 and the classic sheet 750 tall. Both margins are one number for every style, so
  `plot.x` and `plot.y` do not move on a style switch.
- **Settled by the owner:** no pointer crosshair in v1; a title above and a description below,
  edited in place the way the pyramid does it; colours are the author's (region surfaces, marker
  bodies, leader arrows) through the shared picker; more mindsets must be possible without code
  changes; presets are **Full** and **Simplified**; emoji are replaced by vector icons.
- **Two kinds of data.** The style paints what the model does not override. The model is
  `{ version, title?, descriptor?, regions, avoid, fills?, view?, markers[] }` and is what `#p=`
  carries. `regions` and `avoid` are closed polygons in model units (x is test scope percent, y is
  people on a log scale), so no geometry id is looked up. A marker is
  `{ id, text, at, target, fill?, arrow? }`.
- **The selection indicator is drawn as a casing.** `appendRegions` emits a chip-coloured halo path
  (`data-selection-halo`, width 5) under the dashed path (`data-selection="region"`). The chip
  colour is the token every style pairs with its ink. Exports re-render with no selection.
- **A region's alpha comes from the fill, never the border.** `render/paint.ts`'s
  `regionOpacity(model, style, region, index, isDark)` is `shapeOpacity(regionShape(…), 1)`; a
  region with no override, or an override without `opacity`, is exactly 1. `appendRegions` writes it
  as the path's `fill-opacity` and leaves `stroke` and `stroke-width` alone.
- **A marker's alpha uses the same clamp.** `markerOpacity(marker)` returns 1 with no fill and
  `shapeOpacity(marker.fill, 1)` otherwise. `solidGroundOf` composites the solid plate at that
  alpha, and `render/markers.ts` writes it as a gradient plate's `fill-opacity` only when the fill
  stores an opacity. A stored or foreign `0` or `5` paints 0.05 or 1.
- **A marker is an auto-sized plate, not a disc.** `render/marker-layout.ts` measures the text once
  and is the only geometry source for the renderer and hit test. The minimum is 48 by 40, text wraps
  at 168 px to at most 3 measured lines then ellipsises, and the full text stays in the `<title>`
  and hidden inventory. The plate clamps to the SVG bounds, not the plot. Ground is a solid colour
  or gradient. With no fill of its own, the plate paints its region's colour (the ink inside an
  avoid zone) via `render/paint.ts`'s `markerGroundColor()`, the same colour `editor/state.ts`'s
  `markerDefault()` seeds the picker with; an author's colour is stored and painted verbatim, and a
  gradient keeps its ramp as a frame around an inset solid paper text pad. A default plate's ink
  keeps the style pairing when it reaches 4.5:1, else black or white; an author's colour
  (`fill.colorCustom === true`) takes whichever of black and white reads better. The border is the
  region colour when it clears 3:1 against its surface, else the ink, so a default plate's border is
  always the ink (`markerColors()`'s `accent`) and the region ring survives only over an author's
  colour. `style.layout.markerRadius` is gone. **The marker picker offers Colour and Gradient, never
  Pattern.** `editor/domain/marker.ts`'s `MARKER_FILLS` is the marker's fill policy;
  `editor/selection.ts`'s `markerFills()` feeds it to the picker and carries the style's own
  `gradients` through, and `fills-panel.render()` hides a fill tab with no chips, so a pick lands on
  `fill.color` in every style. `markerDraft()` drops a legacy `fillPattern`, `patternColor` or
  `patternScale` the renderer never reads, while `toMutable()` stays the plain shared copy so a
  region override keeps its hatch.
- **A placed marker keeps the press point.** `editor/geometry.ts`'s `placementPointOf` clamps the
  press to the sheet, not the plot, and `placeMarker` stores that point. A plate that must shift to
  stay on the sheet is shifted by `measureMarker`'s `clampBox`, never by rewriting `marker.at`.
  `editor/drag.ts`'s `onPointerMove` takes a body press through `placementPointOf` (only a leader
  end uses the plot-clamped `toModelOf`), and `render/marker-layout.ts`'s `clampMarkerAt` returns
  `roundPoint` of the clamped plate's centre, so a repeated nudge at the sheet edge does not drift.
- **A press commits the open inline editor before it repaints.** `pointer.ts` routes presses through
  `@repo/ui`'s `createCanvasPointer`; `didDeferPressToEditor` calls `inlineEditor.commitActive()`
  (skipping a press inside `.inline-editor`). The mindsets' `resolveTarget` is `pressTargetOf`,
  which re-reads the target with `document.elementFromPoint`, because the commit replaced the canvas
  and the pressed node with it. The pyramid and the graph use the same shape.
- **A test asserting marker movement must allow for the margin clamp.** On the classic sheet (1205
  wide, plot edge 1157, plate 48), `clampBox`'s `maxX` is 1153, so after one `ArrowRight` the plate
  is pinned and a rightward drag is a no-op. Assert such a gesture on the y axis (a 40 px descent
  has room on the 750-tall sheet) and keep only `|Δx| ≤ 2` as the other-axis check.
- **The marker's edit hook measures the plate, not the group.** `[data-marker-text]` is the element
  `createInlineTextEditor` centres the input on, so it wraps the plate, its optional text pad and
  the words only, never the leader or arrowhead. The outer `[data-marker]` group keeps the leader,
  head and selection ring (plate plus 6 px each side). The plate is the group's only pointer target
  and keeps `cursor: grab`, so no `pointer` rule belongs on the group. The sheet's only `cursor`
  declarations are the editing caret, the region and region-label `pointer` rules and the plate's
  `grab`.
- **A marker-only change moves one PNG at most.** Both presets and every style baseline ship
  `markers: []`. Only `marker-selected-dark` can move; it captures a selected marker, so a new
  selected-state affordance reseeds it. It is the only baseline that carries a leader, so a change
  to the leader alone reseeds it and nothing else.
- **A selected marker shows its arrow affordances.** `render/markers.ts`'s selected block draws
  `[data-marker-leader-grip]` (on an existing leader's tip) and `[data-marker-arrow-arm]` (a disc
  plus glyph beside the plate), both `pointer-events: none` and only when
  `marker.id === selectedMarkerId`, so an export cannot carry them. `render/marker-layout.ts`'s pure
  `arrowButtonOf(box, bounds)` places the disc right of the plate, mirrored left at the sheet edge
  and clamped when both sides fail, adds it to `MarkerLayout`, and `markerHit` returns `'arrow-arm'`
  first inside it. `editor/pointer.ts`'s `hit?.mode === 'arrow-arm'` branch runs after the
  `state.isArmed` placement arm and above the `armedLeader` consume, starting a `mode: 'leader'`
  drag with `fromArrowControl: true`: the tip follows past the 3 px threshold while an armed "Add
  marker" still places on the control. A release that never moved arms `state.armedLeader`; the next
  sheet press sets that marker's tip via `placementPointOf`. `selection.select()`,
  `deleteSelected()`, `Escape`, a toolbar placement and a preset pick (`toolbar.ts`'s `onPick`
  selects before `replaceModel`) clear `armedLeader`. `placeMarker` selects through
  `selection.select`, so an armed "Add marker" that places abandons an armed arrow; a rejected
  placement (`MAX_MARKERS`) keeps the selection, and the armed branch commits only when it wrote a
  tip. The leader's two `line`s and arrowhead `path` sit in a `[data-marker-leader]` group inside
  `[data-marker]`; plate words are read through `[data-marker-text] text`. Both
  `pointer-events: none` nodes cannot carry a CSS `cursor`, so `editor/drag.ts`'s `onPointerMove`
  (no drag in progress) writes `dom.canvas.style.cursor = 'pointer'` while `selectedArrowAffordance`
  reports either affordance, `onPointerDown` and `pointerleave` clear it, and
  `render/marker-hit.ts`'s `arrowAffordanceAt` is the pure predicate (nothing unless selected,
  button radius first, then `MARKER_GRIP_RADIUS` of `leader.to`). The container's inline cursor is
  inherited by the `<svg>`, so the plate's `grab` and region `pointer` rules still win nearer the
  pointer. The discs are also the leader's delete control: `pointer.ts`'s `onContextMenu` acts only
  when `selectedArrowAffordance` names one, cancels the browser menu only there and commits once
  with `marker.target` cleared, so the words, position, fill and `arrow` survive and one undo
  restores the leader; a disc on a leader-less marker still cancels the menu and writes no history
  entry.
- **The leader line stops at the arrowhead's base.** `render/marker-leader.ts`'s
  `leaderGeometry(from, to)` is the one geometry source: `hasHead` is `length >= ARROW_HEAD`, the
  two `line`s end at `end` (`ARROW_HEAD` back from the tip), and the apex is `tip`, keeping the
  round cap and casing inside the triangle. A shorter leader draws no head and a full-length line
  ending at `tip`. `[data-marker-leader-grip]` stays at `layout.leader.to` (the apex), not `end`.
  `appendArrowHead` outlines the head with a `polyline` behind the filled `path`, stroked
  `palette.markerGround` at `LEADER_CASING` (2 px), so the open `polyline` keeps
  `[data-marker-leader] path` at one. Widths are `STROKE.leader` (6, casing plus 2) and `ARROW_HALF`
  (9), so the head's base spans 18 px while `ARROW_HEAD` stays 11. Specs pin the ink `stroke-width`
  6, the 18 px base and the exported `[data-marker-leader]` group's two `line`s and `path`.
- **A double-click places a marker at the pointer.** `pointer.ts`'s `onDoubleClick` runs
  `placeMarker` after its marker-editor branch, with the same clamp, `MAX_MARKERS` warning and
  `pendingNewMarker` bookkeeping. It returns early when an inline editor is active, when armed or
  mid-drag, and on `[data-region-label]`, `[data-edit-field]` or `[data-marker-text]`. **The gesture
  fires only because `selection.select()` short-circuits when the selection is unchanged:** a region
  press re-renders the whole SVG, so two clicks split by a render produce no `click` or `dblclick`;
  removing that guard kills the gesture silently (the pyramid shares it).
- **A marker double-click is recognised on the second `pointerdown`, before the drag is set up.**
  `pointer.ts`'s `onPointerDown` keeps `state.lastMarkerPress: { id, time }` and, if the same marker
  is pressed again within `state.ts`'s `DOUBLE_PRESS_MS` (400) of `event.timeStamp` and the second
  press lands on the plate's body (`hit.mode === 'body'`), clears `state.drag` and opens the inline
  editor. The mode gate keeps a band or leader-grip press its gesture, and no mode is recorded in
  `lastMarkerPress`. A stationary band press on a selected marker still opens the field via
  `editor/drag.ts`'s `onPointerUp`. The `arrow-arm` branch returns first. It must run before the
  drag is created: the first press re-renders and selects the marker, so a second press drifting
  above 3 px would otherwise start a body drag.
- **An armed tip's double-click writes the tip only.** `editor/state.ts`'s
  `MindsetsState.armedTip: { id, time }` is set by `pointer.ts`'s `finishArmedLeader` only when a
  tip was written. `onPointerDown` calls `disarmStaleArmedTip`, dropping it once
  `event.timeStamp - time > DOUBLE_PRESS_MS`. The second press therefore does not open the field:
  `editor/drag.ts`'s `onPointerUp` not-moved-and-selected tail returns when `isArmedTipFor` holds,
  and `onDoubleClick` calls `didConsumeArmedTip` and returns before `placeMarker`. The entry is not
  cleared on pointer release, because `dblclick` arrives after it; `onDoubleClick` clears it once
  read. `DOUBLE_PRESS_MS` and the three armed-tip predicates live in `editor/state.ts`;
  `pressTargetOf` lives in `editor/geometry.ts`.
- **The drag lifecycle is `editor/drag.ts`.** `pointer.ts`'s `createPointer` builds
  `const drag = createDrag(dependencies)` once, and `attach()` binds thin `onPointerMove` and
  `onPointerUp` wrappers that call `drag.move` and `drag.up` (also for `pointercancel`); the
  wrappers exist because `typescript/unbound-method` rejects passing the method reference.
  `createDrag` owns `onPointerMove` (hover cursor, body/leader movement) and `onPointerUp` (commit,
  armed-arm, armed-tip suppression, click-to-type), typed by a `Pick` of `PointerDependencies`: a
  type-only edge, so `pointer.ts` imports `createDrag` at runtime while `drag.ts` imports the type
  back. A new drag gesture belongs in `drag.ts`; a new press rule stays in `pointer.ts`.
- **The inventory for AT is `sheetInventory`.** `editor/render.ts` appends a `.sr-only`
  `[data-marker-summary]` inventory beside the SVG (never inside it, so an export cannot carry it).
  In reading order it names every region the sheet draws (`Mindsets` when `view.regionLabels`), the
  shown avoid zones (`Avoid zones`, only when both view toggles draw them) and the test suites
  (`Test suites`, only when markers exist). Blank markers are dropped on commit; new typing caps at
  `MARKER_TEXT_MAX` 120, while old links are not rejected.
- **Marker baseline:** `marker-selected-dark` (`visual.spec.ts`, "a selected marker in dark mode"),
  both engines: unicorn in dark mode, seeded via storage, with a leader pulled from the arrow
  control so the shots carry `[data-marker-arrow-arm]` and `[data-marker-leader-grip]`. **The
  painted border band is the hit band.** `markerHit` in `render/marker-hit.ts` tests
  `MarkerLayout.borderWidth` (`style.stroke.markerRing`): a rounded rect expanded by
  `borderWidth / 2` with radius `box.rx + borderWidth / 2`. The stroke's outer half pulls a leader,
  the unpainted square outside a corner does not, and `marker-layout.test.ts` pins both. A press on
  the painted outer border (`box.x + 1`) must hit on both engines; Firefox truncates
  `PointerEvent.clientX` to an integer, and `markers.spec.ts` bands keep `box.x + 4.5`, the middle
  of the 6 px `MARKER_BODY_INSET` band. Coverage includes plate minimum, ellipsis, leader drag,
  arrow-key nudge, blank-marker drop, border-contrast fallback, gradient pad and dark-fill ink flip.
  Out of scope: keyboard marker selection, pointer crosshair, markers on a shape.
- **The Simplified preset differs only in its parameter block:** five rectangles and one avoid block
  on the same axes, drawn by the same renderer. Full is the detailed model; Simplified may be crude,
  and refining it later is editing numbers. `model/regions.ts` holds both blocks as closed polygons
  built once at module load.
- **The source split's seams:** `model/regions.ts` owns the preset data, `model/parse.ts` the
  payload parsers (`model/index.ts` re-exports `parseModel`), `render/marker-hit.ts` the hit test,
  `render/paint-defs.ts` the `<defs>` emitters, `render/marker-leader.ts` the leader geometry,
  `editor/geometry.ts` the pointer geometry, `editor/draft.ts` the picker draft, and
  `editor/compose.ts` the `createEditor` wiring. `editor.ts` keeps the public names but cannot be a
  bare `export { createEditor } from './editor/compose'`: `knip` then reads the re-exported
  `EditorDom` and `Warn` as unused, while `unicorn/prefer-export-from` rejects a local `export type`
  of imported names. It annotates
  `const createEditor: (handlers, dom, warn) => MindsetsEditor = composeEditor` and re-exports the
  types with `export type … from './editor/host'`.
- **More mindsets later is a data edit.** Region ids are strings, the region list has no fixed
  length, the style ramp cycles, and an unknown icon name renders a dot.
- **The six-region cases prove the list has no fixed length, in the model and the render.** Both
  prepend `SIXTH_MINDSET` from `apps/test-automation-mindsets/tests/fixtures/six-region.ts` (a
  `sixth-mindset` region over first-steps' area). The unit case asserts `parseModel` keeps all six
  ids in order and `mindsetAt` answers `sixth-mindset` at `(1, 5)`; the GUI case loads it through
  `#p=…&s=draftsman` and asserts six `[data-region]` paths, six `[data-region-label]` groups and six
  `defs pattern[id^="tam-pat-"]` defs. Slicing `model.regions` to five in `appendRegions`,
  `appendRegionLabels` or `appendPaintDefs` reds that layer's own count. The sixth is prepended
  because the full plane tiles, so first match answers.
- **No emoji on the sheet.** The original's emoji are replaced by vector icons drawn as paths,
  because an exported SVG cannot rely on an emoji font no style owns. The five region glyphs in
  `render/icons.ts` must read at 22 px in both seats (inside the seat disc and on the plane), so a
  glyph may not borrow the disc as its own shape, and every redraw is judged by the owner in the
  reseeded baselines, never by a spec. The model's icon name is payload data (`handshake` rides in
  `#p=`, so a drawing may change but its key may not), and the enterprise glyph is the sphere with
  one meridian and the equator (owner rule). `render/labels.ts`'s `iconSeat` and the avoid label's
  `seat: false` rule are `styles.md`'s label entries.
- **A dismissing press stores no redundant override.** `createPopoverLifecycle`'s document-capture
  `pointerdown` (`packages/ui/src/color-picker/lifecycle.ts`) closes the picker before
  `editor/pointer.ts`'s canvas handler calls `select()`, so `editor/draft.ts`'s `syncDraft` sees a
  closed picker and rebuilds the draft for the pressed region. The deferred `onChange` must then not
  write that pristine draft as `fills[<pressed region>]`. `createDraft`'s `isDraftDirty` records an
  author edit: set through `markDirty()` by `repaint` and the `opacity`, `stop`, `hatch` and `solid`
  `patch` callbacks, reset when `syncDraft` takes a new target, and checked by `writeDraft`
  (`!isDraftDirty || state.draft === undefined`), so the close-time `onChange` persists an edited
  draft's default-`opacity` deletion but not a rebuilt ramp. An override equal to the ramp is not
  harmless: `render/paint.ts`'s `regionShape` prefers any override, so the region stops following
  the style across a switch.
- **`syncDraft` rebuilds the draft on `Delete`/`Backspace`; there is no picker-open early return.**
  `editor/selection.ts`'s `createSelection` has one rebuild branch: `deleteSelected` filters the
  marker out and calls `draft.syncDraft()`, so `state.draftTarget = {}`, `isDraftDirty = false` and
  `state.draft = undefined` run, and `toolbar.ts`'s `syncToolbar` hides the trigger and closes the
  picker. Its callers follow a pointer that already closed the picker.
- **Undo rebuilds the picker draft through the model object's identity.**
  `apps/test-automation-mindsets/src/editor/compose.ts`'s `createEditor` holds
  `let renderedModel = model()`; `render` compares `model()` with it and, on a different object,
  reassigns it, sets `state.draft = undefined`, calls `selection.syncDraft()`, then paints.
  `SnapshotHistory.step` returns a freshly parsed model and `model-history.ts`'s `step` installs it
  wholesale before `onChange`, so undo trips the check; an in-place edit keeps the object and the
  draft survives an ordinary repaint.
- **An export carries the builder URL below the frame; the canvas does not.**
  `render/attribution.ts`'s `appendAttribution` draws one right-aligned `palette.hint` text in the
  style's fallback face, the face every other text node names. `render/index.ts`'s `renderSheet`
  calls it and draws the frame at `layout.frameHeight` only when
  `RenderOptions.shouldDrawAttribution === true`; `layoutSheet` grows the export only then, so
  `builder.ts`'s `exportSheet.render` carries the band while `editor/render.ts` (no flag) keeps the
  canvas height and no baseline moves.
- **A style or theme switch resyncs a pristine draft, and an untouched picker commit writes no
  override.** `editor/draft.ts`'s `createDraft` records `renderedStyleId` (`style().id`) and
  `isRenderedDark` (`isDarkMode()`). `syncChrome(isPickerOpen)` returns when both are unchanged,
  otherwise stores them and, when `isDraftDirty` is false and the picker is closed, calls
  `syncDraft()`. `selection.ts`'s `syncChrome` passes `colorPicker.isOpen()`, and `compose.ts`'s
  `render` calls `selection.syncChrome()` before `renderer.render()`. A preset reports even when it
  picks the shape's own seed (`packages/ui/src/color-picker/index.ts`'s `onPreset` to `afterEdit` to
  live `onInput`), which would set `isDraftDirty` through `shapeFill`'s `patch.solid`;
  `selection.ts`'s colour-picker `onInput` therefore returns when a pristine draft re-applies
  `shapeFill.seed()` at `shapeFill.opacity()` (an untouched `Enter` is already suppressed by
  `applyText`), so `writeDraft`'s `!isDraftDirty` return keeps an untouched commit out of the model.
  Reopening a picker after a dismissing press must wait out `DISMISS_GUARD_MS` (350 ms,
  `packages/ui/src/color-picker/placement.ts`).
- **A mutation that fails at setup is not a red.** The mutation first tried on `RISK-app-tam-13`
  removed `syncDraft()` and red `openColorPicker` at a 30 second timeout: the fixture could not run,
  not the assertion catching the defect. The row's current one-line guarded retarget was the real
  mutation; a ledger row is `tested` only when the failing line is the assertion it claims.
- **The canvas-selection case needed the pressed region's own path.**
  `the canvas still selects after the picker has been used` originally asserted only that a
  selection existed, so the first region satisfied it and the case stayed green with the second
  press swallowed; it now reads the pressed region's `d` and requires the selection outline to move
  to it.
- **`syncChrome`'s in-flight guard is proven at the draft, not through the GUI style switch.**
  `tests/unit/draft.test.ts` pins both halves of `editor/draft.ts`'s `syncChrome` guard, a dirty
  draft across a style switch and an open-picker draft across a theme switch; the GUI style-switch
  case stays green under the guard's removal because the live edit has already reached the model.
