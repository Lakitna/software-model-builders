# Requirements — test-automation-mindsets (`tam`)

What this app adds to the app shell (root `REQUIREMENTS.md`); shared package contracts are cited,
not restated.

This is the app's one contract, and it is the copy the gate checks: **an id is declared here only
once a test proves it**, and the spec that carries it is named. New behaviour is written down here
before the test that proves it.

### REQ-app-tam-01 — Boot and SVG render

- The app boots from a share link or the default model and renders the sheet as SVG: five mindsets,
  three avoid zones, the preset's title, and every icon drawn as a path rather than a character
  (`smoke.spec.ts`).

### REQ-app-tam-02 — URL round-trip

- `#p=` carries the whole model — title, description, regions, avoid zones, colour overrides, and
  markers with their leaders — with every fill round-tripped to its normalised stored form (colours
  lower-cased, a hatch density clamped and elided at 1, a gradient direction kept only with stops
  and not at the default diagonal, a stored `opacity` preserved), and junk is rejected instead of
  half-applied (`wire.test.ts`, `toolbar.spec.ts` "both toggles travel in the share link"; the
  envelope is `REQ-pkg-ui-06`).

### REQ-app-tam-03 — Model validation

- `parseModel` accepts only this builder's shape and rejects the payload **whole**: wrong version,
  an empty or malformed region list, a duplicate id, a polygon with fewer than three points, a
  non-finite coordinate, too many markers, or a malformed fill field on a region or marker —
  including a non-hex `color`, a present non-finite `opacity`, an unknown `fillPattern`, a non-hex
  `patternColor`, a non-finite `patternScale` or `gradientAngle`, or a `gradientColors` entry that
  is not a hex colour (`model.test.ts`).

### REQ-app-tam-04 — Export

- The share menu's SVG and PNG dialogs download the sheet that is on screen; the SVG is asserted
  clean of the editing overlay, while the PNG's assertions cover only its size, colour mode and
  transparency (`export-details.spec.ts`; the dialogs are `REQ-06`).

### REQ-app-tam-05 — Style ids are public API

- A style `id` travels in `#s=` and in stored preferences: never rename a shipped id, add a new one
  instead. The unit suite asserts the id list literally (`style.test.ts`).

### REQ-app-tam-06 — Model shape and default

- The model is `{ version, title?, descriptor?, regions, avoid, fills?, markers }`: the mindset
  parameters are the model's own polygons, so a link carries its own shapes (`model.test.ts`).
- A marker is `{ id, text, at, target, fill?, arrow? }`, with `target` absent when there is no
  leader.
- The default is the Full preset with no markers; two defaults are equal and share nothing, and no
  property depends on theme, style or viewport (`model.test.ts`).
- `view` is optional and, when absent, means hatch off and names on (`REQ-app-tam-14`).
- `cloneModel` deep-copies, so an edit cannot leak into the original (`model.test.ts`).

### REQ-app-tam-07 — Axes

- One pair of axes serves every preset: x linear `0`–`100` with ticks at 0, 20, 40, 60, 80, 100 and
  a `%` tick suffix, y logarithmic `1`–`1000` labelled `person`/`people`, `team`/`teams`,
  `department`/`departments` and `Organization`. Both axes carry their name (`Test scope`,
  `Organization scope`), the y name rotated, and set one clearance left of the widest tick word
  rather than at a fixed offset (`geometry.test.ts`, `render.test.ts`).
- The y mapping is logarithmic and round-trips at every tick; halfway up is `10^1.5`, not `500`
  (`geometry.test.ts`).
- The grid carries **every logarithmic subdivision** — 1–9, 10–90, 100–900 and 1000 — while the
  labels stay on the tick list, so the scale reads as a scale (`geometry.test.ts`). The minor rules
  are solid and faint (a dashed grid at this density reads as noise); the rules at one team and one
  department are bolder and **fully opaque**, and are drawn **over** the fills so no region can hide
  them.

### REQ-app-tam-08 — Mindset regions

- `mindsetAt` is point-in-polygon over the model's regions, and a point on a shared edge resolves to
  the first region in order (`geometry.test.ts`).
