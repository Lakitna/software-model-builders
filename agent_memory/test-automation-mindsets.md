# Test Automation Mindsets builder

Index and rules: `model-builders.md`. Third builder, scaffolded 2026-10-31.

- **Contract:** `REQUIREMENTS.md` (requirements only, written before the tests) and
  `tests/REQUIREMENTS.md` (what is proven). Id tag is **`tam`** — a dashed app name is invisible to
  `verify:requirements`.
- **e2e port: 8100.** Do not share; the root `pnpm test` serializes the suites.
- **The descriptor is the model's own sentence** (`presets.ts`), drawn under the title, editable,
  exported and carried in `#p=`. So it must be true on the default sheet. Changing it moves **every
  canvas baseline** (it is drawn on every sheet): re-seed per `tests.md`'s "The change that moves
  pixels reseeds them".
- **One grid rule set:** every log subdivision (1–9, 10–90, 100–900, 1000) is a solid hairline at
  40% opacity snapped to a half pixel, drawn _under_ the fills; the unit changes (10 and 100) are
  **fully opaque** and drawn _over_ them, or a region hides them. Half opacity made the majors
  dissolve into the loud fills (cartoon, unicorn), which is what the owner reported as invisible
  ticks. Dashed minor rules at 28 subdivisions read as noise.
- **Both themes and all seven styles are reseeded by one change to the axes.** The majors are drawn
  on every sheet, so altering them moves **all** the canvas baselines — the descriptor bullet's
  reseed rule applies.
- **Settled by the owner (2026-10-31):** no pointer crosshair in v1 (their personal list, no `TASKS`
  entry); a title above and a description below, edited in place the way `app-pyr` does it; colours
  are the author's — region surfaces, marker bodies, leader arrows — through the shared picker; more
  mindsets must be possible without code changes; presets are **Full** and **Simplified**; emoji are
  replaced by vector icons.
- **Two kinds of data.** The style paints what the model does not override; the model is
  `{ version, title?, descriptor?, regions, avoid, fills?, markers[] }` and is what `#p=` carries.
  `regions` and `avoid` are closed polygons in model units (x = test scope %, y = people, log) —
  they **are** the mindset parameters, so no geometry id is looked up. A marker is
  `{ id, text, at, target, fill?, arrow? }` — see the plate rules below.
- **The selection indicator rides a casing (2026-11-08).** `appendRegions` now emits a chip-coloured
  halo path (`data-selection-halo`, width 5) under the dashed path (`data-selection="region"`); the
  chip colour is the one token every style pairs with its ink, so it holds in all seven and both
  themes. Pinned by the `fills.spec.ts` style loop; exports are unaffected (they re-render with no
  selection).
- **A region's alpha rides the fill, never the border (2026-11-24).** `render/paint.ts`'s
  `regionOpacity(model, style, region, index, isDark)` is `shapeOpacity(regionShape(…), 1)`, so it
  reads the same resolved `ShapeFill` the fill does and a region with no override (or an override
  without `opacity`) is exactly `1` — every style's ramp paints as before. `appendRegions` writes it
  as the path's `fill-opacity` and leaves `stroke`/`stroke-width` alone. Pinned in `fills.spec.ts`
  by "a region paints at the alpha the picker stored" (the attribute on the selected path, and the
  border unchanged) plus the `REQ-app-tam-19` unit case in `render.test.ts` for the resolution and
  the `1` default; which tier proves what is `tests.md`'s rule, not a per-case note.
- **A marker is an auto-sized plate (2026-11-08), not a disc.** `render/marker-layout.ts` measures
  the text once and is the only geometry source for the renderer and the editor's hit test. Minimum
  48×40, text wraps at 168 px to at most 3 measured lines then ellipsises; the full text stays in
  the `<title>` and the hidden inventory. The plate clamps to the **SVG** bounds, not the plot.
  Ground is a solid colour or a gradient; a gradient keeps its ramp as a frame around an inset solid
  paper text pad, and the ink is the first palette colour at 4.5:1 on that pad. The border is the
  region colour, or the ink when that would fall below 3:1. `style.layout.markerRadius` is gone.
- **A placed marker keeps the press point (2026-11-16).** `editor/state.ts`'s `placementPointOf`
  clamps the press to the **sheet**, not the plot, and `placeMarker` stores that point directly; a
  plate that must shift to stay on the sheet is shifted by `measureMarker`'s `clampBox`, never by
  rewriting `marker.at`. Placement, drag and nudge all keep that point: `editor/drag.ts`'s
  `onPointerMove` takes a body press through `placementPointOf` (only a leader end uses the
  plot-clamped `toModelOf`), and `clampMarkerAt` in `render/marker-layout.ts` returns `roundPoint`
  of the **clamped plate's centre** — `clampBox` is the only bound, so a marker may store a point
  outside the axes and a repeated nudge against the sheet's edge does not drift.
