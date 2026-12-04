# Shift-Left-Right Builder — app memory

Index and rules: `model-builders.md`.

Dependency-free vanilla TypeScript + SVG: a **graph-based shift-left / shift-right model** —
translucent area **curves** over an editable SDLC-phase **x-axis** and a testing/quality-effort
**y-axis** ("Test volume"). Exports PNG/SVG; shares the whole model via `#p=`. Presets: Schematic,
Detailed, Empty.

- **Curves keep their shape when the phase count changes**, because points are stored as a % of plot
  width, not per tick. A point's X snaps to the nearest phase tick while **Shift** is held during a
  drag, or whenever the global **"Snap to phases"** toggle is on — "one control point per phase"
  without a separate mode (default = fully free 2D). Events are labelled markers on the axis that
  drag along it, snapping to the nearest phase BOUNDARY.
- **Model (`src/model/`):** `CurvePoint { x, y }` and graph coordinates are 0..100;
  `GraphModel { version, title?, yAxisTitle?, numericAxis, phases, events, curves }`, plus
  `PALETTE`, `PRESETS`, `cloneModel`, `parseModel` and the `did*` ops (add/remove/reorder curve,
  point, phase, event; `nearestPhaseX`/`nearestBoundaryX`; arrow-key point nudge). `PALETTE` is
  seeded for this builder — the decision is `model-builders.md`'s "Settled by the shared-package
  refactor".
- **Editing:** inline text on the chart title, Y-axis title, phase and event labels, curve labels
  and notes via `@repo/ui`'s `createInlineTextEditor` (see `chrome-ui.md`); this app only maps
  `data-edit-field` to a writer. Keyboard `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y`, `Del`/`Backspace`,
  `Esc` (suppressed while typing); JSON-snapshot undo/redo, cap 100.
- **Phase gestures (`src/editor/domain/axis-drag.ts`, `startPhaseInteraction`):** a same-row drag
  reorders the phase to the nearest tick; a release below the label row — past
  `GraphGeom.phaseBottom`, which `render/layout.ts` sets from `phaseLabelY + role.size + 6` —
  removes it, guarded by `didRemovePhase` so the last phase stays. The hover ✕ is the second removal
  path.
- **URL wire format (`model/wire.ts`):** versioned compact wire — phases as plain strings, points as
  `[x, y]` tuples, default-valued fields omitted — through the shared `#p=` envelope. Only the
  payload shape is app-specific (the pyramid sends its model verbatim). **Async** encode/decode:
  always `await`. An invalid hash gives a warning banner + the Schematic default.
- **Every exported `<text>` names its face, the attribution included.** The attribution in
  `render/legend.ts` (`renderLegend`) carries `'font-family': style.typography.fallback`, the same
  value `render/index.ts` (`createSvgRoot`) sets on the root; the export never relies on a page to
  inherit from (`REQ-06`; the all-text sweep in `tests/e2e/export.spec.ts`, "the export carries its
  attribution and every text names its face").
- **Storage keys are site-wide** (`model-builders:*`); the owner table is `ARCHITECTURE.md` §6. The
  graph adds no key of its own.