- Regions and their names show the pointer cursor and lift slightly on hover in both themes, so the
  sheet reads as interactive before anything is clicked (`styles.css`; hover is not assertable in a
  unit test, so it is a CSS contract rather than a tested one).
- The selection indicator stays visible in every style: its dashed ink line is drawn over a
  chip-coloured casing, so the styles whose region border is the same ink cannot hide it
  (`fills.spec.ts`).
- The plane tiles: every sampled point is in exactly one region or one avoid zone, in both presets,
  and every region contains its own label anchor (`geometry.test.ts`).
- A region's name is carried by its label and its icon — and, where a shape is ambiguous, by the
  polygon's `aria-label` — never by colour alone, because colour is not a name (WCAG 1.4.1).
- The list has no fixed length — a model with six regions still answers and still parses
  (`model.test.ts`).

### REQ-app-tam-09 — Avoid zones

- The avoid zones are the model's own polygons: three bands in Full, one block in Simplified. They
  are the complement of the mindsets, never a sixth one (`geometry.test.ts`). Each is cross-hatched
  in the style's hatch or scrawl and labelled `Avoid` with its icon.
- A point inside an avoid zone has no mindset, so a marker there wears the region its point would
  fall in (`geometry.test.ts`, `render.test.ts`).

### REQ-app-tam-10 — Markers and their editing

- A marker is an auto-sized plate: measured text wraps to at most 3 lines at 168 px and then
  ellipsises, while the full text stays in the plate's tooltip and its accessible name; the plate is
  at least 48 × 40 and clamped inside the SVG (it may sit over an axis or the margin) — never the
  plot box (`marker-layout.test.ts`, `markers.spec.ts`).
- The plate's ground is a solid colour or a gradient; a default plate paints its region's colour
  (the ink inside an avoid zone), and a gradient keeps its ramp visible as a frame around an inset
  solid text pad. A default plate's text keeps the style's own pairing when it reaches 4.5:1, and
  otherwise takes black or white; an author's colour takes whichever of black and white reads
  better, stored and painted as given. Its border is the region's colour when that clears 3:1
  against the plate it frames, else the ink — so a default plate (whose body **is** the region
  colour) is always ringed in ink, and only an author's colour can keep the region ring
  (`marker-layout.test.ts`, `markers.spec.ts`). The marker fill picker offers Colour and Gradient,
  never Pattern, and a picked colour reaches the plate's `fill` in every fill mode, never a hatch
  tint — including a stored fill that still carries a legacy hatch (`markers.spec.ts`).
- A marker is placed by arming the toolbar control and pressing the chart, or by double-clicking the
  chart at the pointer; either way it opens in the inline editor, and a marker whose text is blank
  when committed is dropped — whether it was just placed or edited down to nothing
  (`markers.spec.ts`).
- The point the author pressed is the point the marker stores — including over an axis or the
  sheet's margin, where a plate is allowed to sit — so a plate that has to shift to stay on the
  sheet shifts in the drawing, not in the model (`markers.spec.ts`); and a nudge or a drag from
  there keeps it: a marker over the margin moves by the gesture's own amount instead of jumping into
  the plot (`markers.spec.ts`). A second placement keeps an existing marker and lands under its own
  press: a press commits the open inline editor before the sheet repaints, so unselecting one marker
  cannot move or drop another (`markers.spec.ts`). A repaint that lands while the sheet is being
  replaced cannot leave the editor mapping presses through a sheet that is no longer on the page
  (`markers.spec.ts`).
- Clicking a selected marker types on it again, in place — the same WYSIWYG field the title uses —
  and the field is centred on the plate, not on the plate and its leader (`markers.spec.ts`), and a
  double-click on a marker opens the same field whether or not it was selected (`markers.spec.ts`).
