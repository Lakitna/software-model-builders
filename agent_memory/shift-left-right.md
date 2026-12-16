# Shift-Left-Right Builder

Index and rules: `model-builders.md`.

A graph-based shift-left and shift-right model: translucent area curves over an editable SDLC-phase
x-axis and a testing/quality-effort y-axis ("Test volume"). Presets are Schematic, Detailed and
Empty.

- Curves keep their shape when the phase count changes because points are stored as a percent of
  plot width, not per tick. A point's X snaps to the nearest phase tick while Shift is held during a
  drag, or whenever the global "Snap to phases" toggle is on. That gives one control point per phase
  without a separate mode; the default is fully free 2D. Events are labelled markers on the axis
  that drag along it and snap to the nearest phase boundary.
- Model (`src/model/`): `CurvePoint { x, y }` with graph coordinates 0 to 100;
  `GraphModel { version, title?, yAxisTitle?, numericAxis, phases, events, curves }`, plus
  `PRESETS`, `cloneModel`, `parseModel` and the `did*` operations (add, remove and reorder a curve,
  point, phase or event; `nearestPhaseX` and `nearestBoundaryX`; arrow-key point nudge). `PALETTE`
  is seeded for this builder (`model-builders.md` §"Settled by the shared-package refactor").
- Editing uses inline text on the chart title, Y-axis title, phase and event labels, curve labels
  and notes through `@repo/ui`'s `createInlineTextEditor` (`chrome-ui.md`). This app only maps
  `data-edit-field` to a writer. Keyboard: `Ctrl+Z`, `Ctrl+Shift+Z` and `Ctrl+Y` for undo and redo,
  `Del`/`Backspace` delete, `Esc` cancels while typing. Undo and redo use JSON snapshots with a cap
  of 100.
- Phase gestures (`src/editor/domain/axis-drag.ts`, `startPhaseInteraction`): a same-row drag
  reorders the phase to the nearest tick. A release below the label row past `GraphGeom.phaseBottom`
  (set in `render/layout.ts` from `phaseLabelY + role.size + 6`) removes it, guarded by
  `didRemovePhase` so the last phase stays. The hover ✕ is the second removal path.
- URL wire format (`model/wire.ts`): a versioned compact wire with phases as plain strings, points
  as `[x, y]` tuples, and default-valued fields omitted, through the shared `#p=` envelope
  (`model-and-shapes.md` owns the envelope and its async codec). Only the payload shape is
  app-specific; the pyramid sends its model verbatim. An invalid hash shows a warning banner and the
  Schematic default.
- Every exported `<text>` names its face, attribution included. The rule is `fonts.md`'s; the
  graph's attributing node is `renderLegend` in `render/legend.ts`, and `tests/e2e/export.spec.ts`
  sweeps the export.
- Storage keys are site-wide (`model-builders:*`), and the owner table is `ARCHITECTURE.md` §6. The
  graph adds no key of its own.