- **A press commits the open inline editor before it repaints (2026-11-17).** `pointer.ts`'s
  `onPointerDown` calls `inlineEditor.commitActive()` (skipping a press inside `.inline-editor`, so
  caret placement does not commit) and then re-reads the press target with
  `document.elementFromPoint`, because the commit replaced the canvas and the pressed node with it —
  the same shape `shift-left-right` and `test-pyramid` use.
- **A marker at the right margin has no horizontal travel left (2026-11-23).** On the classic sheet
  (1224 wide, plot edge 1176, plate 48) `clampBox`'s `maxX` is 1172, so after one `ArrowRight` the
  plate is pinned and any rightward drag is a no-op — every `x` assertion around it holds for a drag
  that does nothing. Assert such a gesture on the **y** axis (a 40 px descent has room: sheet ≈766)
  and keep only `|Δx| ≤ 2` as the other-axis check.
- **The marker's edit hook measures the plate, not the group (2026-11-16).** `[data-marker-text]` is
  the element `createInlineTextEditor` centres the input on, so it must wrap the plate, its optional
  text pad and the words only — never the leader line or the arrowhead, or a marker with an arrow
  types on with its box parked halfway to the tip. The outer `[data-marker]` group keeps the leader,
  the head and the selection ring; the ring stays outside the hook as well, because it is the plate
  plus 6 px on every side and so cannot move the centre. The plate is that group's only pointer
  target and keeps `cursor: grab`: a marker is dragged as well as typed on, so no `pointer` rule
  belongs on the group (the `[data-marker-text] { cursor: pointer }` leftover was dead CSS,
  2026-11-22, and `shift-left-right`'s phase and event labels follow the same grab rule).
  `apps/test-automation-mindsets/src/styles.css` no longer carries it (deleted 2026-11-24): the
  sheet's only `cursor` declarations are the editing caret, the region and region-label `pointer`
  rules and the plate's `grab`.
- **A marker-only change moves four PNGs at most (2026-11-16).** Both presets and every style
  baseline ship `markers: []`, so the preset and style captures can never hold a marker or a leader:
  only `marker-light` / `marker-large` / `marker-gradient` / `marker-dark-fill` can move, and they
  capture a _selected_ marker — so a new selected-state affordance reseeds them, while a leader-only
  change reseeds nothing. `marker-dark-fill` is the exception: it presses `Escape` after the picker
  and is deselected, so a selection affordance does not move it (2026-11-22 reseeded the other
  three).
- **A selected marker shows its arrow affordances (2026-11-22).** `render/markers.ts`'s selected
  block draws `[data-marker-leader-grip]` (a circle on an existing leader's tip) and
  `[data-marker-arrow-arm]` (a disc plus glyph beside the plate); both are `pointer-events: none`
  and drawn only when `marker.id === selectedMarkerId`, so an export (no `selected`) cannot carry
  them. `render/marker-layout.ts`'s pure `arrowButtonOf(box, bounds)` places the disc (right of the
  plate, mirrored left at the sheet edge, clamped when both sides fail) and adds it to
  `MarkerLayout`; `markerHit(layout, point, isSelected)` returns `'arrow-arm'` first inside that
  disc. Since 2026-11-24 the control is also a drag handle: `editor/pointer.ts`'s
  `hit?.mode === 'arrow-arm'` branch runs after the `state.isArmed` placement arm and above the
  `armedLeader` consume, and starts a `mode: 'leader'` drag with `fromArrowControl: true`
  (`editor/state.ts`'s `DragState`), so the tip follows the pointer from the first movement past the
  3 px threshold while an armed "Add marker" still places even on the control; `editor/drag.ts`'s
  `onPointerUp` commits a moved drag and, for a press that never moved, arms `state.armedLeader` —
  the arrow sibling of `isArmed`, `fromArrowControl` being how that release tells the control's
  click from a band or tip-handle drag — so the next press on the sheet sets that marker's tip via
  `placementPointOf`; `selection.select()` and `selection.deleteSelected()` both clear `armedLeader`
  (deletion clears the selection directly, so it must disarm too), so `Escape` (via
  `clearSelection`), a press on the empty sheet, `Delete`, a placement by the toolbar control and a
  preset pick disarm it — since 2026-11-26 `editor/toolbar.ts`'s `onPick` calls
  `dependencies.select({})` before `replaceModel`, so the arms cannot survive onto a marker the
  preset removed. `selection.ts`'s `deleteSelected` is the third direct write and the only one that
  can see a live armed arrow, so it clears `armedLeader` itself; the other two cannot:
  `pointer.ts`'s marker-hit branch (the `armedLeader` consume has already run for that press) and
  `editing.ts`'s blank-marker drops (after a placement or a selection that went through `select`).
  Since 2026-11-24 `placeMarker` selects through `selection.select` instead of writing
  `state.selected`, so an armed "Add marker" press that places abandons an armed arrow. A
  double-click is not a second route to that: its first press is consumed by the armed arrow (and
  writes the tip) before `placeMarker` runs, so it never carries an armed arrow into the placement.
  A rejected placement (`MAX_MARKERS`) changes no selection and keeps it. `pointer.ts`'s armed
  branch commits only when it actually wrote a tip. The leader's two `line`s and its arrowhead
  `path` sit in a `[data-marker-leader]` group inside `[data-marker]`, and the specs count them and
  read their geometry through that group (`[data-marker-leader] line`, never a bare `line` under
  `[data-marker]`, 2026-11-27), so a `<line>` added under the marker cannot redirect an assertion;
  the plate's words are read through `[data-marker-text] text`, so a `<text>` added under the marker
  cannot redirect a contrast or box read either; the control's glyph is the `arrow` entry in
  `render/icons.ts`, drawn with `appendIcon`, so it no longer has to avoid the leader's node counts.
  Being `pointer-events: none`, neither node can carry a CSS `cursor`: since 2026-11-24 the hover
  cursor is written from the pointer handler. `editor/drag.ts`'s `onPointerMove` (only when no drag
  is in progress) sets `dom.canvas.style.cursor = 'pointer'` while `editor/state.ts`'s
  `selectedArrowAffordance` reports either affordance and `''` otherwise; `onPointerDown` clears it
  and a `pointerleave` listener clears it on exit. `render/marker-layout.ts`'s
  `arrowAffordanceAt(layout, point, isSelected)` is the pure predicate: nothing unless selected, the
  button's own radius first (matching `markerHit`), then `MARKER_GRIP_RADIUS` of `leader.to`. The
  container's inline cursor is inherited by the `<svg>`, so no node changes its `pointer-events` and
  the plate's `grab` / the region `pointer` rules still win nearer the pointer. `markers.spec.ts`'s
  "the arrow affordances show the pointer cursor" pins it (red before the change: the container's
  computed cursor was `auto`), and `marker-layout.test.ts` covers the predicate and the unselected
  case. Since 2026-11-27 the same two discs are the leader's delete control: `pointer.ts`'s
  `onContextMenu` acts only when `selectedArrowAffordance` names one of them, cancels the browser
  menu only there and commits once with `marker.target` cleared, so the marker's words, position,
  fill, `arrow` and the selection survive — a leader drawn again still paints the author's colour —
  and one undo restores the leader; a disc on a leader-less marker still cancels the menu and writes
  no history entry, while the plate's border band and the empty sheet keep their menu
  (`markers.spec.ts`, "right-clicking an arrow handle removes the leader" and "right-clicking an
  arrow handle keeps the author's arrow colour").
- **The leader line stops at the arrowhead's base (2026-11-23).** `render/markers.ts`'s
  `leaderGeometry(from, to)` is the one geometry source for the leader:
  `hasHead = length >= ARROW_HEAD`, the two `line`s end at `end` (the head's base, `ARROW_HEAD` back
  from the tip) and the head's apex is `tip` (`= to`), so the `stroke-linecap: round` cap and its
  casing sit inside the triangle instead of past the point. A leader shorter than `ARROW_HEAD` draws
  no head and keeps a full-length line ending at `tip`. The selected marker's
  `[data-marker-leader-grip]` stays at `layout.leader.to` (the apex), not `end`. `markers.spec.ts`'s
  "dragging the border band pulls a leader with an arrowhead" asserts the ink line's end is ≥ 10 px
  from the apex (red at 0 before the trim). The head's outline is a `polyline` behind the filled
  `path` in `appendArrowHead`, stroked `palette.markerGround` at `style.stroke.leader + 2`; the open
  `polyline` keeps `[data-marker-leader] path` at one, and the same spec asserts its `stroke-width`
  is the ink line's `+ 2` (2026-11-24).
- **Marker picker: Colour + Gradient, never Pattern.** The editor wraps `shapeFill.fills()` with
  `patterns: []`, `defaultKind: 'color'` and no `pattern` capability; `fills-panel.render()` hides a
  fill tab with no chips. A legacy `fillPattern` on a marker keeps its data but paints solid.
- **A double-click places a marker at the pointer (2026-11-16).** `pointer.ts`'s `onDoubleClick`
  runs `placeMarker` after its marker-editor branch, so a double-click on the free plane lands a
  marker where the armed control would put it — same clamp, `MAX_MARKERS` warning and
  `pendingNewMarker` bookkeeping. It returns early when an inline editor is active
  (`inlineEditor.hasActive()`: the first click of a marker double-click opens the editor, so the
  `dblclick` then targets the editor input, which no `data-*` selector matches), when armed or
  mid-drag, and on `[data-region-label]`/`[data-edit-field]`/`[data-marker-text]`. **The gesture
  only fires because `selection.select()` short-circuits when the selection is unchanged:** a region
  press re-renders, and `render()` replaces the whole SVG (`replaceChildren`), so if that happens
  between the two clicks the browser emits no `click`/`dblclick` at all. Remove that guard and the
  gesture dies silently (the pyramid has the same guard for the same reason).
- **A marker double-click is recognised on the second `pointerdown`, before the drag is set up
  (2026-11-22).** `pointer.ts`'s `onPointerDown` keeps `state.lastMarkerPress: { id, time }` and, if
  the same marker is pressed again within `state.ts`'s exported `DOUBLE_PRESS_MS` (400) of
  `event.timeStamp` **and the second press lands on the plate's body (`hit.mode === 'body'`)**,
  clears `state.drag` and opens the inline editor instead of dragging. The mode gate keeps a band or
  leader-grip press inside the window the gesture it was — a drag still pulls or moves a leader
  (`REQ-app-tam-10`) — so no mode is recorded in `lastMarkerPress`; a stationary band press on a
  selected marker still opens the field via `editor/drag.ts`'s `onPointerUp`. The `'arrow-arm'`
  branch above it returns first, so a press on a selected marker's arrow control inside the window
  starts a leader drag instead of typing (a release that never moved then arms the two-press
  placement). It must run before the drag is created: the first press re-renders the sheet
  (replacing the plate) and selects the marker, so a second press that drifts a few px — above the 3
  px drag threshold, but a double-click — would otherwise start a body drag and nudge the plate by
  that drift. `markers.spec.ts`'s "a double-click on a marker opens its editor and does not nudge
  it" drifts the second press 6 px and asserts both the field opened and the plate did not move; it
  is green with the branch and red without it, and "a band press inside the double-click window
  still pulls a leader" pins the mode gate (red when the gate is removed). Two further committed
  cases guard the rest of the window: "a stationary band press on a selected marker opens the field"
  pins `editor/drag.ts`'s `onPointerUp` not-moved-and-selected tail (red when the tail is removed —
  the field never opens), and "a band press inside the double-click window pulls an existing leader
  again" re-grabs an existing leader inside the window and moves it. Its red proof is distinct from
  the create case: with `editor/drag.ts`'s `onPointerMove` refusing to move an existing target the
  tip stays put and this case goes red, while "a band press inside the double-click window still
  pulls a leader" (which creates the leader) stays green — so it pins the move-an-existing-target
  path, not just the mode gate.
- **An armed tip's double-click writes the tip only (2026-11-27).** `editor/state.ts`'s
  `MindsetsState.armedTip: { id, time }` is set by `pointer.ts`'s `didConsumeArmedPress` in the
  `armedLeader` branch only when a tip was actually written; `onPointerDown` calls
  `disarmStaleArmedTip`, which drops it once `event.timeStamp - time > DOUBLE_PRESS_MS`. The second
  press of that pair therefore does not open the field: `editor/drag.ts`'s `onPointerUp`
  not-moved-and-selected tail returns when `isArmedTipFor(state, gesture.marker.id, timeStamp)`
  holds, and `onDoubleClick` calls `didConsumeArmedTip` and returns before `placeMarker`, so one
  double-click produces the tip and nothing else. The entry is deliberately not cleared on the
  pointer release — `dblclick` arrives after it — and `onDoubleClick` clears it once read.
  `DOUBLE_PRESS_MS`, `pressTargetOf` and those three armed-tip predicates live in `editor/state.ts`
  (moved there 2026-11-27; `pointer.ts` was at its 400-line budget, and the press-routing module
  still binds the listeners — see the drag-split bullet). A stationary band or tip press that did
  not follow an armed write still opens the field (`markers.spec.ts`, "a stationary band press on a
  selected marker opens the field"), and plain double-click placement is unchanged ("double-clicking
  the plane places a marker at the pointer"). Pinned by `markers.spec.ts` "a double-click with an
  armed arrow sets the tip and does not open the field" (red before: the field opened; without the
  `onDoubleClick` guard the same pair places a second marker).
- **The drag lifecycle is `editor/drag.ts` (2026-11-27).** `pointer.ts`'s `createPointer` builds
  `const drag = createDrag(dependencies)` once, and `attach()` binds thin `onPointerMove` /
  `onPointerUp` wrappers that call `drag.move` / `drag.up` (also for `pointercancel`) — the wrappers
  exist because `@typescript-eslint/unbound-method` rejects passing the method reference.
  `drag.ts`'s `createDrag` owns `onPointerMove` (the hover cursor and body/leader movement) and
  `onPointerUp` (commit, the armed-arm, armed-tip suppression, click-to-type), typed by
  `DragDependencies = Pick<PointerDependencies, 'state' | 'canvas' | 'model' | 'render' | 'onCommit' | 'syncDraft' | 'inlineEditor'>`:
  a type-only edge, so `pointer.ts` imports `createDrag` at runtime while `drag.ts` imports the type
  back (the shape `monorepo.md` records for `color.ts` and `builder-manifest.ts`). The split moved
  code only: `pointer.ts` 398 → 320 lines, `drag.ts` 122, `src/editor.ts` untouched at 120 (budgets
  400/120). A new drag gesture belongs in `drag.ts`; a new press rule stays in `pointer.ts`.
- **Suite names for AT:** `editor.render()` appends a `.sr-only` `[data-marker-summary]` list beside
  the SVG (never inside it, so an export cannot carry it). Blank markers are dropped on commit; new
  typing caps at `MARKER_TEXT_MAX` 120, while old links are not rejected.
- **Marker baselines** were reseeded 2026-11-08 (`marker-light`) and `marker-large` /
  `marker-gradient` / `marker-dark-fill` added, both engines. `marker-selected-dark` was added
  2026-11-22 (`visual.spec.ts`, "a selected marker in dark mode"): unicorn in dark mode, seeded via
  storage, with a leader pulled from the arrow control so the painted shots carry the selected
  marker's `[data-marker-arrow-arm]` and `[data-marker-leader-grip]`; the control's disc is the
  engine-safe gesture the seed uses, not a replacement for the band. **The painted border band is
  the hit band (fixed 2026-11-26).** `markerHit` in `render/marker-layout.ts` tests the painted
  bounds: `MarkerLayout.borderWidth` carries `style.stroke.markerRing` (`render/markers.ts` draws
  the plate's `stroke-width` from that field), and the inside test is a rounded rect expanded by
  `borderWidth / 2` with radius `box.rx + borderWidth / 2`. So the stroke's outer half pulls a
  leader, the unpainted square outside a rounded corner does not, and `marker-layout.test.ts` pins
  the painted edge as the boundary (`box.x - borderWidth / 2`) plus the corner as a miss. Before the
  fix `markerHit` tested the rect path while the stroke painted 1.5 px outside it, so a press on the
  painted outer border (`box.x + 1`) selected the region on both engines; a `box.x + 2` press failed
  on Firefox, which truncates `PointerEvent.clientX` to an integer and rounded ~0.23 px outside the
  path. The five band presses in `markers.spec.ts` keep `box.x + 4.5` (the middle of the 6 px
  `MARKER_BODY_INSET` band once the stroke is accounted for, clear of the stroke edge and the body),
  so they test the gesture rather than the stroke edge. Coverage includes the plate minimum,
  long-label ellipsis, leader drag, arrow-key nudge, blank-marker drop, border-contrast fallback,
  gradient pad and dark-fill ink flip. **Deferred:** keyboard selection of markers (owner D6),
  pointer crosshair, markers-on-a-shape.
- **The Simplified preset differs only in that parameter block**: five rectangles and one avoid
  block on the same axes, drawn by the same renderer. Full is the interesting model; Simplified is
  allowed to be crude, and refining it later is editing numbers. `compose()` turns the Full curves
  into polygons once, at module load; nothing downstream sees a curve.
- **More mindsets later is a data edit.** Region ids are strings, the region list has no fixed
  length, the style ramp cycles, and an unknown icon name renders a dot.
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

- No emoji on the sheet: the original's 👣🍒🚀🤝🌍🚫 are replaced by vector icons drawn as paths. An
  exported SVG cannot rely on an emoji font no style owns.
