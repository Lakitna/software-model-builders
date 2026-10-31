# Shift-Left-Right Builder — app memory

Index and rules: `model-builders.md`.

Dependency-free vanilla TypeScript + SVG: a **graph-based shift-left / shift-right model** —
translucent area **curves** over an editable SDLC-phase **x-axis** and a testing/quality-effort
**y-axis** ("Test volume"). Exports PNG/SVG; shares the whole model via `#p=`. Presets: Schematic +
Detailed + Empty.

- **Editing primitive:** free control points. A point's X snaps to the nearest phase tick while
  **Shift** is held during a drag, or whenever the global **"Snap to phases"** toolbar toggle is on
  — "one control point per phase" without a separate mode (default = fully free 2D).
- **Phases:** editable labels, add/remove, evenly spaced ticks. Curves keep their shape when phases
  change, because points are stored as a % of plot width, independent of the phase count.
- **Curves:** start with 3 (Shift-left, Traditional, Shift-right); add/remove freely; drawn in order
  (later on top) with `fill-opacity` so overlaps blend; z-order buttons; whole-curve horizontal drag
  via the top line; the label sits at the peak, clamped inside the plot.
- **Model (`src/model/`):** `CurvePoint { x, y }` (0..100),
  `Curve { label, color, notes, points, smooth, opacity }`, `Phase { label }`,
  `GraphModel { version, title?, yAxisTitle?, numericAxis, phases, curves }`, plus `PALETTE`,
  `PRESETS`, `cloneModel`, `parseModel` and the ops (add/remove curve, point, phase, reorder,
  `snapPointToPhase`, arrow-key point nudge).
- **Y-axis:** toggles qualitative (label + arrowheads) ↔ numeric (gridlines at 0/25/50/75/100 plus
  tick labels).
- **Legend:** below the graph, one row per curve (swatch + name + wrapped notes).
- **Editing:** single-click inline text over the chart title, Y-axis title, phase labels, curve
  labels and notes — the editor itself is `@repo/ui`'s `createInlineTextEditor` (see
  `chrome-ui.md`); this app only maps `data-edit-field` to a writer. Keyboard `Ctrl+Z` /
  `Ctrl+Shift+Z` / `Ctrl+Y`, `Del`/`Backspace`, `Esc` (suppressed while typing). JSON-snapshot
  undo/redo, cap 100.
- **URL wire format (`url-state.ts`):** versioned compact wire — phases as plain strings, points as
  `[x, y]` tuples, default-valued fields omitted — through the shared `#p=` envelope. Only the
  payload shape is app-specific (the pyramid sends its model verbatim). **Async** encode/decode in
  both apps: always `await`. An invalid hash gives a warning banner + the Schematic default.
- **Storage keys:** site-wide `model-builders:*` (theme, style, png-export, svg-export).
