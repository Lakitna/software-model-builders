# Shift-Left-Right Builder — app memory

Part of the builder memory set — index and working rules in `model-builders.md`. Distilled at Phase
1 (2026-10-22) from the source repo's `PLAN.md` (`C:\code\shift-left-right-builder`, main `4bccceb`)
plus its migrated `apps/shift-left-right/` source. Scope: `apps/shift-left-right` only.

## What it is

Dependency-free vanilla TypeScript + SVG web app for a **graph-based shift-left / shift-right
model**: translucent area **curves** over an editable SDLC-phase **x-axis** and a testing/quality
effort **y-axis** ("Test volume"). Exports PNG/SVG; shares the whole model via the `#p=` URL hash.
Ships **Schematic + Detailed + Empty** presets.

## Design decisions (agreed with owner 2026-10-08, all implemented)

- **Editing primitive:** free control points. A point's **X snaps to the nearest phase tick** while
  holding **Shift** during a drag, or whenever the global **"Snap to phases"** toolbar toggle is on.
  Realizes "one fixed control point per phase" without a separate mode (default = fully free 2D).
- **X-axis phases:** editable labels, add/remove, evenly spaced ticks. Curves keep their shape when
  phases change — points are stored as % of plot width, independent of phase count.
- **Curves:** start with 3 (Shift-left, Traditional, Shift-right); add/remove freely; drawn in order
  (later on top) with `fill-opacity` so overlaps blend; per-curve opacity slider; z-order buttons;
  whole-curve horizontal drag via the top line; label at peak (clamped inside plot).
- **Model (`src/model.ts`):** `CurvePoint {x,y}` (0..100),
  `Curve {label,color,notes,points,smooth, opacity}`, `Phase {label}`,
  `GraphModel {version,title?,yAxisTitle?,numericAxis,phases,curves}`. `PALETTE`, `PRESETS`,
  `cloneModel`, `parseModel` + ops (add/remove curve/point/phase, reorder, `snapPointToPhase`,
  arrow-key point nudge).
- **Y-axis:** toggles qualitative (label + arrowheads) ↔ numeric (+ gridlines at 0/25/50/75/100 +
  tick labels).
- **Legend:** below the graph, one row per curve (swatch + name + wrapped notes).
- **Editing:** inline single-click text editing for chart title, Y-axis title, phase labels, curve
  labels, notes. Keyboard `Ctrl+Z`/`Ctrl+Shift+Z`/`Ctrl+Y`, `Del`/`Backspace`, `Esc` (suppressed
  while typing). JSON-snapshot undo/redo, cap 100 (`history.ts`).
- **URL wire format (`url-state.ts`):** versioned compact wire — phases as plain strings, points as
  `[x,y]` tuples, default-valued fields omitted — **DEFLATE-compressed** via
  `CompressionStream('deflate-raw')` then base64url. **Async** encode/decode (the pyramid's plain
  base64url JSON codec is sync — do NOT unify the codecs, PLAN.md risk 5; share only primitives).
  Invalid hash → warning banner + Schematic default.
- **Modules only this app has:** `dom.ts`, `gesture.ts`, `history.ts`, `settings.ts`, `ui.ts`,
  `export-dialog.ts`, `presets.ts` (the pyramid inlines presets into `model.ts`). These are the
  extraction seeds for `@repo/ui` in Phase 2.
- **Storage keys (today):** `shift-left-right-theme`, `shift-left-right-style`, … — D8 unification
  to `model-builders:*` lands in Phase 4.

## History note

Its `PLAN.md` v1 deferred the style system and fonts ("system font stack"), but the app later grew
the full 7-style system and the `@fontsource` pipeline — the shipped `src/fonts/` and `src/styles/*`
are byte-identical (modulo the `Graph`↔`Pyramid` type name) to the pyramid's. Treat that `PLAN.md`
as historical; the source is truth.
