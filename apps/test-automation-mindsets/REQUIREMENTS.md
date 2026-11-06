# Requirements — Test Automation Mindsets (`tam`)

What this app adds to the app shell (root `REQUIREMENTS.md`); shared package contracts are cited,
not restated.

This is the full contract, written before the tests. `tests/REQUIREMENTS.md` is the copy the gate
checks: it declares an id only once a test cites it, so this file is ahead by exactly the ids still
waiting for one — `13`, `14`, `16`, `17` and `20` at the time of writing.

## Requirements

### REQ-app-tam-01 — Boot and SVG render

- The app boots from a share link or the default model and renders the sheet as SVG.

### REQ-app-tam-02 — URL round-trip

- The whole model travels in `#p=`; encode/decode is lossless and rejects junk (`REQ-05`).

### REQ-app-tam-03 — Model validation

- The model validates its own shape and never hands a half-parsed payload to the renderer.

### REQ-app-tam-04 — Export

- SVG and PNG exports download the same sheet that is on screen (`REQ-06`).

### REQ-app-tam-05 — Style ids are public API

- A style `id` travels in share links and stored preferences: never rename a shipped id, add a new
  one instead. The unit suite asserts the id list literally so a rename cannot slip through.

### REQ-app-tam-06 — Model shape and default

- The model is what a share link carries:
  `{ version, title?, descriptor?, regions, avoid, fills?, markers }`. `regions` and `avoid` **are**
  the mindset parameters — the only thing the presets differ by (`REQ-app-tam-15`) — so a link
  carries its own shapes and no geometry id is looked up anywhere.
- A region is `{ id, label, icon, anchor, boundary }`, `boundary` a closed polygon in model units (x
  = test scope %, y = people); an avoid zone is `{ id, boundary }`.
- `title` and `descriptor` are optional strings (`REQ-app-tam-18`); absent means "not written",
  which is what an old link and a fresh model both parse as.
- `fills` is an optional map from region id to a fill override (`REQ-app-tam-19`). An id no region
  carries is kept and ignored, never dropped on the way out.
- `view` is an optional `{ avoidZones, regionLabels }` block (`REQ-app-tam-14`). Absent means the
  defaults — avoid hatch off, region names on — which is what a link written before the toggles
  existed keeps.
- A marker is `{ id, text, at, target, fill?, arrow? }`: `text` as typed (the renderer decides the
  lines), `at` the label's centre, `target` the leader's end or `null`, and the two optional colour
  overrides.
- `parseModel` accepts only that shape: an unknown `version`, an empty or malformed region list, a
  duplicate id, a polygon with fewer than three points or a non-finite coordinate, or a marker
  without text is rejected whole, never partially applied.
- The default model is the Full preset with no markers, and it is stable: no property of it depends
  on theme, style, viewport or the clock.

### REQ-app-tam-07 — Axes

- One pair of axes serves every preset: x linear `0`–`100` with ticks at 0, 20, 40, 60, 80, 100 and
  a `%` suffix, y logarithmic `1`–`1000` with ticks at 1, 2, 3, 5, 10, 20, 30, 50, 100, 200, 300,
  500, 1000, labelled `person`/`people`, `team`/`teams`, `department`/`departments` and
  `Organization`.
- Both axes carry their name (`Test scope`, `Organization scope`), the y name rotated, as in the
  original.
- The y mapping is a pure function with a round-trip inverse that the unit suite checks at every
  tick: a misplaced log axis is the one defect that silently ruins the model.

### REQ-app-tam-08 — Mindset regions

- A pure `mindsetAt(model, point)` returns the id of the region whose polygon contains the point, or
  `undefined` inside an avoid zone. A point on a shared edge resolves deterministically: the first
  region in the list wins.
- The region set is a list, not a fixed five: no union type, no hard-coded count. The ramp cycles,
  and the hit test, the renderer and the colour map all iterate the list, so a model with more
  mindsets renders and answers without a code change (`REQ-app-tam-20`).
