# Requirements → test traceability

The single list of user-facing requirements this suite encodes, plus the map from each requirement
to the spec and test names that cover it.

**Sources.** `README.md`, `agent_memory/` (index: `builder-facts.md`), the shared app shell
(`packages/ui/src/app-shell.html`) plus this app's `shell.values` in `tsdown.config.ts`, and the
persisted project notes provide the explicit requirements. Anything an ordinary user would expect
from a WYSIWYG pyramid builder but that was never written down is captured here as an implicit
requirement. The repo owner is the final authority on any conflict.

**Two tiers.**

| Tier      | Tool                            | Location      | Encodes                                                                    |
| --------- | ------------------------------- | ------------- | -------------------------------------------------------------------------- |
| Component | vitest (`node` + canvas stub)   | `tests/unit/` | The internal contract: types, invariants, validation, mutations, geometry. |
| GUI       | Playwright (Chromium + Firefox) | `tests/e2e/`  | The user-facing requirements below, through real browser interaction.      |

Component tests reference a `REQ-xx` id in their `describe` name where they cover the internals
behind that requirement. Requirements that are purely about rendered UI have no component
counterpart by design.

**Expected failures.** This suite encodes _desired_ behaviour, not a snapshot of today's behaviour.
Where the code currently disagrees with a requirement the test is red at handoff, the current actual
value is recorded under the requirement as **(expected red)**. Everything not marked that way is
expected to pass. Defects are never fixed while writing or repairing tests: they are reported and
fixed in a separate, reviewed change.

**Stable ids.** `REQ-xx` ids never change. Retiring a requirement means deleting its entry and its
tests in one commit.

---

## Requirements

### REQ-01 — Boot, default pyramid and URL restore

- With no hash the app opens on the **"Better pyramid"** preset: title `A Better Test Pyramid`,
  descriptor `Created by me. Optimized for communication and adaptability.`, five layers top to
  bottom (`Multi-application`, `Single application`, `Part of application`, `Unit`, `Line of code`),
  widths `[0, 20, 40, 60, 80, 100]`. No warning banner.
- A `#p=` hash containing a valid model restores it exactly — title, descriptor, every layer's
  label/notes/colour and any fill override, and every edge width.
- A `#p=` hash that is invalid, corrupt or from an incompatible version shows the banner
  `The pyramid data in the URL is invalid or from an incompatible version. The default pyramid was loaded instead.`
  **and** loads the default pyramid — never a partially applied model.
- A hash with only `#s=` (no model) shows no banner.
- Changing the hash in the address bar reloads the model without a page reload.
- The app's own URL writes never trigger a spurious reload (hashchange is filtered by
  payload/style).

### REQ-02 — Light/dark theme

- A header control toggles between light and dark; the icon is `🌙` in light mode and `☀️` in dark,
  and its tooltip names the action (`Switch to dark mode` / `Switch to light mode`).
- The choice is remembered across reloads (`localStorage` key `model-builders:theme`).
- With nothing stored, the system preference decides.
- The theme is chrome, not pyramid data: it never appears in the URL hash and never changes the
  `#p=` payload.
- Toggling re-applies the active style's chrome tokens (surface/text/accent follow the theme).
- The theme control's accessible name describes the action it performs and matches the tooltip
  (`Switch to dark mode` / `Switch to light mode`).

### REQ-03 — Visual style system

- Seven styles are offered, in this order, with these names: **Classic, Draftsman, High contrast,
  Cartoon, De Stijl, Unicorn, Bartosz** (ids `classic`, `draftsman`, `contrast`, `toon`, `de-stijl`,
  `unicorn`, `bartosz`). Ids are public API — they live in shared links and stored preferences.
- Selecting a style repaints the pyramid **and** the app chrome; the header button reads
  `Style: <name> ▾`; the menu marks the active entry; each entry shows up to four palette swatches.
