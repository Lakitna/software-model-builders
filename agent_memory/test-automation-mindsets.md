# Test Automation Mindsets builder

Index and rules: `model-builders.md`. Third builder, scaffolded 2026-10-31.

- Ported from `C:\code\test-automation-roadmap`: a two-axis plane (x = test scope 0–100 %, y =
  organisation scope 1–1000 people, log) partitioned into five mindset regions with three
  cross-hatched "avoid" zones.
- **Contract:** `REQUIREMENTS.md` (requirements only, written before the tests) and
  `tests/REQUIREMENTS.md` (what is proven). Id tag is **`tam`** — a dashed app name is invisible to
  `verify:requirements`.
- **e2e port: 8100.** Do not share; the root `pnpm test` serializes the suites.
- **Plan closed 2026-11-08 and deleted** (`M1`–`M8` done, `M9` dropped) — the analysis it held is
  the model description above plus `REQUIREMENTS.md`. `M9` was the roadmap's verdict matrix
  (`C:\code\test-automation-roadmap\src\data-matrix.ts`): the model's _substance_, never a page in
  the original, and not a builder — nothing of it ships here.
- **The descriptor is the model's own sentence** (`presets.ts`), drawn under the title, editable,
  exported and carried in `#p=`. So it must be true on the default sheet: the Full preset used to
  promise "an avoid zone beside it" while `view.avoidZones` ships off — it now says "the space
  between bands is just as deliberate". Changing it moves **18 visual baselines** (it is drawn on
  every sheet): re-seed with `npm run test:e2e:update`, never by hand.
- **One grid rule set:** every log subdivision (1–9, 10–90, 100–900, 1000) is a solid hairline at
  40% opacity snapped to a half pixel, drawn _under_ the fills; the unit changes (10 and 100) are
  **fully opaque** and drawn _over_ them, or a region hides them. Half opacity made the majors
  dissolve into the loud fills (cartoon, unicorn), which is what the owner reported as invisible
  ticks. Dashed minor rules at 28 subdivisions read as noise.
- **Both themes and all seven styles are reseeded by one change to the axes.** The majors are drawn
  on every sheet, so altering them moves **all** the canvas baselines; `npm run test:e2e:update`,
  never by hand, in the same change that moves them (owner rule: a baseline is only reseeded for an
  intentional visual change, and the ticket that makes it does the reseed).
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
- **The selection indicator rides a casing (2026-11-08).** Its dashed ink line was drawn on the
  region border, and the outlined styles (`contrast`, `toon`, `de-stijl`) draw that border in the
  same ink, so the selection vanished. `appendRegions` now emits a chip-coloured halo path
  (`data-selection-halo`, width 5) under the dashed path (`data-selection="region"`); the chip
  colour is the one token every style pairs with its ink, so it holds in all seven and both themes.
  Pinned by the `fills.spec.ts` style loop; exports are unaffected (they re-render with no
  selection).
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
  rewriting `marker.at`. Clamping the press into the plot was a real placement offset — a press 12
  px into the right margin landed 12 px left of the cursor (measured in Chromium), and the same
  again on the left axis margin. `clampMarkerAt` is still the drag/nudge path and still measures the
  plate, because those two keep their "stop when the plate would leave the sheet" behaviour.