- Each region renders as its own polygon, filled from its fill override if it has one and otherwise
  from the style's ramp at its index; shared edges are drawn once so an exported sheet has no seams.
- A region's name is carried by its label and its icon — and, where a shape is ambiguous, by the
  polygon's `aria-label` — never by colour alone (WCAG 1.4.1).

### REQ-app-tam-09 — Avoid zones

- The avoid zones are the model's own polygons: three bands in the Full preset (below `people`,
  above `team`, above `department`) and one block in the Simplified preset. They are cross-hatched
  in the style's hatch or scrawl (the original's red diagonal hatch is the fallback) and labelled
  `Avoid` with its icon.
- A `Show avoid zones` toggle hides and shows them without touching the model, and the choice is
  never written into the payload.
- An avoid zone is never a region: `mindsetAt` returns `undefined` there, and a marker inside one
  wears the colour of the region its point would fall in, not a sixth colour.

### REQ-app-tam-10 — Markers and their editing

- Adding a marker: the toolbar's add control arms a placement, the next click on the canvas places
  the marker there and opens it in the inline editor with a default label. Cancelling the editor
  removes it again, in one undo step.
- A marker's text is edited in place (`REQ-pkg-ui-09`); its body can be dragged, and a leader arrow
  dragged out of it ends at the pointer.
- A marker is selected by clicking it, nudged by the arrow keys (1 unit, 5 with Shift) and removed
  by `Delete`/`Backspace`; each is a single undo step through the shell's history (`REQ-pkg-ui-01`,
  `REQ-pkg-ui-07`).
- A marker wears its own `fill` when it has one, else the fill of the region it sits in (derived
  from `at`, never stored): a marker without an override repaints as it is dragged across a
  boundary, one with an override keeps the author's colour.
- A marker and its leader are coloured from the toolbar's picker (`REQ-app-tam-19`); clearing an
  override returns it to the style.
- Markers stay inside the plane: a drag or nudge clamps to the axis ranges.
- Markers render above the regions and their hatches, and nothing of the editing surface — selection
  ring, handles, inline editor — reaches an export.

### REQ-app-tam-11 — Rendering and the sheet

- The same SVG element is shown on the page and serialized for export, so what you see is what you
  download (`REQ-app-tam-04`); the sheet carries the title, the axes, the regions with their labels
  and icons, the avoid zones, the descriptor and every marker.
- Both presets go through this one renderer: the only difference between them is the region
  parameter block (`REQ-app-tam-15`).
- Geometry is computed in model units and mapped once; no render path re-derives a boundary.
- An export renders a **fresh** sheet from the model: no selection handles, no inline editor, and no
  space reserved for a title or descriptor that was never written.
- A transparent export keeps the layout and drops the ground (`REQ-06`).

### REQ-app-tam-12 — Styles

- The app ships the **same seven looks** the other builders ship, in the same order — `classic`,
  `draftsman`, `contrast`, `toon`, `de-stijl`, `unicorn`, `bartosz` — each written against
  `BaseStyle` from `@repo/styles` and spreading a shared recipe, with a region ramp of at least five
  colours that cycles when a model has more regions, and typography roles for title, descriptor,
  region labels, axis labels and markers. A style's ids and its bundled faces are public API.
- The region colours are the style's, not the model's: the model may override one, and the ramp
  stays the default.
- A style either keeps the paper gap between regions or draws an **ink outline** around each one.
  The outline is what lets a loud palette (cartoon, De Stijl, unicorn) carry its boundaries, so the
  shared contrast check holds fill-versus-ground only where the fills do that work themselves: flat,
  unoutlined styles. Text pairs are checked for every style, and `contrast` is held to AAA.
- Every style passes that check (`?validate-styles`), and no style forces all-caps or wide tracking.

### REQ-app-tam-13 — Theme

- Light and dark follow `@repo/theme` (`REQ-01`); the theme is chrome, never in the URL or the
  payload, and a style's region ramp is read for the active theme.
- An exported sheet's colour mode is the dialog's, independent of the app theme (`REQ-06`).