- Dragging the body moves the marker, and `Delete` removes the selected marker (`markers.spec.ts`;
  the keys are the shell's `REQ-pkg-ui-01`). A leader is pulled by dragging the plate's border band,
  by dragging a selected marker's arrow control, **or** by a selected marker's arrow control
  followed by a press on the sheet — a press on the control that never moves arms the two-press
  placement, and a placement by the toolbar control abandons that armed arrow the way any selection
  change does — `placeMarker` goes through `selection.select` (`markers.spec.ts`, "an armed arrow is
  abandoned by a placement") — while a double-click cannot carry an armed arrow into that placement,
  because its first press is consumed by the armed arrow before `placeMarker` runs; and a selected
  marker shows a draggable handle on an existing arrow's tip, and the drawn line stops at the base
  of its arrowhead, so no line end or casing shows past the point, while the arrowhead carries the
  line's casing so the head reads as outlined like the shaft (`markers.spec.ts`, "dragging the arrow
  control pulls the leader"); a **dragged** press on the band that arrives inside the double-click
  window still pulls or moves a leader and never opens the field, while a **stationary** press on a
  selected marker's band inside the window opens the field through the press-did-not-move path —
  only a press on the plate's body counting as a double-click, which is the recognition the body
  gate decides, not the stationary click; none of these affordances is painted on an unselected
  marker or in an exported SVG (`markers.spec.ts`, `marker-layout.test.ts`; the SVG half is
  `export-details.spec.ts`), while an affordance inside a raster PNG cannot be asserted textually
  and is not covered here — the dialog's PNG _dimensions_ are `REQ-06` (`export-details.spec.ts`).
  The arrow keys nudge a selected marker by 1 unit, 5 with Shift, clamped so its plate stays inside
  the SVG.
- Dragging never selects the sheet's text: the svg is `user-select: none`, so a press that starts on
  a marker's words or an axis label moves what it grabbed and leaves no selection behind
  (`markers.spec.ts`).
- A marker's border is the region's colour, or the ink inside an avoid zone (`render.test.ts`).
- A selected marker's arrow control and leader-tip handle show the pointer cursor on hover, while
  the plate keeps `grab` and the leader line and an unselected marker's tip stay on the canvas
  default (`markers.spec.ts`, "the arrow affordances show the pointer cursor";
  `marker-layout.test.ts`).
- A secondary (right) click on a selected marker's arrow handle — the tip grip or the arrow control
  beside the plate — removes its leader and keeps the marker and its selection (the words, position
  and fill are untouched, and a leader drawn again still carries the author's `arrow` colour); those
  two discs no longer open the browser's context menu — even on a marker with no leader, where the
  click changes nothing and writes no history entry — while a right-click on the plate's border band
  or the empty sheet still does (`markers.spec.ts`, "right-clicking an arrow handle removes the
  leader" and "right-clicking an arrow handle keeps the author's arrow colour").

### REQ-app-tam-11 — Rendering and the sheet

- The same SVG element is what the page shows and what an export serializes, and both presets go
  through this one renderer (`render.test.ts`; `REQ-app-tam-04`).
- Bands collapse: an empty title or description keeps its space while editing and loses it on an
  export (`render.test.ts`).
- A transparent export keeps the layout and drops only the ground (`REQ-06`).
- No polygon coordinate is `NaN`/`Infinity` in either preset, and the sheet's width and plot do not
  depend on the model (`render.test.ts`).
- The frame keeps 28 px of blank above the title's ink in every style. Left of the rotated y name's
  ink the blank is **at least** the sheet's `padding` (28 px) — exactly 28.36 on the widest-word
  style (`bartosz`) and more on the other six — because `plot.x` is one number for every style, so
  the plot never moves on a style switch (`render.test.ts`, `layout.spec.ts`).
- The committed baselines describe the build as it stands, one per preset and theme
  (`visual.spec.ts`).

### REQ-app-tam-12 — Styles

- The app ships the same seven looks as the other builders, in the same order — `classic`,
  `draftsman`, `contrast`, `toon`, `de-stijl`, `unicorn`, `bartosz` (`style.test.ts`).
- Every style carries a ramp of at least five colours in both themes and cycles it, so a model with
  more mindsets than colours still gets one (`style.test.ts`).
- A style keeps the paper gap between regions or draws an ink outline; the contrast check holds
  fill-versus-ground only for the flat, unoutlined ones, and every style passes it — `contrast` is
  held to AAA text (`style.test.ts`).
- No style forces all-caps, and switching style repaints the sheet (`style.test.ts`,
  `visual.spec.ts`).
- A style paints the **shell as well as the sheet** (`REQ-pkg-styles-05`): its chrome tokens come
  from the shared per-style base, so the header, toolbar and dialog ground follow the chosen look
  rather than staying neutral (`visual.spec.ts`).

### REQ-app-tam-13 — Theme

- Light and dark follow `@repo/theme` (`REQ-01`): the toggle flips `data-theme`, repaints the sheet
  with that theme's ground, and changes nothing in the payload or the URL (`theme.spec.ts`).

### REQ-app-tam-14 — View options

- `Show avoid zones` is off by default and `Show region labels` is on by default (`model.test.ts`).
- Both live in the payload, not in session state: one toggle merges into `view`, survives the
  round-trip, and a partial block is rejected rather than half-applied (`model.test.ts`).
- The toolbar reads left to right as: undo/redo, the preset picker, the add/remove marker pair, the
  colour picker, then the two view toggles — grouped in that order, so the two things an author does
  most (pick a preset, place a marker) sit beside undo (`toolbar.spec.ts`).

### REQ-app-tam-15 — Presets

- Two presets ship, **Full** and **Simplified**, differing only in their mindset parameter block;
  both draw through one renderer on one pair of axes (`geometry.test.ts`, `markers.spec.ts`).
- The Simplified blocks are rectangles and its avoid zone is a single block (`geometry.test.ts`,
  `markers.spec.ts`).
- Applying a preset replaces the whole model in one step (`REQ-03`).

### REQ-app-tam-16 — Export details

- The downloaded SVG is standalone: it parses as XML on its own, carries no editing overlay
  (`data-selection`, the inline editor), and every icon in it is a drawn path rather than a
  character (`export-details.spec.ts`; `REQ-pkg-fonts-01`).
- Every text node in it names its face, so a label in a file with no page to inherit from never
  falls back to the reader's serif (`export-details.spec.ts`; `REQ-pkg-svg-05`).
- There is no third format and no legend toggle: the sheet has no legend axis
  (`export-details.spec.ts`).

### REQ-app-tam-17 — Keyboard and accessibility

- Undo/redo, `Escape` ordering and the "inert while typing or in a dialog" rule are the shell's
  (`REQ-04`); the app adds only the marker keys of `REQ-app-tam-10`.
- The canvas is an image with an accessible name, and every toolbar control has a role and a name,
  so the sheet and its tools are reachable without a pointer (`a11y.spec.ts`).
- Every suite on the sheet is also available as text in a visually hidden inventory beside the
  image, naming the suite and its region; the inventory also names every region the sheet draws and,
  when both toggles draw them, the avoid zones. The inventory is not part of the exported SVG
  (`a11y.spec.ts`).

### REQ-app-tam-18 — Title and description

- The title sits above the chart and the description below it, both `data-edit-field` inline-edit
  targets (`smoke.spec.ts`; the editor is `REQ-pkg-ui-09`).
- The description breaks on explicit newlines and soft-wraps a long line (`render.test.ts`).
- An unwritten field keeps its band while editing and drops it on an export (`render.test.ts`).

### REQ-app-tam-19 — Colour overrides

- A region and a marker body are colourable, through the shared picker, and a **pattern or
  gradient** the author picks reaches the sheet in every style — including those whose own fill mode
  is solid (`fills.spec.ts`, `render.test.ts`). A marker's leader is a stroke, so it takes a colour
  and its alpha.
- A region paints at the alpha the picker stored: a selected region shows `fill-opacity="1"`, and
  the picker's alpha row arrives as `0.4` on that same `[data-region]` path while `stroke` and
  `stroke-width` stay the style's, so alpha never reaches the border (`fills.spec.ts`). The number
  itself resolves to `1` for a region with no override or an override without `opacity`, so no
  style's ramp changes (`fills.spec.ts`).
- A marker's stored fill opacity follows the same `0.05`–`1` bounds (`REQ-pkg-styles-03`): it is
  painted as the gradient plate's `fill-opacity` and as the solid plate's composite alpha
  (`render.test.ts`, `marker-layout.test.ts`, `markers.spec.ts`), so a stored or foreign `0` paints
  `0.05` and `5` paints `1`; the picker already writes a bounded value.
- A fill choice repaints the sheet while the picker is still open, and survives being dismissed with
  a press on the canvas — the natural gesture, which must not clear the selection it is writing
  (`fills.spec.ts`). The commit is written to the region or marker the picker opened on, not to
  whatever is selected by the time it closes.
- The picker never holds the canvas hostage: after it has been used and dismissed, a press on a
  region still selects it (`fills.spec.ts`).
- An override wins outright, and an absent override means the style's ramp paints
  (`render.test.ts`).
- A marker inside an avoid zone falls back to the ink rather than to a sixth region colour
  (`render.test.ts`).
- A marker's own body defaults to its region's colour — the ink inside an avoid zone — and a picked
  colour paints the plate in every fill mode, including a stored fill that still carries a legacy
  hatch. The ring is the region's colour when that clears 3:1 against the body, else the ink — on
  the default plate (body = region colour) that is always the ink (`marker-layout.test.ts`,
  `markers.spec.ts`).

### REQ-app-tam-20 — Region icons

- Every region label carries a vector icon drawn as paths and shapes, never an emoji character
  (`smoke.spec.ts`).
- A **region** label in every grounded treatment (`chip`, `plate`, `bubble`) seats its icon on the
  label's own ground: a chip-coloured disc edged like the box, painted in the label's text colour,
  so the icon and the words read as one block. That icon's contrast is the words' pair, proven by
  `REQ-app-tam-22`'s 4.5:1. `draftsman` is `plain-halo` and has no ground, so it keeps the icon on
  the plane in the plane's ink (`icons.spec.ts`, `style.test.ts`).
- An **avoid** label keeps its icon unseated on the plane in the avoid ink, because `avoid` on the
  chip misses 3:1 in four dark styles; that pair reaches 3:1 against the background in both themes
  and every style (`icons.spec.ts`, `style.test.ts`).
- An icon name the app does not know draws a plain dot instead of throwing, so a model may carry a
  mindset this build has never seen; no current case asserts this fallback.

### REQ-app-tam-21 — Editable region names

- A region's name is edited in place, like the title: the label is a `data-edit-field` target and a
  click types on it (`markers.spec.ts`; the editor is `REQ-pkg-ui-09`).
- A press on a name selects its region first; only a press on the _already selected_ region's name
  opens the editor. One gesture therefore cannot both move the selection and start typing, and a
  label is one hit target — icon and text together (`markers.spec.ts`).
- The new name is the model's — it survives the share round-trip (`markers.spec.ts`).

### REQ-app-tam-22 — Label legibility

- The words on a region's chip reach 4.5:1 against that chip in both themes in every style, asserted
  over the palettes rather than eyeballed (`style.test.ts`).
- The words on an avoid zone's label reach 4.5:1 against the ground the label draws them on: the
  label ground's own ink (`chipText`) on a chip, plate or bubble, and `avoid` on a `plain-halo`
  halo. Asserted over the palettes in `style.test.ts`; the hatch and the unseated glyph keep `avoid`
  (`REQ-app-tam-20`).

### REQ-app-tam-23 — Label-plate edge

- A `chip` or `plate` label's edge reaches 3:1 against its own ground in both themes in every style
  that uses that treatment, asserted over the palettes rather than eyeballed (`style.test.ts`).

### REQ-app-tam-24 — Export title and description options

- Both export dialogs offer on-by-default “Include title” and “Include description” controls above
  “Transparent background”; there is no legend row, because the sheet has no legend axis.
- Unchecking either drops that text from the exported SVG and shortens the sheet (smaller viewBox,
  and a lower PNG IHDR height), while the editing canvas keeps both bands, and the choice survives
  reopening the dialog (export-details.spec.ts).
