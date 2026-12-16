# Test Automation Mindsets builder

Index and rules: `model-builders.md`.

- **Contract:** `REQUIREMENTS.md` (requirements only, written before the tests) and
  `tests/REQUIREMENTS.md` (what is proven). Id tag is **`tam`**: `verify:risks` reads the tag the
  doc declares, not the app's dashed directory name, and a tag may contain dashes.
- **e2e port: 8100.** Do not share; the root `pnpm test` serializes the suites.
- **The descriptor is the model's own sentence** (`presets.ts`), drawn under the title, editable,
  exported and carried in `#p=`, so it must be true on the default sheet. The descriptor, the grid
  majors and the title are drawn on every sheet, so a change to any of them moves **every canvas
  baseline**: reseed per `tests.md`'s "The change that moves pixels reseeds them".
- **One grid rule set:** every log subdivision (1–9, 10–90, 100–900, 1000) is a solid hairline at
  40% opacity snapped to a half pixel, drawn _under_ the fills; the unit changes (10 and 100) are
  **fully opaque** and drawn _over_ them, or a region hides them. Half opacity made the majors
  disappear into the loud fills (cartoon, unicorn), which is what the owner reported as invisible
  ticks. Dashed minor rules at 28 subdivisions read as noise.
- **The rotated y descriptor hugs the widest tick word (2026-11-28).** `render/axes.ts`'s
  `yAxisTitleX(style, plot)` measures every `AXIS_Y` tick's word with `fontSpec`/`textWidth` in the
  style's own `tickLabel` role and returns `plot.x − layout.tickGap − widest − …`. The pad is
  `titleClearance(style.typography.roles.axisTitle)` in `@repo/svg` (`packages/svg/src/text.ts`),
  called by both renderers (TAM's `yAxisTitleX` and SLR's `yTitleX`) and by TAM's unit tier.
  `appendAxes` places the rotated name at that x; the old fixed `axisTitleGap` (136) is gone from
  `LAYOUT` and `MindsetsLayout`.
- **The title's vertical placement follows its role size, not the band (owner, 2026-11-29).**
  `render/layout.ts`'s `titleBaseline(marginTop, band, size)` puts the title's ink top at
  `TITLE_INK_TOP` (0.25) of the band, where the old 34 px title's ink sat, and adds `INK_ASCENT`
  (0.7) × `typography.roles.title.size` to reach the baseline. A smaller title therefore rises
  instead of floating: `plot.y`, `LAYOUT.titleSpace` (64) and the sheet height are the band's and
  never move, and no style states a title offset of its own.
