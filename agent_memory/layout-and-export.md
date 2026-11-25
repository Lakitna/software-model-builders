# Layout & export

Index and rules: `model-builders.md`.

- **Legend wrap uses `(legendWidth-8)*0.97`** — canvas `measureText` runs ~1.5% narrower than SVG
  text, so lines overflow the viewBox without it. Framed styles: padding ≥18, descriptor bottom
  margin 16 (classic keeps 6/12). `legendRule` is guarded by `hasLegend` (no floating rule when the
  legend column collapses); `legendLeaders` is `{ width, color: { light, dark } } | null` —
  draftsman 0.9, toon 1.75 — with margins edge+10 → legendX−10. **Never wrap a collapsed column:**
  `wrapToWidth` returns each paragraph unwrapped when `maxWidth <= 0` (it stays total and never
  throws), so `layoutSheet` must still lay the legend rows out only when `hasLegend` — a hidden
  column whose rows are laid out still inflates `legendBottom`/`contentHeight`.
- `layout.descriptorSpace` is the live gap between the pyramid's bottom edge and the descriptor
  block; `layout.titleSpace` is the band above it (baseline at 62.5%). Multi-line roles (notes,
  descriptor) carry a `lineHeight`; the descriptor is centred under the canvas with left-aligned
  lines and the canvas height grows with the line count.
- **Content-aware export layout (editing=false only):** titleSpace, legendWidth, legendGap and the
  descriptor band collapse when empty, so a bare pyramid exports tight (Empty preset 654×505); no
  title keeps ONE padding of top clearance so the sheet stays symmetric. Attribution is a CAPTION
  BAND below the frame: totalHeight = contentHeight + 22, baseline at contentHeight+16. The editing
  canvas keeps the full layout (placeholders, no jump while typing).
- **Sheet width (owner ruling, 2026-11-22):** one fixed `SHEET_WIDTH` on the _editing canvas only_,
  so the frame spans the 1126 px card whatever the layer count; a model wider than `SHEET_WIDTH`
  keeps its own width and the card scrolls. `layoutSheet` implements it as
  `isEditing ? Math.max(SHEET_WIDTH, contentWidth) : contentWidth`. Exports stay content-aware —
  pinning the export width would break the legend option's narrowing (`REQ-app-pyr-07`).
- **CRITICAL:** `edgeGeometry` / `sketchGeometry` / `layerShapePaths` take an optional `bandsTop`
  (default = padding+titleSpace) and `renderPyramidSvg` MUST pass its content-aware value — paths
  and sheet need one top offset. A desync was the "model too high / labels shifted up" export bug.
- `RenderOptions.attribution` draws a subtle 10px `palette.hint` URL bottom-right (exports only).
- **Export dialogs** are `<dialog class="modal">`s in the shared shell (`#png-dialog` /
  `#svg-dialog`: preview, Light/Dark, transparent, PNG-only width 120–8000 with a `.field-hint` for
  the 10× raster cap, file name LAST, Cancel/Download); a backdrop click closes. Settings are
  SITE-WIDE (`model-builders:png-export` / `-svg-export`), so a viewer's preferences follow them
  between builders. Plumbing is `createSheetExporter` + `createSheetExportPanels`. **No app has an
  `export-panels.ts` wrapper** — the panels are built by the shell through `createAppExportPanels`.
  The PNG preview is ≤ scale 1 with a 150 ms debounce and a token guard; the SVG preview is the
  exact export bytes as a blob URL; files go through `normalizeFilename`. Keydown is a no-op while a
  dialog is open.
- **Only the `legend` export-option id is wired.** `collectDialogElements` special-cases
  `#{png,svg}-legend` into `legendInput`, which becomes `shouldIncludeLegend` on
  `SheetRenderRequest`/`ExportRenderOptions`; the generic `optionInputs` (`data-export-option`) map
  is collected and never read. So a legend-less export reuses the `legend` id (declare one
  import-free `src/export-options.ts` literal, pass it to `createShellOptions` and
  `exportSheet.options`, then honour `shouldIncludeLegend` in the app's renderer) — a _new_ id would
  also need threading through those two shared types. Both builders ship it now: the graph sizes its
  legend in `computeLayout`, the pyramid gates `hasLegend` in `src/render/layout.ts` (zeroed
  `legendWidth`/`legendGap` collapse the column and shrink `totalWidth`).
- **A sheet that can never draw a legend disables the control — only for an app that says so.**
  `ExportSheet.legendAvailable` (`builder-manifest.ts`) threads through `createAppExportPanels` into
  `createSheetExportPanels`'s `openHook`, which sets `disabled` and an app-neutral `title` ("There
  is no legend to include") on the dialog's `legendInput`. An omitted callback means the shell
  leaves the control alone: it never writes to markup it was not asked about (the graph ships
  `#png-legend`/`#svg-legend` with no rule). The pyramid passes `hasLegendContent`
  (`src/render/layout.ts`) — the same predicate `layoutSheet` uses — so the dialog's control and the
  exported sheet cannot drift.
- **Preview strips are height-reserved at open:** inline `min-height` before `showModal()`
  (`reservePreviewHeight` from `measureSheet` via `onBeforeOpen`), because the image is `hidden`
  until the async render lands and the centred dialog then grows — a click aimed at Cancel landed
  above it. The constants (`PREVIEW_MAX_WIDTH` 320 / `PREVIEW_MAX_HEIGHT` 240 / pad 14×2 + 1px
  border / floor 150) mirror `.modal-preview` and its `img` rule in `styles.css`; change them
  together. Since 2026-11-08 they are **one shared constant**, `PREVIEW_STRIP` in `@repo/ui`: every
  builder draws the same `.modal-preview` rule now, `createAppExportPanels` defaults to it, and
  `preview-strip.test.ts` derives the numbers from `packages/styles/src/chrome/base.css` (the
  stylesheet wins on a mismatch). An app passes `strip` only to override.