### REQ-app-tam-14 — View options

- The toolbar carries **undo/redo first**, then `Add marker` / `Remove`, the colour picker, the two
  view toggles and the preset picker. The history buttons read `↶` / `↷`, are named `Undo (Ctrl+Z)`
  / `Redo (Ctrl+Y or Ctrl+Shift+Z)` and disable themselves the moment there is nothing to undo or
  redo — the same two controls, in the same place, in every builder.
- Two toggles: `Show avoid zones` (off by default) and `Show region labels` (on by default).
- Both toggles are part of the payload (`REQ-app-tam-06`), so a shared link reproduces the sheet its
  author was reading and an export can never disagree with the screen. Each toggle is one undo step.
  They are **not** session state.

### REQ-app-tam-15 — Presets

- Two presets ship, both from the original model, differing **only** in the mindset parameter block
  (`regions` and `avoid`): **Full** — the continuous plane, its polygons composed once from the
  original's curves — and **Simplified** — five rectangles and one avoid block on the same axes.
- Both draw through the same renderer on the same axes; there is no second projection and no second
  drawing path. The Simplified preset is deliberately crude — the Full one is the interesting model,
  and refining the other later is editing numbers.
- The default model is the Full preset with no markers (`REQ-app-tam-06`).
- Applying a preset replaces the model in one step (`REQ-03`), clears the selection, resets the
  control and is one undo step.

### REQ-app-tam-16 — Export details

- SVG and PNG only, with no third format.
- The SVG is standalone: the style's faces embedded as base64 `@font-face` data URIs, no editing
  overlays, the attribution line kept (`REQ-pkg-fonts-01`, `REQ-pkg-fonts-02`).
- Every glyph on the sheet is either text in the style's face or a vector path (`REQ-app-tam-20`):
  nothing depends on an emoji font being installed.

### REQ-app-tam-17 — Keyboard and accessibility

- Undo/redo, `Escape` ordering and the "inert while typing or in a dialog" rule are the shell's
  (`REQ-04`); the app adds only the marker keys of `REQ-app-tam-10`.
- Target WCAG 2.2 Level AA: every control has a role and a name, text meets 4.5:1 (3:1 large) in
  both themes and every style, and the canvas is reachable and described (`REQ-07`).

### REQ-app-tam-18 — Title and description

- The sheet carries a title above the chart and a description below it, both edited in place the way
  the pyramid's are (`REQ-pkg-ui-09`): `data-edit-field="title"` on a single line,
  `data-edit-field="descriptor"` on a wrapped block whose newlines are explicit breaks.
- On the editing canvas an unwritten field shows a hint placeholder and keeps its space, so the page
  does not jump while it is typed into; an export drops the space of a field that is still empty.
- Both travel in the payload (`REQ-app-tam-06`) and are styled by the style's `title` and
  `descriptor` roles.

### REQ-app-tam-19 — Colour overrides

- Three things are colourable, all through the shared picker (`REQ-pkg-ui-10`): a mindset's surface,
  a marker's body and a marker's leader. The first two take a full fill — solid, gradient or hatch,
  with opacity; the leader is a stroke, so it takes a colour and its alpha.
- An override lives on the model (`REQ-app-tam-06`), and absent means the style decides, so a model
  with no overrides looks exactly like the style's own ramp.
- Picking a colour is one undo step; clearing an override restores the style's colour.
- An override can break a contrast promise, and the app does not block it: the contrast rule is the
  style's (`REQ-app-tam-12`), the author's override is theirs, and the exported sheet is what they
  asked for.

### REQ-app-tam-20 — Region icons

- Every region and the avoid zones carry a vector icon in place of the original's emoji —
  footprints, a cherry, a rocket, a handshake, a globe and a "no entry" mark — drawn as paths in the
  style's ink and sized to the label.
- The icons are a lookup keyed by a name on the region data; an unknown name falls back to a plain
  dot rather than throwing, so a model that adds a mindset still renders.
- No glyph on the sheet comes from an emoji font (`REQ-app-tam-16`).
