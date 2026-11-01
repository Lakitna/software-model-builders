# Requirements — test-automation-mindsets (`tam`)

What this app adds to the app shell (root `REQUIREMENTS.md`); shared package contracts are cited,
not restated.

This is the app's contract as the gate sees it: **an id is declared here only once a test proves
it**, and the spec that carries it is named. `../REQUIREMENTS.md` is the full port contract and
still lists the ids that are waiting for their test (`13`, `14`, `16`, `17`, `20`).

### REQ-app-tam-01 — Boot and SVG render

- The app boots from a share link or the default model and renders the sheet as SVG: five mindsets,
  three avoid zones, the preset's title, and every icon drawn as a path rather than a character
  (`smoke.spec.ts`).

### REQ-app-tam-02 — URL round-trip

- `#p=` carries the whole model losslessly — title, description, regions, avoid zones, colour
  overrides, and markers with their leaders — and junk is rejected instead of half-applied
  (`url-state.test.ts`, `smoke.spec.ts`; the envelope is `REQ-pkg-ui-06`).

### REQ-app-tam-03 — Model validation

- `parseModel` accepts only this builder's shape and rejects the payload **whole**: wrong version,
  an empty or malformed region list, a duplicate id, a polygon with fewer than three points, a
  non-finite coordinate, or too many markers (`model.test.ts`).

### REQ-app-tam-04 — Export

- The share menu's SVG and PNG dialogs download the sheet that is on screen, rendered fresh with no
  editing overlay (`smoke.spec.ts`; the dialogs are `REQ-06`).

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
- `cloneModel` deep-copies, so an edit cannot leak into the original (`model.test.ts`).

### REQ-app-tam-07 — Axes

- One pair of axes serves every preset: x linear `0`–`100` with a `%` tick suffix, y logarithmic
  `1`–`1000` labelled `person`/`people`, `team`/`teams`, `department`/`departments` and
  `Organization` (`geometry.test.ts`).
- The y mapping is logarithmic and round-trips at every tick; halfway up is `10^1.5`, not `500`
  (`geometry.test.ts`).

### REQ-app-tam-08 — Mindset regions

- `mindsetAt` is point-in-polygon over the model's regions, and a point on a shared edge resolves to
  the first region in order (`geometry.test.ts`).
- The plane tiles: every sampled point is in exactly one region or one avoid zone, in both presets,
  and every region contains its own label anchor (`geometry.test.ts`).
- The list has no fixed length — a model with six regions still answers and still parses
  (`model.test.ts`).

### REQ-app-tam-09 — Avoid zones

- The avoid zones are the model's own polygons: three bands in Full, one block in Simplified. They
  are the complement of the mindsets, never a sixth one (`geometry.test.ts`).
- A point inside an avoid zone has no mindset, so a marker there wears the region its point would
  fall in (`geometry.test.ts`, `render.test.ts`).

### REQ-app-tam-10 — Markers and their editing

- A marker is placed by arming the toolbar control and pressing the chart; it opens in the inline
  editor, and a blank one cancelled from that editor is dropped (`markers.spec.ts`).
- Dragging the body moves the marker, dragging its ring pulls a leader out of it, and `Delete`
  removes the selected marker (`markers.spec.ts`; the keys are the shell's `REQ-pkg-ui-01`).
- A marker's colour is the region under it unless the author picked one (`render.test.ts`).

### REQ-app-tam-11 — Rendering and the sheet

- The same SVG element is what the page shows and what an export serializes, and both presets go
  through this one renderer (`render.test.ts`; `REQ-app-tam-04`).
- Bands collapse: an empty title or description keeps its space while editing and loses it on an
  export (`render.test.ts`).
- No polygon coordinate is `NaN`/`Infinity` in either preset, and the sheet's width and plot do not
  depend on the model (`render.test.ts`).
- The committed baselines describe the build as it stands, one per preset and theme
  (`visual.spec.ts`).

### REQ-app-tam-12 — Styles

- Three styles ship — `classic`, `toon`, `draftsman` — each spreading a shared recipe
  (`style.test.ts`).
- Every style carries a ramp of at least five colours in both themes and cycles it, so a model with
  more mindsets than colours still gets one (`style.test.ts`).
- Every style passes the shared contrast check in both themes, and none forces all-caps
  (`style.test.ts`).
- Switching style repaints the sheet (`visual.spec.ts`).

### REQ-app-tam-15 — Presets

- Two presets ship, **Full** and **Simplified**, differing only in their mindset parameter block;
  both draw through one renderer on one pair of axes (`geometry.test.ts`, `markers.spec.ts`).
- The Simplified blocks are rectangles and its avoid zone is a single block (`geometry.test.ts`,
  `markers.spec.ts`).
- Applying a preset replaces the whole model in one step (`REQ-03`).

### REQ-app-tam-18 — Title and description

- The title sits above the chart and the description below it, both `data-edit-field` inline-edit
  targets (`smoke.spec.ts`; the editor is `REQ-pkg-ui-09`).
- The description breaks on explicit newlines and soft-wraps a long line (`render.test.ts`).
- An unwritten field keeps its band while editing and drops it on an export (`render.test.ts`).

### REQ-app-tam-19 — Colour overrides

- A region and a marker body are colourable: an override wins outright, and an absent override means
  the style's ramp paints (`render.test.ts`).
- A marker inside an avoid zone falls back to the ink rather than to a sixth region colour
  (`render.test.ts`).
