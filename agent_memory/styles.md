# Style system (`src/styles/`)

Index and rules: `model-builders.md`.

- **The canvas vocabulary is owned here.** `core/canvas.ts` holds `CanvasTokens` (ground, title,
  ink, chip trio, hint) and the two role accessors `groundOf` and `inkOf`. Each app's
  `styles/types.ts` extends `CanvasTokens` with its own tokens (`PyramidCanvas` keeps `separator`
  and `notes`; `PlotCanvas` the plot furniture; `MindsetsCanvas` the plane's axes and markers), so a
  renderer reads its own token directly. The shared vocabulary carries no optional app-shaped hook,
  and an optional member with no supplier must not come back. No token was renamed. The style
  validator's shared half is `defineStyleValidator({ styles, fillList, textPairList })`,
  `hasUnoutlinedSolidFills(outlineWidth, fillMode)` and `standardTextPairs(palette, keys)`, and an
  app supplies only its palette key names from its `vocabulary.ts`.
- **One vocabulary per app.** `src/vocabulary.ts` holds `BASE_LAYOUT`, the classic treatment, the
  default roles and stroke, `paletteOf`, `fillList`, `textPairList` and
  `defineStyle = createStyleFactory(vocabulary)`. `styles/<id>.ts` are pure seeds, and
  `styles/index.ts` is a `Record<StyleId, T>` fed to `STYLE_MENU.map`. Fonts come from `@repo/svg`'s
  `styleFontSpec` and `styleFontStack`. Each app's `styles/index.ts` binds its audit with
  `requireStyleValidator(vocabulary, STYLES)` (`@repo/styles`), which throws when the vocabulary
  supplies no `textPairList`; the app does not build its own validator.
- `PyramidStyle` is the contract (`types.ts`), and the registry (`index.ts`) defaults to `classic`
  and carries the shared `STYLE_MENU` ids in house order. **Ids are public API:** add a style with a
  new id and never rename one (`model-builders.md` §"Settled by the shared-package refactor"). A new
  style is one file, an import and array entry in `styles/index.ts`, a new `@fontsource`
  devDependency if it brings a typeface, a `MANIFEST` entry in
  `packages/fonts/scripts/build-font.ts`, and the regeneration step in `fonts.md`. Verify via
  `#s=<id>` (screenshots in both themes) and the `?validate-styles` console check.
- Per style: `classic` is `colorSource: 'data'` and honours stored colours so old links are
  unchanged; `draftsman` adds hatches, jitter and a double frame (Patrick Hand, IBM Plex Mono);
  `contrast` is AAA with `validate.ts` passing 7:1 and 3:1; `toon` adds jitter and bubble chips
  (Baloo 2, Comic Neue); `de-stijl` uses plates and rules (Jost); `unicorn` uses per-layer candy
  gradients and deterministic sparkles clamped to `[padding, size - padding]`.
- **Every builder ships the same seven ids in the same order** (`classic`, `draftsman`, `contrast`,
  `toon`, `de-stijl`, `unicorn`, `bartosz`), because the storage key and `#s=` are shared and a
  viewer's pick must resolve in every app. An app's own sheet supplies paper, ink and ramp (and its
  fonts); the recipe comes from `@repo/styles`. In `app-tam` a style also declares `outline` (an ink
  rule around each region). That rule is what lets `cartoon`, `de-stijl` and `unicorn` use loud
  fills, so the contrast check holds fill against ground only when `outline === 0` and the fills are
  solid.
- **The model title is one size per style across the builders (owner rule).** The sheet's title
  (`roles.title`, `data-edit-field="title"`) uses the same size in the pyramid, the graph and the
  mindsets for a given style; the graph's `styles/<id>.ts` seeds carry those sizes and are the
  reference the other two copy. Family and weight stay the app's own, as does every other role.
  Unifying a title size means editing the pyramid's and mindsets' seeds and reseeding their canvas
  baselines; the ink-top share fixes the ink top (`layout-and-export.md`), so no band moves and the
  reseed is glyphs only.
- **`bartosz`** (bartosz.nl brand) is deliberately sparse: "the brand only has 2-3 colours, lean
  into it". White ground with purple `#5A2CBC` ink and purple-only fills in light, night purple
  `#150C2E` with lilac fills in dark, and every fill at least 3:1 on its ground so
  `?validate-styles` reports zero findings. Do not reintroduce low-contrast fills as a deliberate
  exception. Pills are white or lilac chips with purple text; the accent is `#5A2CBC` in light and
  `#9f7bea` in dark with `--accent-ink #1B0E3F`; fills are flat solids, `layerOutline` is 0, and
  fonts are Montserrat 400, 600 and 700.
- **Dead-selector gate:** `pnpm deadcss` (in `verify`); the mechanism and baseline rules are
  `build.md`'s. The chrome sheets plus each app's sheet are the only CSS (the `site/*.html` inline
  `<style>` blocks are out of scope), and a chrome-sheet deletion is not covered by the canvas
  baselines, which never see the shell, so it still needs the full-viewport hash matrix.
- **The sheet is a drawing: its `svg` carries `user-select: none`.** All three builders have it, so
  a drag moves what it grabbed instead of painting a native selection over the plates and axis
  labels. The graph scopes it to `#graph-container svg.graph-svg` and keeps its `.tool-check`
  `user-select: none` as well (that one is the WCAG 2.5.8 pointer-target rule, not this one). The
  rule is scoped to the `svg`, never the container, because the inline editor is a sibling of the
  svg and its text must stay selectable. Do not fix this with `preventDefault()` on `pointerdown`,
  which disables the compatibility mouse events the click path and the inline editor rely on.
- **The shared chrome is three sheets, in this order:** `packages/styles/src/chrome/base.css`,
  `color-picker.css` and `inline-editor.css`. What each owns is `chrome-ui.md`'s §Shell frame. The
  list has one home, `CHROME_SHEETS` in `packages/styles/src/chrome/sheets.ts` (a self-contained
  module exported as `@repo/styles/chrome-sheets`, loadable by a Node config loader), and every code
  consumer derives from it. Two ties keep the hand-written copies honest: `shell-drift.test.ts` pins
  the directory's `.css` stems to `CHROME_SHEETS`, and `packages/ui/tests/unit/e2e-chrome.test.ts`
  pins each harness page's chrome `<link>` set and order to it, so a fourth sheet cannot be copied
  but unlinked. `defineWebBuild`'s `chromeStyles` is an ordered array: `tokens.css` first, then
  those three, then the app's own sheet.
- **`STYLE_COLORS` is the one home for per-style colour literals**
  (`packages/styles/src/core/colors/`). **One module per style** (`bartosz.ts`, `classic.ts`,
  `contrast.ts`, `de-stijl.ts`, `draftsman.ts`, `toon.ts`, `unicorn.ts`) plus `neutrals.ts` (`WHITE`
  and `BLACK`) and `index.ts`, which assembles `STYLE_COLORS`. Add or change a style's colours in
  its own file; do not put literals back in the barrel. There are two tables per palette-based
  style: `fills` (light and dark fill arrays plus draftsman pencils) and `canvas` (light and dark
  canvas token map). Both builders read the same `canvas` table: the pyramid uses the page tokens
  (`background`, `separator`, `notes`, `chip*`, `title`, `ink`, `hint`), the graph the plot tokens
  (`axis`, `grid`, `phase*`, `event*`, `tick*`, `curve*`, `legend*`); extra keys are inert on the
  other side. A builder writes `canvas: STYLE_COLORS.<id>.canvas` or, when a value differs per
  surface, spreads the table and overrides only that key
  (`light: { ...STYLE_COLORS.toon.canvas.light, hint: '#b3a88f' }`). Only `hint` differs.
  **`classic` follows the same rule:** one `canvas` table serves the pyramid and the graph, built
  from the pyramid's near-black ink on the white and `#1e232b` ground with the graph's plot tokens
  derived from that ink. Its `accent`, `accentBright` and `accentInk` are the graph's chrome
  overrides; it has no `fills` because both paint `classic` from their stored model `PALETTE`
  (`colorSource: 'data'`). Text pairs on both grounds: notes, title, chipText, tickLabel and
  legendMuted are at least 7.1:1, and `hint` is 5.43 light and 7.44 dark. Grid lines and the chip
  plate stay decorative at 1.20 (`#2a313c` on `#1e232b`), the pyramid's own shipped pairing. The
  mindsets app has no canvas block of its own: its `styles/<id>.ts` seeds alias the same tables
  (`paper`, `ink`, `text`, `chip` and `muted` from `canvas`, `regions` from `fills`, the first five
  entries), keeping a literal only where that surface differs. **No app-named key lives in
  `STYLE_COLORS` (owner rule):** the mindsets classic palette (its warm `ink`, `muted` and `danger`
  pairs, chrome `accent` and five-field `regions` ramp) is the app's own `classicPalette` in
  `apps/test-automation-mindsets/src/styles/classic-palette.ts`, read by `styles/classic.ts`;
  `STYLE_COLORS.classic` keeps only `accent`, `accentBright`, `accentInk` and the shared `canvas`.
  `packages/styles/tests/unit/style-colors.test.ts` fails if a builder re-types a fill array or a
  `background:` literal, or if a tam seed does not value-import the table by name (`STYLE_COLORS`
  from `@repo/styles`, or `classicPalette` from a relative `./classic-palette`). A comment naming
  either reads no table, and neither does an `import type` or `export type`, or an all-`type` brace
  clause. The provenance gate is per statement and stays that way (wontfix): no seed can occupy the
  shapes that would slip past it, and a seed that reads no table reddens the two literal scans
  first. Do not re-file it as a hardening ticket.
- **One registry, one assembly.** Every app's `styles/index.ts` is
  `defineStyleRegistry<TStyle>([...styles], fallbackId)` returning
  `{ STYLES, isValidStyleId, getStyle }` (tam passes `classic` as the fallback; its extra
  `regionColor` accessor stays local). A registry's members are function properties, not methods,
  because destructuring a method trips `@typescript-eslint/unbound-method`.
  `assembleStyle({ id, name, roles, fonts, fallback, canvas, treatment, stroke, layout, chrome, sparkles })`
  builds the `BaseStyle` half.
- **Seeds override only what differs.** The factory layers each seed's `layout` over the
  vocabulary's `baseLayout`, which holds classic's exact values. A seed names its own `id` (a
  `StyleId`, so the `CHROME_BASE` lookup needs no assertion) and only the `Partial<layout>` that
  differs. **Transcribe every differing layout number:** the graph's other six styles all use
  `titleSpace: 44` and `phaseLabelGap: 32` (classic 40 and 30), and a missing override shortens the
  sheet by 2 to 6 px. The canvas baselines are the only guard on a lost override.
- **One factory, one menu.** `@repo/styles` exports `STYLE_MENU`, `StyleId` and `isStyleId`
  (`core/style-menu.ts`; `DEFAULT_STYLE_ID` is typed against it) and `defineStyleVocabulary`,
  `createStyleFactory` and `createStyleValidator`, plus `Styled`, `StyleSeed` and `StyleVocabulary`
  (`core/style-factory.ts`). A vocabulary freezes the app's names and merges `layout`, `roles` and
  `stroke` under a seed, resolves the classic treatment when a seed names no recipe, calls
  `chrome(seed)` verbatim and spreads the seed's `extra`. One public `createStyleValidator` lives in
  `core/style-factory.ts` and is the vocabulary-bound one the apps call; the options-shaped function
  it wraps is `createValidator` in `core/validate.ts`, called by `defineStyleValidator` and reached
  by its own test. Both are exported from the package entry point; nothing deep-imports. Never
  import `Styled` or `StyleSeed` from an app without the five type arguments in `TCanvas`,
  `TStroke`, `TLayout`, `TRoles`, `TExtra` order. Font resolution lives in `@repo/svg`
  (`styleFontSpec` and `styleFontStack`, generic over the role map) because `styles` must not import
  `svg`; an interface is not assignable to `Record<string, FontRole>`, hence the
  `TRoles extends Record<keyof TRoles, FontRole>` constraint.
- **The delivered style shape is `model-builders.md`'s §"Settled by the shared-package refactor".**
  The app-specific halves are that canvas types live in the apps, not in `@repo/styles` (which keeps
  only `CanvasTokens`, `groundOf` and `inkOf`), and that the scaffold follows the same shape with
  one `classic` seed and no `styles/` directory yet, its `style.ts` keeping a
  `Partial<Record<StyleId, …>>` in `STYLE_MENU` order, so adding styles is data, not wiring.
- **A region label paints its words and its icon from one legible pair.** The words are `chipText`
  on the `chip` ground. Every grounded style (`chip`, `plate`, `bubble`) seats the icon on a
  chip-coloured disc (`iconSeat` in `apps/test-automation-mindsets/src/render/labels.ts`) and paints
  it in the words' colour, so the seat, not `regionLabel`, makes the icon legible. `plain-halo`
  (draftsman) keeps the icon on the plane in `regionLabel`, and its regions are hatched pencil
  strokes, not a solid ramp fill. `chipText` on `chip` must be at least 4.5:1 over every style and
  theme (`tests/unit/style.test.ts`), never judged by eye. Each
  `STYLE_COLORS.<id>.canvas.<theme>.chipText` is that style's intended label colour, so read it
  rather than inventing one. The dark half is where this fails: a dark `chipText` equal to a plane
  colour reads invisible on the chip. Moving `ink` does not fix the words; in a grounded style it
  only repaints the seated icon, and `mindsetsCanvas` derives `regionLabel` from it for the unseated
  glyphs. The avoid label opts out of the seat with `seat: false`, because `avoid` on the chip
  misses 3:1 in four dark styles, so `appendAvoidLabels` takes its words from `avoidTextColor` and
  the hatch plus the unseated glyph mark the zone. `tests/e2e/icons.spec.ts` pins the grounded
  branch on de-stijl dark (`contrastRatio(stroke, seatFill) >= 4.5`); `classic`'s case is vacuous
  there because both tokens are `ink`.
- **A boxed label's edge is the palette's `chipStroke`, fed to the plate branch as `colors.ink`.**
  `drawLabel` (`packages/svg/src/label.ts`) strokes a box with `chipStroke` only for `mode: 'chip'`;
  every other boxed treatment (`plate` for de-stijl, `bubble` for toon and unicorn) strokes with
  `colors.ink`. So `MindsetsPalette.chipStroke` (default `ink`) feeds `mindsetsCanvas`'s
  `chipStroke` token, and `appendIconLabel` passes it as `colors.ink` for `mode: 'plate'` only.
  Never change the shared helper, which the pyramid and the graph would follow. A style that
  overrides `ink` for the plane must seed `chipStroke` too, or the edge inherits the override (for
  example bartosz dark's plane ink `#c9b3f5` is 1.87:1 on the white pill, so its seed names the
  table's own `canvas.dark.chipStroke` `#9f7bea`, 3.23:1). `chipStroke` on `chip` must be at least
  3:1 for every `chip` and `plate` style in both themes. A change that moves a dark style baseline
  owns that reseed itself.
- **`src/styles/` holds seeds plus `types.ts` and `index.ts`, nothing else.** The validator is
  shared in `packages/styles/src/core/validate.ts`, reached through `requireStyleValidator` from
  `styles/index.ts`. The one extra `.ts` beside seeds and those two files is the mindsets'
  `classic-palette.ts`, which `styles/classic.ts` value-imports.
  `packages/styles/tests/unit/style-colors.test.ts`'s `seedFiles` comment names exactly this set.