- The style travels in `#s=`; it is omitted for Classic so links stay short.
- The viewer's stored style is restored on reload. A style supplied in the URL wins for that load
  but never overwrites the stored preference.
- An unknown `#s=` is ignored (stored style or Classic is used) and shows no banner.
- A style only changes how the pyramid looks, never what it is: switching styles leaves the `#p=`
  payload untouched.
- Every one of the seven applies cleanly and keeps its structural signature: Classic chip labels on
  data colours; Draftsman hatch patterns, double frame and halo labels; High contrast AAA palette
  with 2 px chrome borders and an inverted primary button; Cartoon bubble labels; De Stijl plates;
  Unicorn gradient fills; Bartosz flat brand bands with pill labels.
- The menu's palette swatches reflect the **current** theme whenever the menu is opened, including
  after a theme toggle.
- Removing `#s=` from the address bar restores the stored/default style, symmetric with a link's
  style applying; the style parameter is the only style signal in the URL.

### REQ-04 — Toolbar: history, presets, shapes, layer tools

- The toolbar sits directly above the canvas and exposes `role="toolbar"`.
- Undo and redo are always present and reflect whether an undo/redo is possible.
- `Use preset…` lists six presets in order (`Original pyramid`, `Average pyramid`, `Better pyramid`,
  `Original trophy`, `Original honeycomb`, `Empty`). Applying one replaces the whole pyramid in one
  step, clears the selection, resets the select to its placeholder and is undoable.
- `Apply shape…` lists seven shapes (`Pyramid`, `Inverted pyramid`, `Honeycomb`, `Rectangle`,
  `Trophy`, `Eiffel tower`, `Inverted Eiffel tower`). Applying one rewrites every edge width, resets
  the select and is undoable.
- With a layer selected the toolbar adds move up / move down (disabled at the top / bottom), Delete
  (disabled at one layer), the fill select, its colour or gradient controls, and Top / Bottom width
  inputs. With nothing selected only history and the two selects are present.
- Width inputs clamp to 0–100, round, update the geometry live while typing, and commit on change.

### REQ-05 — Canvas layer editing

- Clicking a layer selects it and shows a tint, an outline and drag handles; clicking empty canvas
  deselects. Hovering highlights a layer without stealing the click.
- Four width handles (top/bottom × left/right) resize the edge **symmetrically about the centre**,
  clamp to 0–100, show a live badge, and pin at 0 when dragged past the middle.
- The silhouette is positional: moving or reordering layers keeps `widths` in place; only layer
  contents move. A drop indicator previews the insertion point.
- Dropping inserts at the row under the pointer and the indicator sits on that boundary, including
  when the title band offsets the rows (9+ layers, where the row height hits its 50 px floor).
- A `+` on the selected layer's top and bottom edge inserts a new layer at that edge and selects it.
- The pyramid holds 1–20 layers: the insert handles disappear at 20, Delete and the toolbar's delete
  button are disabled at 1.
- Selection, handles and insert affordances are editing UI only and never appear in exports.

### REQ-06 — Inline WYSIWYG text editing

- A single click on a layer's label or notes, or on the title or descriptor, opens an editor in
  place. The click must not be swallowed: the editor opens on the first click, caret at the end. "In
  place" is literal — the editor is centred on the text it edits, including when that same click
  changes the selection (which repaints the canvas first). "In place" is literal — the editor is
  centred on the text it edits, including when that same click changes the selection (which repaints
  the canvas first).
- Labels and the title use a single-line input; notes and the descriptor use a multiline textarea.
- `Enter` commits a single-line field. In a multiline field `Enter` inserts a line break and
  `Ctrl`/`Cmd` + `Enter` commits — a notes block that submitted on `Enter` could not hold a
  paragraph. `Escape` cancels and restores the previous text; moving focus away commits.
- Committing goes through history (undoable) and updates the URL.
- Clicking a different field while an editor is open commits the first and opens the second in one
  click.
