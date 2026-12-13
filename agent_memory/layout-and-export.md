# Layout & export

Index and rules: `model-builders.md`.

- **Legend wrap uses `(legendWidth-8)*0.97`**: canvas `measureText` runs ~1.5% narrower than SVG
  text, so lines overflow the viewBox without it. Framed styles: padding ≥18, descriptor bottom
  margin 16 (classic keeps 6/12). `legendRule` is guarded by `hasLegend` (no floating rule when the
  legend column collapses); `legendLeaders` is `{ width, color: { light, dark } } | null` (draftsman
  0.9, toon 1.75) with margins edge+10 → legendX−10. **Never wrap a collapsed column:**
  `wrapToWidth` returns each paragraph unwrapped when `maxWidth <= 0` (it stays total and never
  throws), so `layoutSheet` must still lay the legend rows out only when `hasLegend`; a hidden
  column whose rows are laid out still inflates `legendBottom`/`contentHeight`.
- `layout.descriptorSpace` is the live gap between the pyramid's bottom edge and the descriptor
  block; `layout.titleSpace` is the band above it. All three builders place the title by its role
  size: the pyramid and the graph put the title's ink top at each style's `titleInkTop` share of
  `titleSpace` and add `0.7 × roles.title.size` for the baseline; the mindsets does the same with
  `TITLE_INK_TOP` 0.25. Multi-line roles (notes, descriptor) carry a `lineHeight`; the descriptor is
  centred under the canvas with left-aligned lines and the canvas height grows with the line count.
- **Content-aware export layout (editing=false only):** titleSpace, legendWidth, legendGap and the
  descriptor band collapse when empty, so a bare pyramid exports tight (Empty preset 654×505); no
  title keeps ONE padding of top clearance so the sheet stays symmetric. Attribution is a CAPTION
  BAND below the frame, drawn only when `shouldDrawAttribution` is on, so an export's height is the
  drawing plus that band: the pyramid adds `attributionBand` 16 (`src/render/layout.ts`,
  `totalHeight = contentHeight + attributionBand`) with its caption at `contentHeight + 10`
  (`src/render/caption.ts`); the graph adds 18 below `frameBottom` (`src/render/layout.ts`) with its
  caption at `frameBottom + 12` (`src/render/legend.ts`); the mindsets reserves 18 below its own
  frame and draws `src/render/attribution.ts`'s caption at `frameHeight + 12`, gated by
  `RenderOptions.shouldDrawAttribution`, which only `src/builder.ts`'s `exportSheet.render` sets.
  The editing canvas keeps the full layout (placeholders, no jump while typing).
- **Sheet width (owner ruling, 2026-11-22):** one fixed `SHEET_WIDTH` on the _editing canvas only_,
  so the frame spans the 1126 px card whatever the layer count; a model wider than `SHEET_WIDTH`
  keeps its own width and the card scrolls. `layoutSheet` implements it as
  `isEditing ? Math.max(SHEET_WIDTH, contentWidth) : contentWidth`. Exports stay content-aware:
  pinning the export width would break the legend option's narrowing (`REQ-app-pyr-07`). **No
  reachable model is wider than `SHEET_WIDTH`:** `parseWidths` clamps widths to 0–100, `unitFor` is
  at most the style's `baseUnit` (6 for classic), and every preset's widest edge is ≤ 100, so the
  `Math.max` arm is exercised only by a unit case with an injected out-of-range model.
  **`RISK-app-pyr-42`'s scale-to-column clause is retired (2026-12-10):** such a sheet is
  unreachable, so no browser case can red it; the row keeps the clamp-to-`SHEET_WIDTH` clause and
  the unit case.
- **CRITICAL:** `edgeGeometry` / `sketchGeometry` / `layerShapePaths` take an optional `bandsTop`
  (default = padding+titleSpace) and `renderPyramidSvg` MUST pass its content-aware value: paths and
  the sheet need one top offset. A desync was the "model too high / labels shifted up" export bug.
