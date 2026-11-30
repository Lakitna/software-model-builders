# Requirements — shift-left-right (`slr`)

What this app adds to the app shell (root `REQUIREMENTS.md`). Shared package contracts are cited,
not restated: `packages/*/tests/REQUIREMENTS.md`.

### REQ-app-slr-01 — Boot, default model and URL restore

- With no hash, the app opens on the **Schematic** preset.
- A valid `#p=` hash restores that model exactly.
- A `#p=` hash that is invalid, corrupt or from an incompatible version shows the warning banner
  ("The model data in the URL is invalid or from an incompatible version. The default model was
  loaded instead.") **and** loads the default model — never a partially-applied model.
- Changing the hash re-loads the model without a page reload (the write side is `REQ-05`).
- `#s=` applies a shared visual style; an unknown style id is ignored rather than breaking the load.

### REQ-app-slr-02 — Toolbar presets and axis toggles

- The toolbar frame, history and disclosure behaviour are `REQ-03`. This app adds:
- A preset control applies Schematic, Detailed or Empty in one step and resets itself afterwards;
  applying a preset clears any selection.
- A "Snap to phases" toggle constrains point dragging for the whole session.
- A "Numeric axis" toggle switches the y-axis between qualitative and numeric + gridlines.

### REQ-app-slr-03 — Curve editing

- Clicking a curve selects it and reveals its control-point handles; curve identity is carried by
  the label and legend text and selection by those handles, never by colour alone (WCAG 1.4.1).
- A control point can be dragged freely in two dimensions; holding Shift, or turning on "Snap to
  phases", locks its x to the nearest phase tick.
- Clicking an insert handle adds a point on the curve at that spot, and a selected point can be
  deleted.
- Arrow keys nudge the selected point by 1 unit, or 5 with Shift; `Delete` / `Backspace` removes the
  selected point, or the selected curve when no point is selected.
- Grabbing the curve body slides the whole curve horizontally, clamped to the plot.
- Curves can be added and removed, and the graph always keeps at least one.
- A curve's fill can be made smooth (spline) or straight (polyline), and its opacity is adjusted
  through the picker's alpha row — the app's only opacity control — so curves stay translucent and
  overlaps blend.
- A curve can be sent backward / brought forward, and the selection follows the moved curve.
- A curve's colour and fill are changed from the toolbar or from its legend swatch: **both entry
  points are the same control**, because a swatch selects its curve and re-anchors the toolbar's
  popover on itself, so every option (fill tabs, hatches, gradients, scale, opacity) is available
  from either one.
- A hatched curve's top edge follows the hatch colour unless the style draws ink outlines of its own
  (comic, de-stijl, draftsman, unicorn).
- The picker itself — anatomy, model tabs and their live tracks, fill tabs, the fill rule and hatch
  geometry, `rgb()`/`hsl()` parsing, which tab it opens on, and the commit/dismiss rules — is
  `REQ-pkg-ui-10` over `REQ-pkg-styles-03` … `REQ-pkg-styles-06`.

### REQ-app-slr-04 — Phase editing

- The x-axis phases can be added and removed, and the axis always keeps at least one.
- Phase labels are editable in place.
- A phase label can be dragged horizontally to reorder the phases.
- Dragging a phase label out of the label row removes that phase.
- Phases are evenly spaced, and the internal phase boundaries are drawn at the band edges (a single
  phase draws no boundary separators).

### REQ-app-slr-05 — Events (moments in time)

- An event can be added; it lands at the centre of the timeline.
- An event has an editable label and an editable note.
- An event can be dragged horizontally and snaps to phase _boundaries_ (not band centres) with Shift
  or the snap toggle.
- An event can be removed, and the graph keeps events sorted by position.
- Each event renders as a gate line through the plot with a callout above it, and the callout hugs
  the gate near the plot edges instead of overflowing.

### REQ-app-slr-06 — Legend

- The legend sits below the graph with one row per curve: a swatch, a name and wrapped notes. The
  swatch wears the curve's real paint — colour, hatch or gradient — exactly as the band and the
  toolbar trigger do.
- A legend row's swatch opens a colour picker for that curve, anchored on the swatch.
- Legend rows can be dragged to change the curve paint order.
- The legend is omitted from the graph when the export setting asks for no legend (the dialog itself
  is `REQ-06`).

### REQ-app-slr-07 — Inline WYSIWYG text editing

- Chart title, y-axis title, phase labels, curve labels, event labels/notes and curve notes are all
  edited in place on the canvas, from an ordinary mouse click (the click must not be swallowed).
- A press that starts on the sheet's own text moves or selects what it grabbed and paints no native
  selection — the sheet's `svg` is `user-select: none` — while the inline editor and the legend's
  fields stay selectable (`inline-edit.spec.ts`).
- The editor's keyboard contract, centring, focus and one-editor-at-a-time rule are `REQ-pkg-ui-09`.

### REQ-app-slr-08 — Visual regression baselines

- The three presets and all seven styles, light and dark (the policy is `REQ-09`).
- The title's ink top is a fixed share of its band whatever the role size, so a size change moves
  the baseline, not the gap above it (`render.test.ts`).

### REQ-app-slr-09 — Export title option

- Both export dialogs offer an on-by-default "Include title" control, above "Include legend"; there
  is no description option because the graph model has no description field.
- Unchecking it drops the title and shortens the sheet — SVG (smaller `viewBox`) and PNG (`IHDR`
  height) alike — while the editing canvas keeps the title band.