- Empty text is not drawn (no empty chip or blank title band) but stays editable via double-click.
- Multi-line content survives a URL round-trip.

### REQ-07 — Layer fills

- How a layer is filled is chosen inside the colour picker, not the toolbar: its `Colour` /
  `Pattern` / `Gradient` tabs replace the old fill `<select>`. `Pattern` offers the five hatches
  (there is no "plain, no fill" pattern: transparency is the alpha row's job), `Gradient` offers
  `Custom gradient` plus every gradient the style ships, and a `Use style default` button clears the
  override. The `Colour` tab holds nothing but the colour editor — the tab itself is the way back to
  a solid fill — and no style may refuse a kind: `Custom gradient` is offered even where the style
  ships none.
- Typing or picking a colour in the `Colour` tab marks the layer `colorCustom`, which wins over
  style defaults in every style.
- The picker's trigger shows the layer's actual fill: a solid colour, the hatch tile, or the
  gradient ramp. Closing the popover never scrolls the page, however far down it is scrolled.
- The picker opens on the tab that matches what the layer paints: a hatch on `Pattern`, a gradient
  on `Gradient`, a solid fill (and a style whose default is solid) on `Colour`. That includes a
  layer still on `Style default`, whose tab follows the style's own kind.
- A hatch's density is adjustable: the `Scale` row in the `Pattern` tab (50–300% of the style's own
  tile) stores `patternScale` on the layer, and it travels with the layer. Switching hatch keeps it;
  leaving `Pattern` or using `Use style default` drops it. Every style tiles its hatches at the same
  size and draws them at the same weight (2 units), so a hatch reads the same wherever it is picked.
- Picking a colour on a hatched layer tints the pattern instead of flattening it to a solid fill. A
  hatch chosen from a tab or chip paints **the colour the picker was showing**, so the tile that was
  previewed and the painted hatch always agree.
- A gradient paints even in a hatch style: a layer's own stops beat the hatch the style would
  otherwise cycle (an explicit hatch still beats the stops).
- A gradient is edited in the popover, not beside it: the toolbar keeps **one** swatch, the
  `Gradient` tab lists the gradient's stops as round chips, and picking a stop makes the shared
  editor (and its heading) edit that stop. The tab also owns the stop count (2–8: add inserts the
  midpoint of its neighbours, remove stops at two) and the direction (0–360°, default 135°).
  `Custom gradient` seeds its stops from the gradient currently shown, so switching never changes
  the look; in a style that ships no gradients it seeds two different stops (the layer colour and a
  shade of it) so the change is visible at once.
- Overrides travel with the layer: a hatched or custom-coloured layer keeps that identity when the
  style changes.
- A layer's own override is always offered, even when the current style has no such option, so it
  can be seen and reset.
- `Use style default` removes every override.
- Choosing a fill kind rewrites the layer and repaints the canvas at once, and the picker stays open
  so the choice can be dressed; choosing a colour repaints live too. Both commit on close.
- Colours are picked with the app's own picker, not the browser's: it accepts `rgb()`/`hsl()` text
  and numeric RGBA/HSLA entry, offers the active style's palette, hatch colours and gradient stops
  as presets, and its alpha row **is** the layer's opacity (`0.05`–`1`) — there is no separate
  opacity control, and a gradient layer keeps it, because one picker edits one stop at a time and
  alpha belongs to the whole shape.
- The picker shows a preview of the colour at its real alpha plus its exact CSS, and gives **every**
  channel a slider beside its exact value. Three model tabs each own their controls, in the order
  `HSV` (the 2D saturation/brightness square with its hue track — the default), `RGB` (red, green,
  blue) and `HSL` (hue, saturation, lightness), so exactly one input method is on screen at a time.
  Alpha is shared by all three. Each track is a live gradient of what moving that channel would do
  with the rest of the colour held still, so changing hue visibly recolours the saturation and
  lightness tracks. The chosen model is remembered in `localStorage` and is the one the next picker
  opens on. Every track is 30px high and preset/recent chips are the same 30px square.