- `RenderOptions.shouldDrawAttribution` (`apps/test-pyramid/src/render/types.ts:32`) draws a subtle
  `palette.hint` URL bottom-right (exports only), sized by the style's
  `typography.roles.attribution.size` (10 for every style but draftsman's 9.5), read by the
  `appendAttribution` guard (`apps/test-pyramid/src/render/caption.ts:68`).
- **Export dialogs** are `<dialog class="modal">`s in the shared shell (`#png-dialog` /
  `#svg-dialog`: preview, Light/Dark, transparent, PNG-only width 120–8000 with a `.field-hint` for
  the 10× raster cap, file name LAST, Cancel/Download); a backdrop click closes. Settings are
  SITE-WIDE (`model-builders:png-export` / `-svg-export`), so a viewer's preferences follow them
  between builders; `createExportSettingsStore.write` (`settings.ts`) merges the on-disk record, so
  a download from a builder without a control keeps the `optionValues` id or legacy field another
  builder stored. Plumbing is `createSheetExporter` + `createSheetExportPanels`. **No app wraps the
  panels:** the shell builds them through `createAppExportPanels`. The PNG preview is ≤ scale 1 with
  a 150 ms debounce and a token guard; the SVG preview is the exact export bytes as a blob URL;
  files go through `normalizeFilename`. Keydown is a no-op while a dialog is open.
- **Export-option ids are read generically; `legend` is still special-cased for availability.**
  `collectDialogElements` maps every `data-export-option` input into `optionInputs` by id, and
  `title`/`description`/`legend` reach `SheetRenderRequest`/`ExportRenderOptions` as
  `shouldIncludeTitle`/`shouldIncludeDescription`/`shouldIncludeLegend`. An app that offers an
  option ships one import-free `src/export-options.ts` literal, passed to both `createShellOptions`
  and `exportSheet.options`; its array order is the dialog order, and the block renders above
  "Transparent background" in both dialogs. The panels persist the three explicit choices only when
  that dialog has the matching control (`hasOption`/`shouldIncludeOption` in
  `sheet-export-panels.ts`), and restore every `data-export-option` id from the dialog's stored
  `optionValues` record (`show()` reads `optionValues[id] ?? input.defaultChecked`, falling back to
  the explicit field for a record saved before the record existed), so an absent choice opens at the
  markup default. The download snapshot writes the same record (`readOptionValues` in
  `export-dialog.ts`). **Collection and restore are generic; the request is not:** a further id is
  collected and restored, but still ignored until it has a field on
  `SheetRenderRequest`/`ExportRenderOptions`/`PanelSettings`, a copy in `readCommon`, reads in
  `renderOptions` and `requestFor`, and a consumer in the app's renderer. Only `#{png,svg}-legend`
  is also bound as `legendInput`, because `legendAvailable` disables that one when the sheet cannot
  draw a legend. Hiding a field is "as if it were empty": the pyramid's `hasTitle`/`hasDescriptor`
  (`src/render/layout.ts`) reuse the empty-field collapse, and the editing canvas keeps both via
  `isEditing ||`. The graph adds the same rule for its title only: `computeLayout` returns
  `hasTitle` on `GraphGeom`, and `appendTitle` (`src/render/index.ts`) returns early on
  `!geom.hasTitle` so the layout and the paint pass cannot disagree. The graph ships no description
  option, because its model has no description field. The mindsets ships `title` then `description`
  from `apps/test-automation-mindsets/src/export-options.ts` and **no** legend option, with the same
  `isEditing ||` guard in its `src/render/layout.ts`. The graph and the pyramid ship the legend: the
  graph sizes it in `computeLayout`, the pyramid gates `hasLegend` in `src/render/layout.ts` (zeroed
  `legendWidth`/`legendGap` collapse the column and shrink `totalWidth`). **A size-changing toggle
  must reach `measure` as well as `render`:** the PNG dialog's hint is `measureSheet` over the same
  request, so a builder that supplies `measure` forwards the option there too (the graph passes
  `shouldIncludeTitle` to both), or the hint promises a taller sheet than the file. A case that
  proves a hidden band shortens the sheet toggles that field **alone**, the others held on.
- **A sheet that can never draw a legend disables the control, but only when the app says so.**
  `ExportSheet.legendAvailable` (`builder-manifest.ts`) threads through `createAppExportPanels` into
  `createSheetExportPanels`'s `openHook`, which sets `disabled` and an app-neutral `title` ("There
  is no legend to include") on the dialog's `legendInput`. An omitted callback means the shell
  leaves the control alone. The pyramid passes `hasLegendContent` (`src/render/layout.ts`), the same
  predicate `layoutSheet` uses, so the dialog's control and the exported sheet cannot drift.
- **Preview strips are height-reserved at open:** inline `min-height` before `showModal()`
  (`reservePreviewHeight` from `measureSheet` via `onBeforeOpen`), because the image is `hidden`
  until the async render lands and the centred dialog then grows; a click aimed at Cancel landed
  above it. They are **one shared constant**, `PREVIEW_STRIP` in `@repo/ui` (`PREVIEW_MAX_WIDTH`
  320, `PREVIEW_MAX_HEIGHT` 240, pad 14×2 + 1 px border, floor 150): every builder draws the same
  `.modal-preview` rule, `createAppExportPanels` defaults to it, and `preview-strip.test.ts` derives
  the numbers from `packages/styles/src/chrome/base.css` (the stylesheet wins on a mismatch). An app
  passes `strip` only to override, and a rule change moves the constants with it.
