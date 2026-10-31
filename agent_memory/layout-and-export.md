# Layout & export

Index and rules: `model-builders.md`.

- **Legend wrap uses `(legendWidth-8)*0.97`** — canvas `measureText` runs ~1.5% narrower than SVG
  text, so without it lines overflow the viewBox. Framed styles: layout padding ≥18 and descriptor
  bottom margin 16 (classic keeps 6/12 — unchanged geometry). `legendRule` is guarded by `hasLegend`
  (no floating rule when the legend column collapses in a compact export);
  `legendLeaders: { width, color: { light, dark } } | null` — draftsman {0.9, #8a867c/#8a857a}, toon
  {1.75, #463c2e/#e8ecf5} — with margins edge+10 → legendX−10.
- `layout.descriptorSpace` is the live vertical gap between the pyramid's bottom edge and the
  descriptor block; `layout.titleSpace` is the band reserved above it (baseline at 62.5%).
  Typography roles split: multi-line roles (notes, descriptor) carry a `lineHeight`, single-line
  ones do not. The descriptor is centred under the canvas as a whole with left-aligned lines
  (measure with `textWidth`, anchor `start`), and the canvas height grows with the line count.
- **Content-aware export layout (editing=false only):** titleSpace, legendWidth, legendGap and the
  descriptor band collapse when empty, so a bare pyramid exports tight (Empty preset: 654×505). No
  title keeps ONE padding of top clearance, so the sheet stays symmetric. Attribution is a CAPTION
  BAND: contentHeight = the sheet (frame and sparkles clamp to it), totalHeight = contentHeight + 22
  when attributing, baseline at contentHeight+16 — below the frame. The editing canvas keeps the
  full layout (placeholders, no jump-while-typing). **CRITICAL:** `edgeGeometry` / `sketchGeometry`
  / `layerShapePaths` take an optional `bandsTop` (default = padding+titleSpace, the edit-mode
  reservation) and `renderPyramidSvg` MUST pass its content-aware value — the paths and the sheet
  need one top offset. A desync here was the "model too high / labels shifted up" export bug.
- `RenderOptions.attribution` draws a subtle 10px `palette.hint` URL bottom-right (`export.ts`
  passes `attribution: true`); the canvas view never shows it.
- **Export dialogs** are `<dialog class="modal">`s (`#png-dialog` / `#svg-dialog`): title,
  checkerboard `.modal-preview` image, color mode Light/Dark, transparent background, PNG-only width
  (120–8000, default 1500, with a `.field-hint` that reflects the 10× raster cap and can therefore
  show less than the typed width), file name LAST, Cancel/Download. A backdrop click closes (target
  === dialog). Settings are SITE-WIDE (`model-builders:png-export` / `-svg-export`: filename, width,
  transparent, theme, legend), so a viewer's export preferences follow them between builders. The
  plumbing is `@repo/ui`'s `createSheetExporter` (build/measure/preview/export for one sheet) plus
  `createSheetExportPanels`; each app's `export.ts` is declarative config. The PNG preview is ≤
  scale 1 with a 150 ms debounce and a token guard; the SVG preview is the exact export bytes as a
  blob URL. Filename via `normalizeFilename(raw, fallback, ext)`. Keydown is a no-op while a dialog
  is open.
- **Preview strips are height-reserved at open:** inline `min-height` before `showModal()`
  (`reservePreviewHeight` + `rasterPreviewHeight` / `vectorPreviewHeight` in `preview-strip.ts`,
  sizes from `png-size.ts`), computed from `measureSheet` through the panel's `onBeforeOpen`.
  Reason: the image is `hidden` until the async render lands, the 150px placeholder then grows, and
  because the dialog is vertically centred every control moves — a click aimed at Cancel landed
  above it (Playwright caught it as `#png-dialog` never closing). The constants (`PREVIEW_MAX_WIDTH`
  320 / `PREVIEW_MAX_HEIGHT` 240 / pad 14×2 + 1px border / floor 150) mirror `.modal-preview` and
  its `img` rule in `styles.css` — change them together.
