# Requirements → test traceability

What `@repo/styles` owns: the style registry and its chrome tokens, THE fill rule both builders
share, the fill menu's vocabulary and chips, the colour maths, and the stylesheet the chrome is
painted with (`chrome.css`). The two apps must handle colour and fill identically — this package is
where that "identically" is written down.

**Tiers.**

| Tier | Tool                    | Location      | Encodes                                                       |
| ---- | ----------------------- | ------------- | ------------------------------------------------------------- |
| Unit | vitest (`node`)         | `tests/unit/` | Every rule below, as pure data in / data out.                 |
| GUI  | Playwright, in each app | app suites    | That a style paints what these tokens say (visual baselines). |

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — The style registry

- Seven styles are offered in this order with these ids: `classic`, `draftsman`, `contrast`, `toon`,
  `de-stijl`, `unicorn`, `bartosz`. Ids are public API — they live in shared links and stored
  preferences.
- `classic` is the default. An unknown id falls back to the default rather than throwing: a stale
  link must still open.

### REQ-02 — Chrome tokens

- Every style × theme resolves the **whole** chrome token set; a missing token would paint a
  transparent or invisible control, so absence must be a type error, not a runtime surprise.
- `--font-ui` is required (each style file supplies its own stack through `withFontUi`); every other
  token has a documented base in `CHROME_BASE`.
- A style may override individual tokens for one theme (the graph's classic does) without forking
  the rest.

### REQ-03 — THE fill rule

- Precedence, once for both builders: `colorCustom` beats a gradient, a gradient beats an explicit
  hatch, an explicit hatch beats the style's own cycle, and a style with no cycle means the stored
  colour.
- The style's cycle is positional: which hatch or gradient a shape gets depends on its index.
- Opacity clamps to the shared bounds (`0.05`–`1`) with one `shapeOpacity`, so neither app invents
  its own range.
- Hatch density clamps to `0.5`–`3` of the style's own tile; gradient direction normalises to
  `0`–`360`; stops stay within `2`–`8`, with insert/remove helpers that leave the rest of the stops
  alone.

### REQ-04 — One hatch tile

- `patternTile` is the single source of a hatch's geometry — size, stroke width and dot radius — so
  the picker's chip preview and the painted shape cannot drift apart.
- Degenerate inputs stay visible: size floors at 2 and stroke at 1, so a tiny spacing or hairline
  stroke still draws something.

### REQ-05 — The fill menu

- `fillOptionsFor` / `fillSelectionFor` / `fillChoiceOf` are the vocabulary both apps speak, and
  `PATTERN_LABELS` + `isPatternName` keep the hatch names closed.
- `fillChipsFor` builds every chip a tab can show, including each hatch's SVG mask, the active chip,
  the style's `defaultKind` and the hatch the style actually paints for **this** shape.
- `applyFillChoiceToShape` is the one transition from a choice to a shape's fields: no app gets to
  invent its own.
- `presetSwatchesFor` offers the palette a user wants to pick from, capped by `PRESET_SWATCH_LIMIT`.

### REQ-06 — Colour maths

- `parseHex` and `parseColorString` read `#rrggbb`, `#rgb`, `rgb()`/`rgba()` and `hsl()`/`hsla()`
  (including the space-separated modern syntax) and reject anything else without throwing.
- Round-trips are stable: hex → rgba → hex and the hsl/rgb conversions agree at the 8-bit boundary.
- Formatting is exact and stable, because the picker shows the text it produces.

### REQ-07 — Contrast claims are checkable

- `relativeLuminance`, `contrastRatio` and `channelLuminance` implement WCAG maths, so a style's
  contrast claim is a number rather than an opinion.
- `validateStyleAgainst` / `createStyleValidator` report every failing token pair for a style ×
  theme, including strict text-id mode; they return findings instead of throwing, so a validator can
  run over all styles at once.

## Traceability

| REQ | Suite                             | Representative tests                                                                                                                                                    |
| --- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | `tests/unit/registry.test.ts`     | `style registry` → order, ids, default and unknown-id fallback                                                                                                          |
| 02  | `tests/unit/registry.test.ts`     | every style resolves every token · `--font-ui` per style                                                                                                                |
| 03  | `tests/unit/fills.test.ts`        | `patternForShape` · `gradientForShape` · `fillForShape` · `shapeOpacity` · `clampPatternScale` · `normalizeGradientAngle` · `insertGradientStop` · `removeGradientStop` |
| 04  | `tests/unit/fills.test.ts`        | `patternTile` → floors and dot radius                                                                                                                                   |
| 05  | `tests/unit/fill-options.test.ts` | `presetSwatchesFor` · `fillChipsFor hatch masks` · `applyFillChoiceToShape`                                                                                             |
| 06  | `tests/unit/color.test.ts`        | `parseHex` · `parseColorString` · `fraction channels` · `round trips` · `formatting`                                                                                    |
| 07  | `tests/unit/contrast.test.ts`     | `contrast maths`                                                                                                                                                        |
| 07  | `tests/unit/validate.test.ts`     | `validateStyleAgainst` · `createStyleValidator`                                                                                                                         |

`chrome.css` itself is asserted where it is painted: each app's visual baselines and accessibility
specs. It is deliberately not unit-tested.
