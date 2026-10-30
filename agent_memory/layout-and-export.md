# Layout & export

Index and rules: `model-builders.md`.

- Legend wrap uses `(legendWidth-8)*0.97` — canvas measureText runs ~1.5% narrower than SVG text
  rendering; without it lines overflow the viewBox. Framed styles: layout padding ≥18 and descriptor
  bottom margin 16 (classic keeps 6/12 — unchanged geometry).
- `legendRule` guarded by hasLegend (no floating rule when the legend column collapses in compact
  exports). `legendLeaders: { width, color: {light, dark} } | null` — draftsman {0.9,
  #8a867c/#8a857a graphite}, toon {1.75, #463c2e/#e8ecf5}. Leader margins: edge+10 → legendX−10.
- `layout.descriptorSpace` = live vertical gap between pyramid bottom edge and descriptor block
  (descriptorTop = bandsBottom + descriptorSpace). `layout.titleSpace` = reserved band above the
  pyramid (baseline at 62.5%). Typography roles split: MultilineTypographyRole (notes, descriptor —
  carry lineHeight) vs TypographyRole (title, label, attribution). Descriptor block centered under
  canvas as a whole, lines left-aligned (measure with `textWidth`, anchor `start`); canvas height
  grows with line count (lineHeight 17).
- Content-aware export layout (editing=false only): titleSpace/legendWidth/legendGap/descriptor band
  collapse when empty → bare pyramid exports tight (Empty preset: 654×505). No title keeps ONE
  padding of top clearance (symmetric sheet). Attribution is a CAPTION BAND: contentHeight = the
  sheet (frame + sparkles clamp to it), totalHeight = contentHeight + 22 when attributing, baseline
  at contentHeight+16 — below the frame. Editing canvas keeps full layout (placeholders, no
  jump-while-typing). CRITICAL: edgeGeometry/sketchGeometry/layerShapePaths take an optional
  `bandsTop` param (default = padding+titleSpace, i.e. edit-mode full reservation);
  `renderPyramidSvg` MUST pass its content-aware bandsTop — paths and sheet must share one top
  offset (this desync caused the "model too high / labels shifted up" export bug).
- `RenderOptions.attribution` draws a subtle 10px `palette.hint` URL bottom-right; export.ts passes
  `attribution: true`. Canvas view never shows it.
- Export dialogs: `<dialog class="modal">`s (#png-dialog / #svg-dialog). Layout: title, checkerboard
  `.modal-preview` img, body (Color mode Light/Dark radios, Transparent background, PNG-only Width
  px 120–8000 default 1500 + `.field-hint` "Exports at about W × H px" (reflects the 10× raster cap,
  so at the top of the range it can show less than the typed width), File name LAST above actions),
  Cancel/Download. Backdrop click closes (target===dialog — content fills padding:0 box). Settings
  live in the SITE-WIDE keys `model-builders:png-export` / `model-builders:svg-export`
  {filename,width(png),transparent,theme,shouldIncludeLegend} — a viewer's export preferences follow
  them between builders. The plumbing is `@repo/ui`: `createSheetExporter` (build/measure/preview/
  export for one sheet) plus `createSheetExportPanels` (store → dialog → debounced preview →
  run-and-warn export, twice); each app's `export.ts` is declarative config (33/46 lines). PNG
  preview ≤ scale 1, 150 ms debounce, token-guarded; the SVG preview is the exact export bytes as a
  blob URL. Filename via `normalizeFilename(raw,fallback,ext)`. Keydown guard: early-return when
  either dialog is open.
- Preview strips are height-reserved at open: inline `min-height` before `showModal()`
  (`reservePreviewHeight` + `rasterPreviewHeight` / `vectorPreviewHeight` in
  `@repo/ui/src/preview-strip.ts`; the PNG scale and pixel size come from `@repo/ui`'s
  `png-size.ts`), computed from `exporter.measureSheet` through the panel's `onBeforeOpen`. Reason:
  the preview img is `hidden` until the async render lands, the strip's 150px placeholder then
  grows, and because the dialog is vertically centred every control moves — a click aimed at Cancel
  in that window landed above the button (Playwright caught it as #png-dialog never closing). The
  constants (`PREVIEW_MAX_WIDTH` 320 / `PREVIEW_MAX_HEIGHT` 240 / pad 14×2 + 1px border / floor 150)
  mirror `.modal-preview` and its `img` rule in styles.css — change them together.