- Adjusting any slider or the square repaints the layer live and leaves the picker open. There is no
  Done button, and nothing cancels: a press outside the popover commits, `Escape` dismisses **and
  applies** (the recently-used row is the way back), and `Enter` in any field commits. A press on an
  editable label closes the picker without a re-render, so the label's own editor opens.
- Picking a preset (or a recently used colour) does the same: it paints and stays open, so a colour
  can be explored from there. The presets are the style's palette even when the fill rule is
  data-driven, so classic offers its palette too.
- The colour is written twice, side by side: an `rgb()`/`hsl()` field that follows the active tab
  and a hex field. Either can be typed or pasted into, and both follow the colour. The fields stay
  quiet (transparent, muted) until hovered or focused.
- The picker opens with no field focused (focus rests on the dialog), and can be dragged by the dot
  grip in its header — the same 2×3 grip the shift-left/right legend uses to reorder curves — so the
  model can be inspected with the picker out of the way. A dragged picker keeps its position until
  it is reopened.

### REQ-08 — Keyboard shortcuts

- `Ctrl`/`Cmd` + `Z` undoes; `Ctrl`/`Cmd` + `Shift` + `Z` and `Ctrl`/`Cmd` + `Y` redo.
- `Delete` / `Backspace` deletes the selected layer (and is swallowed, so the browser does not
  navigate back).
- `Escape` closes the style menu first, then the share menu, then clears the selection.
- Shortcuts do nothing while typing in a field, while an inline editor is focused, and while either
  export dialog is open.
- Shortcuts that act on a layer require a prior pointer selection. Keyboard navigation and editing
  of canvas objects are explicitly not required (the canvas is two-dimensional content).

### REQ-09 — Sharing via URL

- The model is encoded into `#p=` as base64url JSON with the style in `#s=` and kept in sync as the
  user edits (debounced; intermediate states never enter history).
- Editing never adds browser history entries: the URL is replaced, not pushed.
- **Copy link** copies a URL that reproduces the current pyramid and style, and flashes `Copied!`
  (or `Copy failed` when the clipboard rejects).
- Opening a copied link reproduces the pyramid exactly; a corrupt link falls back per REQ-01.
- The share menu closes on outside click, `Escape`, and after copying.
- A note-heavy pyramid still yields a serviceable URL. This app does not compress the payload, so
  the test records a ceiling rather than claiming compression.

### REQ-10 — Export PNG / SVG

- The share menu offers `Download .svg…` and `Download .png…`; each opens a modal dialog with a live
  preview, colour mode (light/dark), transparent background, file name and Cancel.
- PNG adds a target width (120–8000 px, default **1500**, step 10) and a size hint
  `Exports at about W × H px` whose numbers match the dimensions of the file it produces. The raster
  is capped at 10×, so on a narrow sheet a high request produces less than the typed width and the
  hint says so.
- Colour mode is independent of the app theme.
- The typed filename is sanitised: whitespace trimmed, path separators and reserved characters
  removed, the extension appended case-insensitively, and a fallback used when nothing usable
  remains.
- The downloaded SVG is standalone: it contains no editing overlays, honours colour mode and
  transparency, embeds the style's faces as base64 `@font-face` data URIs (Classic legitimately
  carries none — it uses the system stack), and keeps the attribution URL.
- The downloaded PNG is rasterised at the requested width, honours the same choices, and is produced
  without tainting the canvas.
- Dialog settings are remembered between uses (`model-builders:png-export`,
  `model-builders:svg-export`).
- Backdrop click and Cancel close without exporting.
- Closing a dialog (Cancel, backdrop, Escape, download) releases its preview blob URL.
- A failed export is announced in the warning banner, never swallowed.
- While a dialog is open, global shortcuts do nothing.

### REQ-11 — Accessibility and house rules

