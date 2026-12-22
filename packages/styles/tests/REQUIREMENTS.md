# Requirements — pkg-styles

### REQ-pkg-styles-01 — The style registry

- Seven styles are offered in this order with these ids: `classic`, `draftsman`, `contrast`, `toon`,
  `de-stijl`, `unicorn`, `bartosz`. Ids are public API — they live in shared links and stored
  preferences.
- `classic` is the default. An unknown id falls back to the default rather than throwing: a stale
  link must still open.

### REQ-pkg-styles-02 — Chrome tokens

- Every style × theme resolves the **whole** chrome token set; a missing token would paint a
  transparent or invisible control, so absence must be a type error, not a runtime surprise.
- `--font-ui` is required (each style file supplies its own stack through `withFontUi`); every other
  token has a documented base in `CHROME_BASE`.
- A style may override individual tokens for one theme (the graph's classic does) without forking
  the rest.
- The canvas column has one fixed width per app — `--canvas-column-width`, defaulting to 1240 px —
  set by each app to its drawing's width plus the card's 12 px padding and 1 px border each side. A
  window narrower than the column scrolls the canvas frame (`.layout`), never the sheet: the
  document itself does not scroll sideways.
- The root reserves no scrollbar gutter: the app header's band starts at the window's left edge and
  ends at the classic scrollbar, and the card is centred in the body, so on a scrolling window the
  gap right of the card exceeds the left by the scrollbar's width
  (`apps/shift-left-right/tests/e2e/layout.spec.ts`).

### REQ-pkg-styles-03 — THE fill rule

- Precedence, once for every builder: `colorCustom` beats a gradient, a gradient beats an explicit
  hatch, an explicit hatch beats the style's own cycle, and a style with no cycle means the stored
  colour.
- The style's cycle is positional: which hatch or gradient a shape gets depends on its index.
- Opacity clamps to the shared bounds (`0.05`–`1`) with one `shapeOpacity`, so neither app invents
  its own range.
- Hatch density clamps to `0.5`–`3` of the style's own tile; gradient direction normalises to
  `0`–`360`; stops stay within `2`–`8`, with insert/remove helpers that leave the rest of the stops
  alone.

### REQ-pkg-styles-04 — One hatch tile

- `patternTile` is the single source of a hatch's geometry — size, stroke width and dot radius — so
  the picker's chip preview and the painted shape cannot drift apart.
- Degenerate inputs stay visible: size floors at 2 and stroke at 1, so a tiny spacing or hairline
  stroke still draws something.

### REQ-pkg-styles-05 — The fill menu

- `fillOptionsFor` / `fillSelectionFor` / `fillChoiceOf` are the vocabulary the pyramid and the
  graph speak, and `PATTERN_LABELS` + `isPatternName` keep the hatch names closed. The pyramid and
  the graph read the selection value to choose the active chip and the opening tab.
- `fillChipsFor` builds every chip a tab can show, including each hatch's SVG mask, the active chip,
  the style's `defaultKind` and the hatch the style actually paints for **this** shape.
- `fillChipsFor`'s `Custom gradient` chip, stop row and angle are the shape's own stops, else the
  style gradient at the shape's index when the style is gradient-filled — an explicit hatch the
  click clears does not suppress it — else the colour seed. The angle is the shape's own
  `gradientAngle`, else the style gradient's angle at the shape's index, else the default: a
  hand-picked colour suppresses the stops, not the style's direction
  (`REQ-pkg-styles-05 fillChipsFor gradient seed`).
- `applyFillChoiceToShape` is the one transition from a choice to a shape's fields: no app gets to
  invent its own. Its `customGradient` branch keeps a shape's own stops and angle.
- `presetSwatchesFor` offers the palette a user wants to pick from, capped by `PRESET_SWATCH_LIMIT`.

### REQ-pkg-styles-06 — Colour maths

- `parseHex` and `parseColorString` read `#rrggbb`, `#rgb`, `rgb()`/`rgba()` and `hsl()`/`hsla()`
  (including the space-separated modern syntax) and reject anything else without throwing.
- Round-trips are stable: hex → rgba → hex and the hsl/rgb conversions agree at the 8-bit boundary.
- Formatting is exact and stable, because the picker shows the text it produces.

### REQ-pkg-styles-07 — Contrast claims are checkable

- `relativeLuminance`, `contrastRatio` and `channelLuminance` implement WCAG maths, so a style's
  contrast claim is a number rather than an opinion.
- `validateStyleAgainst` / `createValidator` report every failing token pair for a style × theme,
  including strict text-id mode; they return findings instead of throwing, so a validator can run
  over all styles at once.

### REQ-pkg-styles-08 — The builder-facing validator pieces live here

- `hasUnoutlinedSolidFills(outlineWidth, fillMode)` is the one fill-vs-ground gate: true only for a
  solid fill on a style that draws no ink outline.
- `standardTextPairs(palette, keys)` owns the wording of the four pairs every builder audits (title,
  its own secondary text, its hint where it has one, and text on the chip), taking the per-builder
  palette key names. `defineStyleValidator({ styles, fillList, textPairList })` binds both to the
  shared audit under the `fillList` / `textPairList` names the app's `vocabulary.ts` supplies;
  `requireStyleValidator(vocabulary, STYLES)` binds them in the app's `styles/index.ts`.

### REQ-pkg-styles-09 — One canvas vocabulary, read by role

- `CanvasTokens` holds the tokens every painter has (ground, title, ink, chip trio, hint). Each app
  extends it with its own tokens in its `styles/types.ts`, so no app declares the shared half of a
  canvas palette locally.
- Token names are unchanged, so no renderer or style table was rewritten; shared code reads the two
  roles every painter shares through `groundOf` and `inkOf`.

### REQ-pkg-styles-10 — One style factory over an app vocabulary

- `STYLE_MENU` is the seven public style ids in menu order and `isStyleId` narrows a string to one
  of them; the ids are shared because a stored `#s=` must mean the same look in every builder.
- `defineStyleVocabulary(vocabulary)` freezes the app's naming and adds no defaults;
  `createStyleFactory(vocabulary)` returns `defineStyle(seed)`, which resolves the classic treatment
  when the seed names no recipe, merges `layout` / `roles` / `stroke` over the vocabulary (the seed
  wins), takes `chrome(seed)` verbatim and spreads the seed's own `extra` slots over the result.
- `createStyleValidator(vocabulary, styles)` binds the vocabulary's `fillList` / `textPairList` to
  the shared contrast audit, and is `undefined` when the vocabulary supplies neither.
- `requireStyleValidator(vocabulary, styles)` is that audit with the wiring error made loud: a
  vocabulary that supplies no `textPairList` throws, and the message names the style ids, so an app
  that forgot the adapter fails at startup instead of silently validating nothing.

### REQ-pkg-styles-11 — One colour table per style

- `STYLE_COLORS` (`packages/styles/src/core/colors/`) is the one home for per-style colour literals:
  one module per style plus `neutrals.ts` and the `index.ts` assembly, `fills` and `canvas` per
  palette-based style, `classic` keeping `accent` / `accentBright` / `accentInk` and the shared
  `canvas` only.
- The mindsets classic palette is the app's own `classicPalette`, read through a **relative**
  `./classic-palette`; the package never carries it.
- A builder seed value-imports one of the two by name — a comment, a whole-statement `import type` /
  `export type` or an all-`type` brace clause reads no table. Detail: `agent_memory/styles.md`.

### REQ-pkg-styles-12 — The chrome sheets own the shell frame

- The frame selectors the shared chrome declares live in `packages/styles/src/chrome/base.css`,
  `color-picker.css` and `inline-editor.css`.
- A builder may override a token or add a canvas rule, but re-declaring a shared frame selector is
  how a copy re-enters. `.canvas-column` is excepted: each builder keeps its own canvas stacking
  there.

### REQ-pkg-styles-13 — The chrome directory and its list agree

- `CHROME_SHEETS` in `packages/styles/src/chrome/sheets.ts` is the one ordered list of shared chrome
  sheets.
- The `.css` files in `packages/styles/src/chrome/` are exactly the sheets `CHROME_SHEETS` names
  (order is not significant — both sides are sorted before comparison): a sheet file with no entry,
  or an entry with no file, is drift. A fourth sheet is one file plus one constant.

### REQ-pkg-styles-14 — One title size per style

- `STYLE_TITLE_SIZES` (`packages/styles/src/core/title-size.ts`) is the one home for each style's
  `roles.title.size`, in `STYLE_MENU` order, exported from the package's public entry.
- Every app's `src/vocabulary.ts` and `src/styles/<id>.ts` takes `roles.title.size` from that table
  by its style id; no numeric title-size literal remains in an app. Family and weight stay the app's
  own. Detail: `agent_memory/styles.md`.