- **The frame's top and left blanks are the sheet's padding (owner, 2026-11-29).** `vocabulary.ts`'s
  `LAYOUT.margin.top` is `padding − titleSpace × TITLE_INK_TOP` = `28 − 64 × 0.25` = **12**, so
  `render/layout.ts`'s `titleBaseline` puts the title's ink top 28 px below the frame in every
  style; `plot.y` is 76 and a no-title sheet's `plot.y` is 40. `LAYOUT.margin.left` is
  `ceil(widest y tick word) + tickGap(10) + titleClearance(12) + (axisTitle.size + 6)/2 (10) + padding(28)`
  = `ceil(widest) + 60` = **157** (bartosz's `2 departments` measures 96.64 px in the browser), so
  the tightest rotated y name's ink sits just over 28 px from the frame (28.36 on bartosz, the
  `ceil`'s rounding) and every other style gets more. `SHEET_WIDTH` is 1205, the column 1231 and the
  classic sheet 750 tall; both margins are one number for every style (`render.test.ts` "no style
  overrides the margin or the band"), so `plot.x`/`plot.y` do not move on a style switch.
- **Settled by the owner (2026-10-31):** no pointer crosshair in v1; a title above and a description
  below, edited in place the way `app-pyr` does it; colours are the author's (region surfaces,
  marker bodies, leader arrows) through the shared picker; more mindsets must be possible without
  code changes; presets are **Full** and **Simplified**; emoji are replaced by vector icons.
- **Two kinds of data.** The style paints what the model does not override; the model is
  `{ version, title?, descriptor?, regions, avoid, fills?, markers[] }` and is what `#p=` carries.
  `regions` and `avoid` are closed polygons in model units (x = test scope %, y = people, log): they
  **are** the mindset parameters, so no geometry id is looked up. A marker is
  `{ id, text, at, target, fill?, arrow? }`.
- **The selection indicator is drawn as a casing (2026-11-08).** `appendRegions` emits a
  chip-coloured halo path (`data-selection-halo`, width 5) under the dashed path
  (`data-selection="region"`); the chip colour is the one token every style pairs with its ink, so
  it holds in all seven and both themes. Pinned by the `fills.spec.ts` style loop; exports are
  unaffected, because they re-render with no selection.
- **A region's alpha comes from the fill, never the border (2026-11-24).** `render/paint.ts`'s
  `regionOpacity(model, style, region, index, isDark)` is `shapeOpacity(regionShape(…), 1)`, so it
  reads the same resolved `ShapeFill` the fill does and a region with no override (or an override
  without `opacity`) is exactly `1`, so every style's ramp paints as before. `appendRegions` writes
  it as the path's `fill-opacity` and leaves `stroke`/`stroke-width` alone. Pinned in
  `fills.spec.ts` by "a region paints at the alpha the picker stored".
- **A marker's alpha uses the same clamp (2026-12-03).** `render/paint.ts`'s `markerOpacity(marker)`
  returns `1` with no fill and `shapeOpacity(marker.fill, 1)` otherwise; `solidGroundOf` composites
  the solid plate at that alpha and `render/markers.ts` writes it as a gradient plate's
  `fill-opacity` only when the fill stores an opacity, so an ordinary marker's DOM is unchanged. The
  picker already bounds the value, so only a stored or foreign `0`/`5` can reach it; those paint
  `0.05`/`1` rather than the paper or an invisible plate. Pinned by `RISK-app-tam-37` in
  `tests/unit/render.test.ts` and `tests/unit/marker-layout.test.ts`, and by `markers.spec.ts` for
  the DOM-only gradient attribute.
- **A marker is an auto-sized plate (2026-11-08), not a disc.** `render/marker-layout.ts` measures
  the text once and is the only geometry source for the renderer and the editor's hit test. Minimum
  48×40, text wraps at 168 px to at most 3 measured lines then ellipsises; the full text stays in
  the `<title>` and the hidden inventory. The plate clamps to the **SVG** bounds, not the plot.
  Ground is a solid colour or a gradient; with no fill of its own, the plate paints its **region's
  colour** (the ink inside an avoid zone) via `render/paint.ts`'s `markerGroundColor()`, which is
  also the colour `editor/state.ts`'s `markerDefault()` seeds the picker with. An author's colour is
  stored and painted verbatim; a gradient keeps its ramp as a frame around an inset solid paper text
  pad. A default plate's ink keeps the style's own pairing when it reaches 4.5:1 and otherwise takes
  black or white; an author's colour (`fill.colorCustom === true`) takes whichever of black and
  white reads better. The border is the region colour when it clears 3:1 against the surface it
  frames, else the ink; a default plate's surface **is** the region colour, so a default marker's
  border is always the ink (`markerColors()`'s `accent`), and the region identity the ring carries
  survives only over an author's colour (classic light, `#23201a` on `#c0392b`, 2.99:1).
  `style.layout.markerRadius` is gone. **Marker picker: Colour + Gradient, never Pattern.**
  `editor/domain/marker.ts`'s `MARKER_FILLS` is the marker's fill policy; `editor/selection.ts`'s
  `markerFills()` feeds it to the picker and carries the style's own `gradients` through, and
  `fills-panel.render()` hides a fill tab with no chips, so a pick lands on `fill.color` in every
  style and a gradient-mode style keeps its ramps on the Gradient tab. `editor/domain/marker.ts`'s
  `markerDraft()` drops a legacy `fillPattern`/`patternColor`/`patternScale` the renderer never
  reads, while `toMutable()` stays the plain shared copy so a region override keeps its hatch.
- **A placed marker keeps the press point (2026-11-16).** `editor/geometry.ts`'s `placementPointOf`
  clamps the press to the **sheet**, not the plot, and `placeMarker` stores that point directly; a
  plate that must shift to stay on the sheet is shifted by `measureMarker`'s `clampBox`, never by
  rewriting `marker.at`. Placement, drag and nudge all keep that point: `editor/drag.ts`'s
  `onPointerMove` takes a body press through `placementPointOf` (only a leader end uses the
  plot-clamped `toModelOf`), and `clampMarkerAt` in `render/marker-layout.ts` returns `roundPoint`
  of the **clamped plate's centre**, so a marker may store a point outside the axes and a repeated
  nudge against the sheet's edge does not drift.
- **A press commits the open inline editor before it repaints (2026-11-17).** `pointer.ts` routes
  presses through `@repo/ui`'s `createCanvasPointer`, whose `didDeferPressToEditor` calls
  `inlineEditor.commitActive()` (skipping a press inside `.inline-editor`, so caret placement does
  not commit) before the candidates run; the mindsets' `resolveTarget` is `pressTargetOf`, which
  re-reads the press target with `document.elementFromPoint`, because the commit replaced the canvas
  and the pressed node with it, the same shape `shift-left-right` and `test-pyramid` use.
- **A marker at the right margin has no horizontal travel left (2026-11-23).** On the classic sheet
  (1205 wide, plot edge 1157, plate 48) `clampBox`'s `maxX` is 1153, so after one `ArrowRight` the
  plate is pinned and any rightward drag is a no-op; every `x` assertion around it holds for a drag
  that does nothing. Assert such a gesture on the **y** axis (a 40 px descent has room: sheet 750)
  and keep only `|Δx| ≤ 2` as the other-axis check.
- **The marker's edit hook measures the plate, not the group (2026-11-16).** `[data-marker-text]` is
  the element `createInlineTextEditor` centres the input on, so it must wrap the plate, its optional
  text pad and the words only, never the leader line or the arrowhead, or a marker with an arrow
  types on with its box parked halfway to the tip. The outer `[data-marker]` group keeps the leader,
  the head and the selection ring; the ring stays outside the hook, because it is the plate plus 6
  px on every side. The plate is that group's only pointer target and keeps `cursor: grab`: a marker
  is dragged as well as typed on, so no `pointer` rule belongs on the group (`shift-left-right`'s
  phase and event labels follow the same grab rule). The sheet's only `cursor` declarations are the
  editing caret, the region and region-label `pointer` rules and the plate's `grab`.
- **A marker-only change moves one PNG at most.** Both presets and every style baseline ship
  `markers: []`, so the preset and style captures can never hold a marker or a leader: only
  `marker-selected-dark` can move, and it captures a _selected_ marker, so a new selected-state
  affordance reseeds it. It is also the only baseline that carries a leader, so a change to the
  leader alone reseeds it and nothing else.
- **A selected marker shows its arrow affordances (2026-11-22).** `render/markers.ts`'s selected
  block draws `[data-marker-leader-grip]` (a circle on an existing leader's tip) and
  `[data-marker-arrow-arm]` (a disc plus glyph beside the plate), both `pointer-events: none` and
  only when `marker.id === selectedMarkerId`, so an export cannot carry them.
  `render/marker-layout.ts`'s pure `arrowButtonOf(box, bounds)` places the disc (right of the plate,
  mirrored left at the sheet edge, clamped when both sides fail) and adds it to `MarkerLayout`;
  `markerHit` returns `'arrow-arm'` first inside it. The control is also a drag handle:
  `editor/pointer.ts`'s `hit?.mode === 'arrow-arm'` branch runs after the `state.isArmed` placement
  arm and above the `armedLeader` consume, and starts a `mode: 'leader'` drag with
  `fromArrowControl: true`, so the tip follows the pointer past the 3 px threshold while an armed
  "Add marker" still places even on the control. A release that never moved arms
  `state.armedLeader`; the next press on the sheet sets that marker's tip via `placementPointOf`.
  `selection.select()`, `deleteSelected()` (which can see a live armed arrow) and `Escape` clear
  `armedLeader`, as does a toolbar placement or a preset pick (`toolbar.ts`'s `onPick` selects
  before `replaceModel`), so the arm cannot survive onto a marker the preset removed. `placeMarker`
  selects through `selection.select` instead of writing `state.selected`, so an armed "Add marker"
  press that places abandons an armed arrow. A rejected placement (`MAX_MARKERS`) changes no
  selection and keeps it. `pointer.ts`'s armed branch commits only when it wrote a tip. The leader's
  two `line`s and its arrowhead `path` sit in a `[data-marker-leader]` group inside `[data-marker]`,
  and the specs count and measure them through that group; the plate's words are read through
  `[data-marker-text] text`. Both `pointer-events: none` nodes cannot carry a CSS `cursor`, so
  `editor/drag.ts`'s `onPointerMove` (only when no drag is in progress) writes
  `dom.canvas.style.cursor = 'pointer'` while `editor/geometry.ts`'s `selectedArrowAffordance`
  reports either affordance, `onPointerDown` and `pointerleave` clear it, and
  `render/marker-hit.ts`'s `arrowAffordanceAt` is the pure predicate (nothing unless selected, the
  button radius first, then `MARKER_GRIP_RADIUS` of `leader.to`). The container's inline cursor is
  inherited by the `<svg>`, so the plate's `grab` and region `pointer` rules still win nearer the
  pointer. The same two discs are the leader's delete control: `pointer.ts`'s `onContextMenu` acts
  only when `selectedArrowAffordance` names one, cancels the browser menu only there and commits
  once with `marker.target` cleared, so the words, position, fill and `arrow` survive and one undo
  restores the leader; a disc on a leader-less marker still cancels the menu and writes no history
  entry.
- **The leader line stops at the arrowhead's base (2026-11-23).** `render/marker-leader.ts`'s
  `leaderGeometry(from, to)` is the one geometry source: `hasHead = length >= ARROW_HEAD`, the two
  `line`s end at `end` (the head's base, `ARROW_HEAD` back from the tip) and the head's apex is
  `tip`, so the `stroke-linecap: round` cap and its casing sit inside the triangle instead of past
  the point. A leader shorter than `ARROW_HEAD` draws no head and keeps a full-length line ending at
  `tip`. The selected marker's `[data-marker-leader-grip]` stays at `layout.leader.to` (the apex),
  not `end`. The head's outline is a `polyline` behind the filled `path` in `appendArrowHead`,
  stroked `palette.markerGround` at `LEADER_CASING` (2 px), the same halo the shaft's casing is
  built from, so the tip's border is as wide as the line's; the open `polyline` keeps
  `[data-marker-leader] path` at one. The leader's two widths are `vocabulary.ts`'s `STROKE.leader`
  (6, casing at `+ 2`) and `marker-leader.ts`'s `ARROW_HALF` (9), so the head's base spans 18 px
  while `ARROW_HEAD` stays 11. `markers.spec.ts` pins the ink `stroke-width` 6 and the 18 px base,
  and `export-details.spec.ts` asserts the exported file carries the `[data-marker-leader]` group,
  its two `line`s and its `path`, because the affordance-absence checks cannot see a dropped leader.
- **A double-click places a marker at the pointer (2026-11-16).** `pointer.ts`'s `onDoubleClick`
  runs `placeMarker` after its marker-editor branch, so a double-click on the free plane lands a
  marker where the armed control would put it: same clamp, `MAX_MARKERS` warning and
  `pendingNewMarker` bookkeeping. It returns early when an inline editor is active, when armed or
  mid-drag, and on `[data-region-label]`/`[data-edit-field]`/`[data-marker-text]`. **The gesture
  only fires because `selection.select()` short-circuits when the selection is unchanged:** a region
  press re-renders, and `render()` replaces the whole SVG, so if that happens between the two clicks
  the browser emits no `click`/`dblclick` at all. Remove that guard and the gesture dies silently
  (the pyramid has the same guard for the same reason).
- **A marker double-click is recognised on the second `pointerdown`, before the drag is set up
  (2026-11-22).** `pointer.ts`'s `onPointerDown` keeps `state.lastMarkerPress: { id, time }` and, if
  the same marker is pressed again within `state.ts`'s exported `DOUBLE_PRESS_MS` (400) of
  `event.timeStamp` **and the second press lands on the plate's body (`hit.mode === 'body'`)**,
  clears `state.drag` and opens the inline editor instead of dragging. The mode gate keeps a band or
  leader-grip press the gesture it was, so a drag still pulls or moves a leader (`REQ-app-tam-10`),
  and no mode is recorded in `lastMarkerPress`; a stationary band press on a selected marker still
  opens the field via `editor/drag.ts`'s `onPointerUp`. The `'arrow-arm'` branch returns first, so a
  press on a selected marker's arrow control inside the window starts a leader drag instead of
  typing. It must run before the drag is created: the first press re-renders the sheet and selects
  the marker, so a second press that drifts above the 3 px drag threshold would otherwise start a
  body drag and nudge the plate. `markers.spec.ts`'s "a double-click on a marker opens its editor
  and does not nudge it" drifts the second press 6 px and is red without the branch; "a band press
  inside the double-click window still pulls a leader" pins the mode gate, and "a band press inside
  the double-click window pulls an existing leader again" pins the move-an-existing-target path.
- **An armed tip's double-click writes the tip only (2026-11-27).** `editor/state.ts`'s
  `MindsetsState.armedTip: { id, time }` is set by `pointer.ts`'s `finishArmedLeader` in the
  `armedLeader` branch only when a tip was written; `onPointerDown` calls `disarmStaleArmedTip`,
  which drops it once `event.timeStamp - time > DOUBLE_PRESS_MS`. The second press of that pair
  therefore does not open the field: `editor/drag.ts`'s `onPointerUp` not-moved-and-selected tail
  returns when `isArmedTipFor(state, gesture.marker.id, timeStamp)` holds, and `onDoubleClick` calls
  `didConsumeArmedTip` and returns before `placeMarker`. The entry is deliberately not cleared on
  the pointer release, because `dblclick` arrives after it, and `onDoubleClick` clears it once read.
  `DOUBLE_PRESS_MS` and those three armed-tip predicates live in `editor/state.ts`; `pressTargetOf`
  lives in `editor/geometry.ts`. `markers.spec.ts` "a double-click with an armed arrow sets the tip
  and does not open the field" is red before: the field opened, and without the `onDoubleClick`
  guard the same pair places a second marker.
- **The drag lifecycle is `editor/drag.ts` (2026-11-27).** `pointer.ts`'s `createPointer` builds
  `const drag = createDrag(dependencies)` once, and `attach()` binds thin `onPointerMove` /
  `onPointerUp` wrappers that call `drag.move` / `drag.up` (also for `pointercancel`); the wrappers
  exist because `@typescript-eslint/unbound-method` rejects passing the method reference.
  `drag.ts`'s `createDrag` owns `onPointerMove` (the hover cursor and body/leader movement) and
  `onPointerUp` (commit, the armed-arm, armed-tip suppression, click-to-type), typed by
  `DragDependencies = Pick<PointerDependencies, 'state' | 'canvas' | 'model' | 'render' | 'onCommit' | 'syncDraft' | 'inlineEditor'>`:
  a type-only edge, so `pointer.ts` imports `createDrag` at runtime while `drag.ts` imports the type
  back (the shape `monorepo.md` records for `color.ts` and `builder-manifest.ts`). A new drag
  gesture belongs in `drag.ts`; a new press rule stays in `pointer.ts`.
- **The inventory for AT is `sheetInventory` (2026-11-28):** `editor/render.ts` appends a `.sr-only`
  `[data-marker-summary]` inventory beside the SVG (never inside it, so an export cannot carry it).
  In reading order it names every region the sheet draws (`Mindsets` when `view.regionLabels`), the
  shown avoid zones (`Avoid zones`, only when both view toggles draw them) and then the test suites
  (`Test suites`, only when markers exist). Blank markers are dropped on commit; new typing caps at
  `MARKER_TEXT_MAX` 120, while old links are not rejected.
- **Marker baseline:** `marker-selected-dark` (`visual.spec.ts`, "a selected marker in dark mode"),
  both engines: unicorn in dark mode, seeded via storage, with a leader pulled from the arrow
  control so the painted shots carry the selected marker's `[data-marker-arrow-arm]` and
  `[data-marker-leader-grip]`; the control's disc is the engine-safe gesture the seed uses. **The
  painted border band is the hit band.** `markerHit` in `render/marker-hit.ts` tests the painted
  bounds: `MarkerLayout.borderWidth` carries `style.stroke.markerRing`, and the inside test is a
  rounded rect expanded by `borderWidth / 2` with radius `box.rx + borderWidth / 2`. So the stroke's
  outer half pulls a leader, the unpainted square outside a rounded corner does not, and
  `marker-layout.test.ts` pins the painted edge as the boundary plus the corner as a miss. A press
  on the painted outer border (`box.x + 1`) must hit the marker on both engines; Firefox truncates
  `PointerEvent.clientX` to an integer, so a boundary read must allow for that. The five band
  presses in `markers.spec.ts` keep `box.x + 4.5`, the middle of the 6 px `MARKER_BODY_INSET` band
  once the stroke is accounted for. Coverage includes the plate minimum, long-label ellipsis, leader
  drag, arrow-key nudge, blank-marker drop, border-contrast fallback, gradient pad and dark-fill ink
  flip. **Out of scope:** keyboard selection of markers (owner), pointer crosshair,
  markers-on-a-shape.
- **The Simplified preset differs only in that parameter block:** five rectangles and one avoid
  block on the same axes, drawn by the same renderer. Full is the detailed model; Simplified is
  allowed to be crude, and refining it later is editing numbers. `model/regions.ts` holds the two
  parameter blocks as closed polygons built once at module load; nothing downstream sees a curve.
- **The source split's seams (2026-12-15).** `model/regions.ts` owns the preset parameter data,
  `model/parse.ts` the payload parsers (`model/index.ts` re-exports `parseModel`),
  `render/marker-hit.ts` the hit test, `render/paint-defs.ts` the `<defs>` emitters,
  `render/marker-leader.ts` the leader geometry and head, `editor/geometry.ts` the pointer
  geometry/hit-testing, `editor/draft.ts` the picker draft (`createDraft`), and `editor/compose.ts`
  the `createEditor` wiring. `editor.ts` keeps the public names but cannot be a bare
  `export { createEditor } from './editor/compose'`: knip then reads the re-exported
  `EditorDom`/`Warn` as unused, while `unicorn/prefer-export-from` rejects a local `export type` of
  imported names. It therefore annotates
  `const createEditor: (handlers, dom, warn) => MindsetsEditor = composeEditor` and re-exports the
  types with `export type … from './editor/host'`; both gates stay green.
- **More mindsets later is a data edit.** Region ids are strings, the region list has no fixed
  length, the style ramp cycles, and an unknown icon name renders a dot.
- **The six-region cases prove the list has no fixed length, in the model and in the render
  (2026-12-02).** Both prepend the shared `SIXTH_MINDSET` from
  `apps/test-automation-mindsets/tests/fixtures/six-region.ts` (a `sixth-mindset` region over
  first-steps' area). The unit case (`tests/unit/model.test.ts`, `RISK-app-tam-35`) asserts
  `parseModel` keeps all six ids in order and `mindsetAt` answers `sixth-mindset` at `(1, 5)`; a cap
  of five in `parseRegions` reds it. The GUI case (`tests/e2e/smoke.spec.ts`) loads it through
  `#p=…&s=draftsman` and asserts six `[data-region]` paths, six `[data-region-label]` groups and six
  `defs pattern[id^="tam-pat-"]` defs; slicing `model.regions` to five in `appendRegions`,
  `appendRegionLabels` or `appendPaintDefs` reds that layer's own count. The sixth is prepended
  because the full plane tiles, so first-match is what makes it answer.
- **Geometry, verbatim from the original** (x = test scope %, y = organisation scope in people, log
  1–1000; bands at y 10 and y 100):

    ```text
    people      (20,1) (30,2) (35.5,3) (40,4) (44.3,5) (50,6) (59,7) (70,8) (80,9) (100,9.8) (100,10)
    team        (7,100) (7.4,90) (7.9,80) (8.6,70) (9.6,60) (11,50) (13,40) (16,30) (23,20) (50,10) (100,10)
    department  (2,1000) (2.05,900) (2.1,800) (2.2,700) (2.4,600) (2.6,500) (3,400) (3.5,300) (4.6,200) (7,100)
    cherryCurve (12,1) (17,2) (20,3) (22,4) (24,5) (26,6) (28,7) (30,8) (32,9) (35,10)
    firstStepsEdge x 2, y 1–10
    ```

    Regions: first-steps (x < 2), cherry-pick (2 ≤ x < cherry(y)), everything (x ≥ cherry(y)) in the
    y 1–10 band; multi-team (y 10–100) and enterprise (y 100–1000) to the left of their curves.
    Avoid zones are the complement: below `people`, above `team`, above `department`.

- **No emoji on the sheet.** The original's 👣🍒🚀🤝🌍🚫 are replaced by vector icons drawn as
  paths, because an exported SVG cannot rely on an emoji font no style owns. The five region glyphs
  in `render/icons.ts` must read at 22 px **in both seats**, inside the seat disc (six styles) and
  on the plane (draftsman, avoid), so a glyph may not borrow the disc as part of its own shape, and
  every redraw is judged by the owner in the reseeded baselines, never by a spec (no assertion reads
  a glyph's look). Two constraints are durable: the model's icon **name** is payload data
  (`handshake` rides in `#p=`, so a drawing may change but its key may not), and the enterprise
  glyph is the sphere with one meridian and the equator, because the closed-continent form was
  rejected as unrecognisable (owner, 2026-11-28). `render/labels.ts`'s `iconSeat` seats each
  **region** icon on a chip-coloured disc edged like the label box (`chipStroke` for `chip`/`plate`,
  `ink` for `bubble`), painted in the words' colour; `draftsman` is `plain-halo`, has no seat and
  keeps the icon on the plane in `regionLabel`. The **avoid** label opts out with `seat: false` and
  keeps its icon on the plane, because `avoid` on the chip misses 3:1 in four dark styles. The rules
  are `styles.md`'s label and `chipStroke` entries; `tests/e2e/icons.spec.ts`'s `RISK-app-tam-20`
  case pins the grounded branch on de-stijl dark, where `chipText` and `regionLabel` differ.
- **A dismissing press stores no redundant override.** `createPopoverLifecycle`'s document-capture
  `pointerdown` (`packages/ui/src/color-picker/lifecycle.ts`) closes the picker before
  `editor/pointer.ts`'s canvas bubble handler calls `select()`, so `editor/draft.ts`'s `syncDraft`
  sees a closed picker and rebuilds the draft for the pressed region; the deferred `onChange` must
  then not write that pristine draft as `fills[<pressed region>]`. `createDraft`'s `isDraftDirty`
  records an author edit: set through `markDirty()` by `repaint` and the
  `opacity`/`stop`/`hatch`/`solid` `patch` callbacks, reset when `syncDraft` takes a new target, and
  checked by `writeDraft` (`!isDraftDirty || state.draft === undefined`), so the close-time
  `onChange` still persists an edited draft's default-`opacity` deletion but not a rebuilt ramp.
  `fills.spec.ts`'s "the dismissing press commits to the region it opened on" decodes the settled
  `#p=` and asserts `fills['cherry-pick'].color` is `#123456` while `fills['multi-team']` is
  `undefined`. An override equal to the ramp is not harmless: `render/paint.ts`'s `regionShape`
  prefers any override, so the region stops following the style across a switch.
- **`syncDraft` rebuilds the draft on `Delete`/`Backspace`; there is no picker-open early return.**
  `editor/selection.ts`'s `createSelection` has one rebuild branch: `deleteSelected` filters the
  marker out and calls `draft.syncDraft()`, so `state.draftTarget = {}`, `isDraftDirty = false` and
  `state.draft = undefined` run, and `toolbar.ts`'s `syncToolbar` hides the trigger and closes the
  picker. Nothing misreads that as the dismissing-press guard, because the document-capture
  `pointerdown` already closed the picker before `select()`, and every other caller (`select`,
  `editing.ts`, `drag.ts`, `pointer.ts`) follows a pointer that closed it. `fills.spec.ts`'s
  "deleting the selected marker while its picker is open leaves no draft" asserts the marker and
  `.color-popover` count 0 and the trigger hidden; remove the `syncDraft()` call from
  `deleteSelected` and the popover count stays 1.
- **Undo rebuilds the picker draft through the model object's identity.**
  `apps/test-automation-mindsets/src/editor/compose.ts`'s `createEditor` holds
  `let renderedModel = model()`; its `render` compares `model()` with it and, on a different object,
  reassigns it, sets `state.draft = undefined`, calls `selection.syncDraft()`, then paints.
  `SnapshotHistory.step` returns a freshly parsed model and `packages/ui/src/model-history.ts`'s
  `step` installs it wholesale before `onChange`, so undo trips the check; an in-place edit keeps
  the object, and the picker's in-flight draft survives an ordinary repaint. Clearing the draft
  first and calling `syncDraft` resets `isDraftDirty`, so the close-time `onChange` cannot write the
  undone fill back. `tests/e2e/fills.spec.ts`'s "undo rebuilds the picker draft and the next close
  does not restore the undone fill" reds without the check at its `--preview-color` poll: the
  trigger shows the stale colour while the restored sheet is correct.
- **An export carries the builder URL below the frame; the canvas does not (2026-12-01).**
  `render/attribution.ts`'s `appendAttribution(svg, layout, style, palette)` draws one right-aligned
  `textElement` at `x = layout.width`, `y = layout.frameHeight + 12`, `fill = palette.hint`, 10 px /
  400, `font-family = style.typography.fallback`, the face every other text node names, so the
  all-text sweep sees no node without one. `render/index.ts`'s `renderSheet` calls it only when
  `RenderOptions.shouldDrawAttribution === true` and draws the frame at `layout.frameHeight`;
  `layoutSheet` grows the export when the flag is on, so `builder.ts`'s `exportSheet.render` carries
  the band while `editor/render.ts` (no flag) keeps the canvas height and no baseline moves. The
  strip and caption geometry is `layout-and-export.md`'s "Content-aware export layout";
  `tests/unit/render.test.ts` pins the strip height and the caption's baseline.
- **A style/theme switch resyncs a pristine draft, and an untouched picker commit writes no override
  (2026-12-03).** `apps/test-automation-mindsets/src/editor/draft.ts`'s `createDraft` records
  `renderedStyleId` (`style().id`) and `isRenderedDark` (`isDarkMode()`); `syncChrome(isPickerOpen)`
  returns when both are unchanged, otherwise stores them and, when `isDraftDirty` is false and the
  picker is closed, calls `syncDraft()`; `selection.ts`'s `syncChrome` passes
  `colorPicker.isOpen()`. `editor/compose.ts`'s `render` calls `selection.syncChrome()` immediately
  before `renderer.render()`. A preset reports even when it picks the shape's own seed
  (`packages/ui/src/color-picker/index.ts`'s `onPreset` -> `afterEdit` -> live `onInput`), which
  would set `isDraftDirty` through `shapeFill`'s `patch.solid`; `selection.ts`'s colour-picker
  `onInput` therefore returns when a pristine draft re-applies `shapeFill.seed()` at
  `shapeFill.opacity()` (the untouched `Enter` is already suppressed by the shared `applyText`), so
  `writeDraft`'s `!isDraftDirty` return keeps an untouched commit out of the model.
  `tests/e2e/fills.spec.ts`'s
  `RISK-app-tam-40 a style or theme switch re-seeds a pristine region draft` reds without
  `syncChrome` at the trigger `--preview-color`, and
  `RISK-app-tam-40 a style switch keeps an in-flight region draft` pins the dirty guard. Reopening a
  picker after a dismissing press must wait out `DISMISS_GUARD_MS` (350 ms,
  `packages/ui/src/color-picker/placement.ts`).
- **The canvas-hostage case pins the selected outline's `d` (2026-12-03).**
  `tests/e2e/fills.spec.ts`'s
  `RISK-app-tam-32 the canvas still selects after the picker has been used` reads
  `[data-region="cherry-pick"]`'s `d` before the second press and `[data-region="multi-team"]`'s
  after it, then requires the `[data-selection="region"]` path's `d` to equal the second and not the
  first; `render/regions.ts`'s `appendRegions` draws that outline from the selected region's
  boundary. Red: `editor/pointer.ts`'s `onPointerDown` returning early when
  `state.draft !== undefined` leaves the first region's `d` on the outline. The `RISK-app-tam-32`
  ledger row stays the coverage reviewer's.
