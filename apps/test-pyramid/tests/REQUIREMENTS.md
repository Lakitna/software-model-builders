# Requirements — test-pyramid (`pyr`)

What this app adds to the app shell (root `REQUIREMENTS.md`). Shared package contracts are cited,
not restated: `packages/*/tests/REQUIREMENTS.md`.

### REQ-app-pyr-01 — Boot, default pyramid and URL restore

- With no hash the app opens on the **"Better pyramid"** preset: title `A Better Test Pyramid`,
  descriptor `Created by me. Optimized for communication and adaptability.`, five layers top to
  bottom (`Multi-application`, `Single application`, `Part of application`, `Unit`, `Line of code`),
  widths `[0, 20, 40, 60, 80, 100]`, no warning banner.
- A valid `#p=` hash restores the model exactly — both titles, every layer's label/notes/colour and
  fill overrides, every edge width.
- A `#p=` hash that is invalid, corrupt or from an incompatible version shows
  `The pyramid data in the URL is invalid or from an incompatible version. The default pyramid was loaded instead.`
  **and** loads the default pyramid — never a partially applied model. A hash with only `#s=` shows
  no banner.
- Changing the hash reloads the model without a page reload (the write side is `REQ-05`).
- A note-heavy pyramid still yields a serviceable URL; the test records a ceiling rather than
  claiming compression.

### REQ-app-pyr-02 — Toolbar contents for presets, shapes and layers

- The toolbar frame, history and disclosure behaviour are `REQ-03`. This app adds:
- `Use preset…` lists six presets in order (`Original pyramid`, `Average pyramid`, `Better pyramid`,
  `Original trophy`, `Original honeycomb`, `Empty`).
- `Apply shape…` lists seven shapes (`Pyramid`, `Inverted pyramid`, `Honeycomb`, `Rectangle`,
  `Trophy`, `Eiffel tower`, `Inverted Eiffel tower`). Applying one rewrites every edge width, resets
  the select and is undoable.
- With a layer selected the toolbar adds move up / move down (disabled at the top / bottom), Delete
  (disabled at one layer), the fill select, its colour or gradient controls, and Top / Bottom width
  inputs. With nothing selected only history and the two selects are present.
- Width inputs clamp to 0–100, round, update the geometry live while typing and commit on change;
  their visible label focuses them, and the preset, shape and fill selects expose accessible names.

### REQ-app-pyr-03 — Canvas layer editing

- Clicking a layer selects it and shows a tint, an outline and drag handles; clicking empty canvas
  deselects. Hovering highlights a layer without stealing the click, and selection is never carried
  by colour alone (WCAG 1.4.1) — the outline and handles carry it too, as the label text carries
  layer identity.
- Four width handles (top/bottom × left/right) resize the edge **symmetrically about the centre**,
  clamp to 0–100, show a live badge, and pin at 0 when dragged past the middle.
- The silhouette is positional: moving or reordering layers keeps `widths` in place; only layer
  contents move. A drop indicator previews the insertion point.
- Dropping inserts at the row under the pointer and the indicator sits on that boundary, including
  when the title band offsets the rows (9+ layers, where the row height hits its 50 px floor).
- A `+` on the selected layer's top and bottom edge inserts a new layer at that edge and selects it.
- The pyramid holds 1–20 layers: the insert handles disappear at 20, Delete and the toolbar's delete
  button are disabled at 1.
- `Delete` / `Backspace` removes the selected layer and is swallowed, so the browser does not
  navigate back.
- Selection, handles and insert affordances are editing UI only and never appear in exports.

### REQ-app-pyr-04 — Inline WYSIWYG text editing

- One click on a layer's label or notes, or on the title or descriptor, opens the editor in place
  (label and title single-line, notes and descriptor a textarea); clicking another field commits the
  first and opens the second.
- A commit goes through history and updates the URL; empty text is not drawn but stays editable via
  double-click; multi-line content survives a URL round-trip.
- The editor itself — one at a time, centred after the click's own repaint, focused without a second
  click, `Enter` / `Ctrl`+`Enter` / `Escape` / blur, typing kept off the canvas — is
  `REQ-pkg-ui-09`.

### REQ-app-pyr-05 — Layer fills

- How a layer is filled is chosen in the picker. The fill rule, menu, chips, hatch tile and colour
  maths are `REQ-pkg-styles-03` … `REQ-pkg-styles-06`; the tabs, the trigger's paint, the opening
  tab and the commit/dismiss rules are `REQ-pkg-ui-10`.
- What this app adds: a colour pick marks the layer `colorCustom`, which beats the style's own fill;
  picking a colour on a hatched layer tints the hatch rather than flattening it; a layer's own stops
  beat the style's cycle, while an explicit hatch beats the stops; overrides travel across a style
  change and `Use style default` clears them; choosing a fill kind repaints at once and stays open
  until the close commits.
- The picker's alpha row **is** the layer's opacity (`0.05`–`1`) — there is no separate opacity
  control — and a gradient layer keeps it, because one picker edits one stop at a time.

### REQ-app-pyr-06 — Visual regression baselines

- Seven styles in light and dark at a fixed viewport, on both browsers (the policy is `REQ-09`).
- Every style keeps its structural signature: Classic chips on data colours, Draftsman
  hatch/frame/halo labels, High contrast AAA palette with 2 px borders and an inverted primary,
  Cartoon bubbles, De Stijl plates, Unicorn gradients, Bartosz bands with pill labels.
- The title's ink top is a fixed share of its band whatever the role size, so a size change moves
  the baseline, not the gap above it (`render.test.ts`).

### REQ-app-pyr-07 — Export legend option

- Both export dialogs offer an on-by-default "Include legend" control; unchecking drops the legend
  column (rule, leaders, rows) and narrows the sheet in both formats, while the canvas keeps it.
- Unchecking reserves no height for the hidden rows either: the exported sheet's `viewBox` is never
  taller than the checked one (only narrower), because the rows are laid out only when the column is
  drawn (`export.spec.ts`).
- When the model has no layer notes — so the export can never draw a legend — the "Include legend"
  control is disabled in both dialogs and explains why on hover, and its label dims with it (whole
  `.field-inline` at `opacity: 0.5`, the `button:disabled` strength) rather than staying at full
  strength beside a dead box (`export.spec.ts`, "disables the legend control in both dialogs when
  the sheet has no legend").

### REQ-app-pyr-08 — Fixed canvas sheet width

- The editing canvas draws one sheet `SHEET_WIDTH` wide (`src/vocabulary.ts`), so the frame meets
  the card's edges whatever the layer count and the layer widths.
- A model wider than the column keeps its own width and the card scrolls; the drawing is never
  clipped to `SHEET_WIDTH`.
- Only the canvas is pinned. Exports stay content-aware, so the legend option still narrows them
  (`REQ-app-pyr-07`) (`render.test.ts`, `visual.spec.ts`).

### REQ-app-pyr-09 — Export title and description options

- Both export dialogs offer on-by-default "Include title" and "Include description" controls above
  "Include legend"; unchecking either drops that text from the export and shrinks the sheet's
  height, while the editing canvas keeps the title and descriptor bands.
- The other field still exports when one is hidden, and the choice survives reopening the dialog
  (`export.spec.ts`).
