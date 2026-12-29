# Layout and export

Index: `index.md`; rules: `process.md`, `model-builders.md`.

- Legend wrap uses `(legendWidth-8)*0.97`. Canvas `measureText` runs about 1.5% narrower than SVG
  text, so lines overflow the viewBox without it. Framed styles use padding at least 18 and
  descriptor bottom margin 16 (classic keeps 6 and 12). `legendRule` is guarded by `hasLegend` so no
  floating rule appears when the legend column collapses. Never wrap a collapsed column:
  `wrapToWidth` returns each paragraph unwrapped when `maxWidth <= 0` and stays total, so
  `layoutSheet` must lay legend rows out only when `hasLegend`; laying out hidden rows still
  inflates `legendBottom` and `contentHeight`.
- `layout.descriptorSpace` is the live gap between the pyramid's bottom edge and the descriptor
  block, and `layout.titleSpace` is the band above it. All three builders place the title by its
  role size: the pyramid and the graph put the title's ink top at each style's `titleInkTop` share
  of `titleSpace` and add `0.7 × roles.title.size` for the baseline; the mindsets does the same with
  `TITLE_INK_TOP` 0.25. The descriptor is centred under the canvas with left-aligned lines, and the
  canvas height grows with the line count.
- Content-aware export layout applies when editing is false. `titleSpace`, `legendWidth`,
  `legendGap` and the descriptor band collapse when empty, so a bare pyramid exports tight. A
  missing title keeps one padding of top clearance so the sheet stays symmetric. Attribution is a
  caption band below the frame, drawn only when `shouldDrawAttribution` is on, so an export's height
  is the drawing plus that band. The pyramid adds `attributionBand` 16 below content and puts its
  caption at `contentHeight + 10` (`src/render/caption.ts`); the graph adds 18 below `frameBottom`
  and puts its caption at `frameBottom + 12` (`src/render/legend.ts`); the mindsets reserves 18
  below its own frame and draws `render/attribution.ts`'s caption at `frameHeight + 12`, gated by
  `RenderOptions.shouldDrawAttribution`, which only `builder.ts`'s `exportSheet.render` sets. The
  editing canvas keeps the full layout, placeholders included, so nothing jumps while typing.
  `RenderOptions.shouldDrawAttribution` draws a subtle `palette.hint` URL bottom-right in exports
  only, sized by `typography.roles.attribution.size` (10 for every style except draftsman's 9.5).
- Sheet width (owner ruling): the pyramid's editing canvas pins one fixed `SHEET_WIDTH`, so the
  frame spans the card whatever the layer count. A model wider than `SHEET_WIDTH` keeps its own
  width and the card scrolls. `layoutSheet` implements it as
  `isEditing ? Math.max(SHEET_WIDTH, contentWidth) : contentWidth`. Exports stay content-aware;
  pinning the export width would break the legend option's narrowing. No reachable model is wider
  than `SHEET_WIDTH` (widths clamp 0 to 100, `unitFor` caps at `baseUnit`, presets are at most 100),
  so the `Math.max` arm is exercised only by a unit case with an injected out-of-range model;
  `RISK-app-pyr-42` keeps the clamp-to-`SHEET_WIDTH` clause and that unit case.
- CRITICAL: `edgeGeometry`, `sketchGeometry` and `layerShapePaths` take an optional `bandsTop`
  (default is padding plus titleSpace), and `renderPyramidSvg` must pass its content-aware value.
  Paths and the sheet need one top offset.
- Export dialogs are `<dialog class="modal">` elements in the shared shell (`#png-dialog` and
  `#svg-dialog`): preview, Light and Dark, transparent, PNG-only width 120 to 8000 with a
  `.field-hint` for the 10× raster cap, file name last, Cancel and Download. A backdrop click closes
  the dialog. Settings are site-wide (`model-builders:png-export` and `model-builders:svg-export`),
  so a viewer's preferences follow them between builders. `createExportSettingsStore.write`
  (`settings.ts`) merges the on-disk record, so a download from a builder without a control keeps
  the `optionValues` id or legacy field another builder stored. Plumbing is `createSheetExporter`
  plus `createSheetExportPanels`. No app wraps the panels, because the shell builds them through
  `createAppExportPanels`. The PNG preview is at most scale 1 with a 150 ms debounce and a token
  guard. The SVG preview is the exact export bytes as a blob URL. Files go through
  `normalizeFilename`. Keydown is a no-op while a dialog is open.
- Export-option ids are read generically, and `legend` is still special-cased for availability.
  `collectDialogElements` maps every `data-export-option` input into `optionInputs` by id. `title`,
  `description` and `legend` reach `SheetRenderRequest` and `ExportRenderOptions` as
  `shouldIncludeTitle`, `shouldIncludeDescription` and `shouldIncludeLegend`. An app that offers an
  option ships one import-free `src/export-options.ts` literal, passed to both `createShellOptions`
  and `exportSheet.options`. Its array order is the dialog order, and the block renders above
  "Transparent background" in both dialogs. The panels persist the three explicit choices only when
  that dialog has the matching control (`hasOption` and `shouldIncludeOption` in
  `sheet-export-panels.ts`), and restore every `data-export-option` id from the dialog's stored
  `optionValues` record (`show()` reads `optionValues[id] ?? input.defaultChecked`, falling back to
  the explicit field for a record saved before the record existed), so an absent choice opens at the
  markup default. The download snapshot writes the same record (`readOptionValues` in
  `export-dialog.ts`). Collection and restore are generic; the request is not. A further id is
  collected and restored but still ignored until it has a field on `SheetRenderRequest`,
  `ExportRenderOptions` and `PanelSettings`, a copy in `readCommon`, reads in `renderOptions` and
  `requestFor`, and a consumer in the app's renderer. Only `#{png,svg}-legend` is also bound as
  `legendInput`, because `legendAvailable` disables that one when the sheet cannot draw a legend.
  Hiding a field acts as if it were empty: the pyramid's `hasTitle` and `hasDescriptor`
  (`src/render/layout.ts`) reuse the empty-field collapse, and the editing canvas keeps both via
  `isEditing ||`. The graph has the same rule for its title only: `computeLayout` returns `hasTitle`
  on `GraphGeom`, and `appendTitle` (`src/render/index.ts`) returns early on `!geom.hasTitle` so
  layout and paint cannot disagree. The graph ships no description option because its model has no
  description field. The mindsets ships `title` then `description` from
  `apps/test-automation-mindsets/src/export-options.ts` and no legend option, with the same
  `isEditing ||` guard in its `src/render/layout.ts`. The graph and the pyramid ship the legend: the
  graph sizes it in `computeLayout`, and the pyramid gates `hasLegend` in `src/render/layout.ts`,
  where zeroed `legendWidth` and `legendGap` collapse the column and shrink `totalWidth`. A
  size-changing toggle must reach `measure` as well as `render`, because the PNG dialog's hint is
  `measureSheet` over the same request. A builder that supplies `measure` forwards the option there
  too (the graph passes `shouldIncludeTitle` to both), or the hint promises a taller sheet than the
  file. A case that proves a hidden band shortens the sheet toggles that field alone, with the
  others held on.
- A sheet that can never draw a legend disables the control, but only when the app says so.
  `ExportSheet.legendAvailable` (`builder-manifest.ts`) threads through `createAppExportPanels` into
  `createSheetExportPanels`'s `openHook`, which sets `disabled` and an app-neutral `title` ("There
  is no legend to include") on the dialog's `legendInput`. An omitted callback means the shell
  leaves the control alone. The pyramid passes `hasLegendContent` (`src/render/layout.ts`), the same
  predicate `layoutSheet` uses, so the dialog control and the exported sheet cannot drift.
- Preview strips are height-reserved at open with an inline `min-height` before `showModal()`
  (`reservePreviewHeight` from `measureSheet` via `onBeforeOpen`), so the centred dialog does not
  grow under a click aimed at Cancel. They share one constant, `PREVIEW_STRIP` in `@repo/ui`. Every
  builder draws the same `.modal-preview` rule, `createAppExportPanels` defaults to it, and
  `preview-strip.test.ts` derives the numbers from `packages/styles/src/chrome/base.css`, where the
  stylesheet wins on a mismatch. An app passes `strip` only to override, and a rule change moves the
  constants with it.
