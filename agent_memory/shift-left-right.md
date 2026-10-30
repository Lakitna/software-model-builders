# Shift-Left-Right Builder — app memory

Index and rules: `model-builders.md`.

## What it is

Dependency-free vanilla TypeScript + SVG web app for a **graph-based shift-left / shift-right
model**: translucent area **curves** over an editable SDLC-phase **x-axis** and a testing/quality
effort **y-axis** ("Test volume"). Exports PNG/SVG; shares the whole model via the `#p=` URL hash.
Ships **Schematic + Detailed + Empty** presets.

## Design decisions (all implemented)

- **Editing primitive:** free control points. A point's **X snaps to the nearest phase tick** while
  holding **Shift** during a drag, or whenever the global **"Snap to phases"** toolbar toggle is on.
  Realizes "one fixed control point per phase" without a separate mode (default = fully free 2D).
- **X-axis phases:** editable labels, add/remove, evenly spaced ticks. Curves keep their shape when
  phases change — points are stored as % of plot width, independent of phase count.
- **Curves:** start with 3 (Shift-left, Traditional, Shift-right); add/remove freely; drawn in order
  (later on top) with `fill-opacity` so overlaps blend; z-order buttons; whole-curve horizontal drag
  via the top line; label at peak (clamped inside plot).
- **Model (`src/model/`):** `CurvePoint {x,y}` (0..100),
  `Curve {label,color,notes,points,smooth, opacity}`, `Phase {label}`,
  `GraphModel {version,title?,yAxisTitle?,numericAxis,phases,curves}`. `PALETTE`, `PRESETS`,
  `cloneModel`, `parseModel` + ops (add/remove curve/point/phase, reorder, `snapPointToPhase`,
  arrow-key point nudge).
- **Y-axis:** toggles qualitative (label + arrowheads) ↔ numeric (+ gridlines at 0/25/50/75/100 +
  tick labels).
- **Legend:** below the graph, one row per curve (swatch + name + wrapped notes).
- **Editing:** inline single-click text editing for chart title, Y-axis title, phase labels, curve
  labels, notes — the editor itself is `@repo/ui`'s `createInlineTextEditor` (see `chrome-ui.md`);
  this app only maps `data-edit-field` to a writer. Keyboard `Ctrl+Z`/`Ctrl+Shift+Z`/`Ctrl+Y`,
  `Del`/`Backspace`, `Esc` (suppressed while typing). JSON-snapshot undo/redo, cap 100
  (`history.ts`).
- **URL wire format (`url-state.ts`):** versioned compact wire — phases as plain strings, points as
  `[x,y]` tuples, default-valued fields omitted — through the SHARED `#p=` envelope
  (`encodeHashPayload` / `decodeHashPayload` in `@repo/builder`: DEFLATE + base64url, with the
  pre-compression fallback). Only the payload shape is app-specific (the pyramid sends its model
  verbatim). **Async** encode/decode in both apps — always `await`. Invalid hash → warning banner +
  Schematic default.
- **Storage keys:** site-wide `model-builders:*` (theme, style, png-export, svg-export).
