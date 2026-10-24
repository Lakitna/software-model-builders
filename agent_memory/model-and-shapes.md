# Model, URL state & shapes

Index and rules: `model-builders.md`.

## Model & URL state

- `layers[]` (index 0 = TOP, 1..20) + `widths[]` (length layers+1, 0..100, positional silhouette;
  one entry per horizontal edge). Trapezoids between edges — not always a triangle, intentional.
- No `defaultPyramid()` anymore — boot default is `PRESETS[2]` ("Better pyramid", the user's 5-layer
  one); presets reference `PALETTE[i]` at load time so palette swaps propagate.
- Pyramid state = base64url JSON in URL hash `#p=`. Style = `#s=` param (omitted for classic) +
  localStorage `model-builders:style`; precedence URL > stored > default; URL style never overwrites
  the stored preference. Theme key: `model-builders:theme`.
- Invalid hash → notice message + default pyramid (INVALID_HASH_MESSAGE in index.ts).

## Shapes ('Apply shape…' select)

- `applyShape` just samples `shapeProfile(shape, edge/layers)` into `widths[]` — pure data, sides
  stay straight segments. New shape = SHAPES entry + SHAPE_LABELS + shapeProfile case ONLY.
- Lesson: the owner added profile after I over-designed it (model `curve` field + Bezier sampling —
  rejected as "spinning wheels"). If a feature fits an existing extension point, just add the case.

## Naming rules (learned the hard way)

- **Option properties carry the short name; bindings keep the `is` prefix.** The shared
  render/export APIs take `dark`, `transparent`, `includeLegend`. A boolean _variable or parameter_
  may not be named `dark` — `unicorn/consistent-boolean-name` rejects it — so the house pattern is
  `const isDark = isDarkMode()` feeding `{ dark: isDark }`. Renaming bindings to `dark` fails lint,
  not types.
- One name per concept: `fontSpec(style, role)` is the canvas font shorthand in both apps and in
  `@repo/svg`; `fontStack(...)` is the CSS family list — a different function, not a duplicate.
  `round2` is the only rounding helper; there is no bare `round` alias.