Target **WCAG 2.2 Level AA** for the chrome. Canvas objects are pointer-operated by design; keyboard
navigation and editing of objects are not required.

- **1.3.1 / 3.3.2** — every control exposes a role and an accessible name; icon-only buttons carry
  an `aria-label`; dialog fields have visible labels or legends.
- **1.4.1** — colour is never the only carrier of meaning: selection is shown by outline and handles
  as well as tint; layer identity is carried by the label text.
- **1.4.3 / 1.4.11** — text meets 4.5:1 (3:1 for large text) in both themes; meaningful graphical
  boundaries meet 3:1 (style-level claims are enforced by `styles/validate.ts`).
- **2.1.1 / 2.4.3 / 2.4.7** — every chrome control is keyboard reachable and operable, in a sensible
  order, with a visible focus indicator.
- **2.5.8** — every pointer target is at least 24 × 24 CSS px, or adequately spaced.
- The High contrast style additionally targets 7:1 text contrast; its primary button reaches 21:1 by
  inverting.
- **House rules (owner has dyslexia):** no all-caps text anywhere (no `text-transform`), letter
  spacing stays ≤ 0.2 px, emphasis comes from weight and colour blocks rather than tracking, and
  nothing is justified.
- The primary button's text-on-accent contrast holds in both themes for every style: a style either
  defines `--accent-ink` or reaches 4.5:1 with the default ink, or it is High contrast (which
  inverts). This is the mechanism that fixed the Draftsman white-on-paper bug.
- The toolbar's Top/Bottom width inputs have a programmatically associated label, and their visible
  label focuses them; the preset, shape and fill selects expose accessible names too.
- Asynchronous status messages (invalid shared link, export failure) are announced by an alert live
  region, not just painted.
- The theme control's accessible name tracks the action it performs.
- The Style and Share buttons are plain disclosures: they expose `aria-expanded` and `aria-controls`
  pointing at a popup with `role="group"` and an accessible name (no `aria-haspopup`).
- Every style/theme pair keeps primary-button text at 4.5:1 or better: classic/dark, toon/light,
  toon/dark, de-stijl/dark and unicorn/dark set a dark `--accent-ink`; High contrast inverts.

### REQ-12 — Visual regression baseline

- Characterization only: the rendered pyramid is captured for all seven styles in light and dark at
  a fixed viewport, on both browsers, so an unintended visual change is caught by review.
- Baselines live next to the spec, folded by browser (`__screenshots__/<browser>/<spec>/`), and are
  re-seeded only in a deliberate, reviewed commit — never as part of a refactor step.

### REQ-14 — Canvas sizing

- A WYSIWYG editor: the canvas shows the sheet at its intrinsic (export) size — 1:1, never
  downscaled — so on-screen text and rules match what a download produces.
- When the column is narrower than the sheet, `#pyramid-container` scrolls horizontally instead of
  shrinking the sheet.

---

## Traceability matrix

Test names are the ones the specs are written with; update this table in the same commit that
renames a test.

