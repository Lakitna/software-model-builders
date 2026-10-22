# Chrome / UI

Part of the builder memory set — index and working rules in `model-builders.md`. Inherited from the
`test-pyramid-builder` repo at Phase 1 (2026-10-22); see the index table for what is site-wide vs
app-specific.

- `styleState.applyChromeVars` writes CSS vars (--font-ui etc.) on :root and
  `documentElement.dataset.style = style.id` (enables style-keyed chrome CSS); re-apply on theme
  toggle. Style selector dropdown beside theme button (#btn-style / #style-menu, .style-wrap).
- `--accent-ink` (2026-10): OPTIONAL ChromeToken = readable text color ON accent-filled surfaces
  (button.primary). styles.css :root defaults #ffffff; applyChromeVars REMOVEs the property when a
  style omits it. Any light-accent style MUST define it (draftsman white-on-paper bug was fixed this
  way).
- Contrast chrome rule: `:root[data-style='contrast']` gets 2px borders (modal, fields, segments,
  action buttons) and an INVERTED primary button (`background: var(--text); color: var(--surface)` =
  21:1 either theme) — its accent #6c8cff only reached 3.5:1 with white ink, breaking the style's
  ≥7:1 promise. Its CANVAS was always AAA; only chrome needed this.
- `validate.ts`: fill-vs-ground 3:1 checked only for styles without outlines (contrast); run in
  browser via `?validate-styles`.
- Canvas sizing (2026-10-21): `#pyramid-container svg` is 1:1 (`max-width: none`, `height: auto`).
  The container has `overflow: auto`, so a narrow column SCROLLS instead of downscaling — WYSIWYG
  with the exports, no fractional blur. Do not reintroduce `max-width: 100%`.
- Drag performance (2026-10-21): pointermove during a drag must NOT call `render()` (that rebuilds
  the SVG, ~17 ms). Width drags call `updateGeometryLive()` (paths, outline, handles, toolbar,
  `updateDragBadge()`); layer drags dim the dragged layer once and move the line via
  `updateDropIndicator()`. Only pointerup commits and rebuilds.