- **A press commits the open inline editor before it repaints (2026-11-17).** `pointer.ts`'s
  `onPointerDown` calls `inlineEditor.commitActive()` (skipping a press inside `.inline-editor`, so
  caret placement does not commit) and then re-reads the press target with
  `document.elementFromPoint`, because the commit replaced the canvas and the pressed node with it —
  the same shape `shift-left-right` and `test-pyramid` use. Without it, `select()`'s repaint removed
  the open input mid-press; the input's removal fired `blur`, whose commit called `onCommit` → the
  app's `render()` from _inside_ `replaceChildren`, and the outer repaint then won the DOM while
  `state.svg` kept the inner (now detached) element. Every later press then mapped through the
  detached sheet's stale `getScreenCTM()` — a marker placed there landed where the pre-repaint sheet
  was, and the stale and live matrices disagreed about the region under the pointer, so the two
  presses of a double-click repainted alternately and the browser emitted no `dblclick` at all.
  Measured in Chromium: `state.svg.isConnected === false` at that press, and a press at local
  `450,280` stored as local `487,115` — 37 px right and 165 px down, the vertical part of which is
  the 150 px page scroll. Two repaint entries take no blur first and so reach a paint with an editor
  still open: the shell's `hashchange` listener (`builder-app.ts`, which reloads from the URL) and
  `warn()` on an async export failure. The app's own URL writes use `history.replaceState`, so they
  never fire `hashchange`; every other entry (toolbar, preset picker, history, theme and style
  menus) takes the mousedown that blurs, and so commits, the input first. The renderer itself is
  re-entrant-safe: `createRenderer`'s closure flags defer a repaint that arrives during a paint to
  one more paint, and `state.svg` is assigned after the insertion so it names the sheet on the page.
- **The marker's edit hook measures the plate, not the group (2026-11-16).** `[data-marker-text]` is
  the element `createInlineTextEditor` centres the input on, so it must wrap the plate, its optional
  text pad and the words only — never the leader line or the arrowhead, or a marker with an arrow
  types on with its box parked halfway to the tip. The outer `[data-marker]` group keeps the leader,
  the head and the selection ring; the ring stays outside the hook as well, because it is the plate
  plus 6 px on every side and so cannot move the centre. The plate is that group's only pointer
  target and keeps `cursor: grab`: a marker is dragged as well as typed on, so no `pointer` rule
  belongs on the group (the `[data-marker-text] { cursor: pointer }` leftover was dead CSS,
  2026-11-22, and `shift-left-right`'s phase and event labels follow the same grab rule).
- **A marker-only change moves four PNGs at most (2026-11-16).** Both presets and every style
  baseline ship `markers: []`, so the preset and style captures can never hold a marker or a leader:
  only `marker-light` / `marker-large` / `marker-gradient` / `marker-dark-fill` can move, and they
  capture a _selected_ marker — so a new selected-state affordance reseeds them, while a leader-only
  change reseeds nothing.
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
  the same marker is pressed again within `DOUBLE_PRESS_MS` (400, module-local) of
  `event.timeStamp`, clears `state.drag` and opens the inline editor instead of dragging. It must
  run before the drag is created: the first press re-renders the sheet (replacing the plate) and
  selects the marker, so a second press that drifts a few px — above the 3 px drag threshold, but a
  double-click — would otherwise start a body drag and nudge the plate by that drift.
  `markers.spec.ts`'s "a double-click on a marker opens its editor and does not nudge it" drifts the
  second press 6 px and asserts both the field opened and the plate did not move; it is green with
  the branch and red without it.
- **Suite names for AT:** `editor.render()` appends a `.sr-only` `[data-marker-summary]` list beside
  the SVG (never inside it, so an export cannot carry it). Blank markers are dropped on commit; new
  typing caps at `MARKER_TEXT_MAX` 120, while old links are not rejected.
- **Marker baselines** were reseeded 2026-11-08 (`marker-light`) and `marker-large` /
  `marker-gradient` / `marker-dark-fill` added, both engines. Coverage includes the plate minimum,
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

- Replaced: d3 pages, `?darkMode/&badzone/&labels/&dragMove`, `prompt()`, `d3-svg-to-png`, the flat
  palette, and the viewport-sized sheet (fixed drawing instead).
- No emoji on the sheet: the original's 👣🍒🚀🤝🌍🚫 are replaced by vector icons drawn as paths. An
  exported SVG cannot rely on an emoji font no style owns.
- `src/archive/Montserrat-Regular.ttf` from the source repo is **not** ported; typography is
  `@repo/fonts` plus each style's faces.