| REQ | Spec                    | Representative tests                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| --- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | `boot-url.spec.ts`      | `opens the Better pyramid with no hash` · `restores a shared model` · `banner + default for an invalid hash` · `reloads on hashchange`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 02  | `theme-style.spec.ts`   | `toggles light and dark` · `remembers the choice across reloads` · `never writes the theme to the hash` · `describes the next action in its accessible name`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 03  | `theme-style.spec.ts`   | `lists seven styles in order` · `refreshes the palette swatches when the theme changes` · `applies a style from the menu` · `a shared style wins without overwriting the stored one` · `restores the stored style when the style parameter is removed` · `omits s for classic` · `every style keeps its signature`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 04  | `toolbar.spec.ts`       | `undo and redo reflect availability` · `applies each preset and resets the select` · `applies each shape` · `width fields clamp`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 05  | `layers.spec.ts`        | `selects and deselects` · `resizes symmetrically` · `reorders without moving the silhouette` · `moves a layer up one row when the rows hit the height floor` · `updates the canvas in place instead of rebuilding it` · `inserts at an edge` · `respects 1–20`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 06  | `inline-edit.spec.ts`   | `opens on a single click` · `Enter commits and Escape cancels` · `Enter inserts a line and Ctrl+Enter commits` · `blur commits` · `blank text disappears` · `one click on a layer label opens a usable editor` · `one click on a layer notes opens a usable editor`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 07  | `fills.spec.ts`         | `a custom colour paints the layer and becomes data` · `picking a colour on a hatched layer tints the hatch` · `a gradient keeps one swatch and is edited inside the popover` · `a gradient can be given more stops and a direction` · `a style that ships no gradients can still be given one` · `gradients work in a hatch style too` · `a hatch paints the colour the picker showed` · `a style-default hatch opens on the hatch the style paints` · `a hatch scale changes the tile size and travels in the URL` · `every style tiles its hatches at the same size` · `style default removes the override` · `choosing a hatch leaves the popover open and applies on close` · `a fill tab always leaves its own kind applied` · `the pattern tab tints, previews the hatch and can go back to solid` |
| 07  | `opacity.spec.ts`       | `the alpha row is the only opacity control` · `makes the layer translucent` · `travels in the URL` · `clamps into the shared bounds` · `resetting to 100% leaves no opacity in the payload`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 07  | `color-picker.spec.ts`  | `opens a popover with presets, alpha and a text field` · `a preset swatch applies and marks the layer custom` · `accepts rgb() and hsl()` · `switching the model tabs keeps the colour` · `Escape applies the live preview and remembers it` · `an outside click commits` · `a live edit does not rebuild the toolbar` · `selecting another layer closes it` · `a gradient keeps one swatch, and its alpha is the shape opacity` · `opens on the tab the style paints by default` · `the trigger shows the fill it opens with, hatch and gradient included` · `closing the popover does not scroll the page`                                                                                                                                                                                             |
| 08  | `keyboard.spec.ts`      | `undo/redo keys` · `delete removes the layer` · `Escape order: style menu, share menu, selection` · `inert while typing and in dialogs`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 09  | `share-url.spec.ts`     | `tracks edits without history entries` · `copy link flashes and reproduces` · `falls back on a corrupt link`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 10  | `export.spec.ts`        | `dialogs open with a preview` · `size hint matches the file` · `releases the preview blob when the dialog closes` · `filename sanitising` · `settings persist` · `backdrop closes`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 10  | `downloads.spec.ts`     | `SVG is standalone without editing UI` · `SVG embeds font faces` · `PNG honours the requested width` · `the size hint matches the produced PNG at a high width`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 11  | `accessibility.spec.ts` | `accessible names on icon buttons` · `links each disclosure button to a named popup` · `announces asynchronous status messages` · `keyboard reachability and focus` · `target sizes` · `no all-caps or wide tracking` · `primary contrast per style`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 12  | `visual.spec.ts`        | `style-<id>-light` / `style-<id>-dark` for all seven                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 14  | `layout.spec.ts`        | `shows the sheet at its intrinsic size and scrolls instead of scaling`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

## Quarantine policy

If a real interaction proves flaky for a reason that is a product defect rather than a test defect,
do **not** rewrite it with synthetic events to make it green. Record it here with the observed
failure, so the defect stays visible. (The reference project used this slot for a double-firing
insert handle and header actionability timeouts; this app's equivalent risks are canvas clicks after
a re-render, which the helpers avoid by using real mouse input.)

Observed once (2026-10-21, Firefox, full parallel run): `export.spec.ts` →
`closes on Cancel and on a backdrop click without exporting` saw `#png-dialog` still open after the
Cancel click. It passed 5/5 in isolation and in every other full run — suspected worker-contention
timing, not a product defect. Report it as a defect if it recurs with a trace.
