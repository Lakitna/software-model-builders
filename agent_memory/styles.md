# Style system (`src/styles/`)

Index and rules: `model-builders.md`.

- **The canvas vocabulary is owned here (2026-11-08; trimmed 2026-11-10, chunk 3).**
  `core/canvas.ts` holds `CanvasTokens` (ground, title, ink, chip trio, hint) and the two role
  accessors `groundOf` / `inkOf`. Each app's `styles/types.ts` **extends** `CanvasTokens` with its
  own tokens (`PyramidCanvas` keeps `separator`/`notes`; `PlotCanvas` the plot furniture;
  `MindsetsCanvas` the plane's axes/markers) — a renderer reads its own token directly. The shared
  vocabulary carries no optional app-shaped hook, and an optional member with no supplier must not
  come back. **No token was renamed.** The style validator's shared half is
  `defineStyleValidator({ styles, fillList, textPairList })`,
  `hasUnoutlinedSolidFills(outlineWidth, fillMode)` and `standardTextPairs(palette, keys)`; an app
  supplies only its palette key names, from its `vocabulary.ts`.
- **One vocabulary per app (chunk 3, 2026-11-10).** `src/vocabulary.ts` holds `BASE_LAYOUT`, the
  classic treatment, the default roles/stroke, `paletteOf`, `fillList`/`textPairList` and
  `defineStyle = createStyleFactory(vocabulary)`; `styles/<id>.ts` are pure seeds and
  `styles/index.ts` is a `Record<StyleId, T>` fed to `STYLE_MENU.map`. Fonts come from `@repo/svg`'s
  `styleFontSpec` / `styleFontStack`. Each app's `styles/index.ts` binds its audit with
  `requireStyleValidator(vocabulary, STYLES)` (`@repo/styles`), which throws when the vocabulary
  supplies no `textPairList` — the app does not build its own validator.
- `PyramidStyle` contract (`types.ts`) + registry (`index.ts`, default `classic`), carrying the
  shared `STYLE_MENU` ids in house order (see below). **Ids are public API** — add a style with a
  new id; never rename one (decision: `model-builders.md`, "Public identifiers never change").
- New style = one file + an import and array entry in `styles/index.ts` + (if a new typeface) an
  `@fontsource` devDep + a `MANIFEST` entry in `packages/fonts/scripts/build-font.ts` + the
  regeneration step in `fonts.md`. Verify via `#s=<id>` (screenshots in both themes) and the
  `?validate-styles` console check.
- Per style: classic is `colorSource: 'data'` (honours stored colours, so old links are unchanged);
  draftsman = hatches + jitter + double frame (Patrick Hand / IBM Plex Mono); contrast = AAA with
  `validate.ts` passing 7:1/3:1; toon = jitter + bubble chips (Baloo 2 / Comic Neue); de-stijl =
  plates and rules (Jost); unicorn = per-layer candy gradients + deterministic sparkles clamped to
  `[padding, size - padding]`.
- **Every builder ships the same seven ids in the same order** — classic, draftsman, contrast, toon,
  de-stijl, unicorn, bartosz — because the storage key and `#s=` are shared, so a viewer's pick must
  resolve in every app. An app's own sheet supplies paper/ink/ramp (and its fonts); the recipe comes
  from `@repo/styles`. In `app-tam` a style also declares `outline` (an ink rule around each
  region): that rule is what lets cartoon, De Stijl and unicorn use loud fills, so the contrast
  check holds fill-vs-ground only when `outline === 0` and the fills are solid.
- **The model title is one size per style across the builders (owner, 2026-11-28).** The sheet's
  title (`roles.title`, `data-edit-field="title"`) uses the same size in the pyramid, the graph and
  the mindsets for a given style; the graph's `styles/<id>.ts` seeds carry those sizes and are the
  reference the other two copy. Family and weight stay the app's own — they are the style's identity
  — and so does every other role. Unifying a title size means editing the pyramid's and mindsets'
  seeds and reseeding their canvas baselines; no layout band (`titleSpace`) moves with it. A size
  change moves the baseline but not the gap above the glyphs, because the ink-top share
  (`titleInkTop` per style in the pyramid and graph, `TITLE_INK_TOP` in the mindsets) fixes the ink
  top; no band moves, so the reseed is glyphs only.
- **bartosz** (bartosz.nl brand) is deliberately SPARSE — "the brand only has 2-3 colours, lean into
  it": white ground with purple `#5A2CBC` ink and purple-only fills in light, night purple `#150C2E`
  with lilac fills in dark, every fill ≥3:1 on its ground (so `?validate-styles` reports zero
  findings — do not reintroduce low-contrast fills as a "deliberate exception"). Pills are
  white/lilac chips + purple text, accent `#5A2CBC` light / `#9f7bea` dark with
  `--accent-ink #1B0E3F`, flat solid fills, `layerOutline 0`, Montserrat 400/600/700.
- **Dead-selector gate:** `pnpm deadcss` (in `verify`). Mechanism and baseline rules live in
  `build.md`; what matters here is that the chrome sheets plus each app's sheet are the only CSS
  (the `site/*.html` inline `<style>` blocks are out of scope) and that a **chrome-sheet deletion is
  not covered by the canvas baselines** — they never see the shell, so a chrome deletion still needs
  the full-viewport hash matrix.
- **The sheet is a drawing: its `svg` carries `user-select: none` (2026-11-16).** The pyramid has
  had it from the start, the mindsets sheet matches it, and so does the Shift graph — a drag moves
  what it grabbed instead of painting a native selection over the plates and axis labels. The graph
  scopes it to `#graph-container svg.graph-svg` and keeps its `.tool-check` `user-select: none` as
  well (that one is the WCAG 2.5.8 pointer-target rule, not this one). The rule is scoped to the
  `svg`, never the container: the inline editor is a sibling of the svg and its text must stay
  selectable. Do not fix this with `preventDefault()` on `pointerdown` — that disables the
  compatibility mouse events the click path and the inline editor rely on.
- **The shared chrome is three sheets, in this order:** `packages/styles/src/chrome/base.css`,
  `color-picker.css` and `inline-editor.css`; what each one owns is `chrome-ui.md`'s "Shell frame is
  fully shared". The list has one home, `CHROME_SHEETS` in `packages/styles/src/chrome/sheets.ts` (a
  self-contained module exported as `@repo/styles/chrome-sheets`, loadable by a Node config loader;
  `monorepo.md`), and the code consumers derive from it: each app's `tsdown.config.ts` and the
  scaffold template build `chromeStyles`, `packages/ui/tsdown.config.ts` maps it to its harness
  copies, and `tools/build/src/audit-css.ts` globs the directory for its own set (real files, not
  the constant, since the audit has no package dependency edge). Two ties keep the hand-written
  copies honest: `shell-drift.test.ts` pins the directory's `.css` stems to `CHROME_SHEETS`
  (`REQ-pkg-styles-13`), and `packages/ui/tests/unit/e2e-chrome.test.ts` pins each harness page's
  chrome `<link>` set and order to it (`REQ-pkg-ui-16`) — the five pages are not generated, so a
  fourth sheet cannot be copied-but-unlinked. `defineWebBuild`'s `chromeStyles` is an ordered array
  — `tokens.css` first, then those three, then the app's own sheet. `tools/build/dist/audit-css.js`
  lists every shared and app sheet, `tools/build/audit-css-declarations.json` keys entries by
  sheet + selector, and the `@repo/ui` harness copies the three so its pages can link them.
- **`STYLE_COLORS` is the one home for per-style colour literals**
  (`packages/styles/src/core/colors/`). **One module per style** (`bartosz.ts`, `classic.ts`,
  `contrast.ts`, `de-stijl.ts`, `draftsman.ts`, `toon.ts`, `unicorn.ts`) plus `neutrals.ts`
  (`WHITE`/`BLACK`) and `index.ts`, which assembles `STYLE_COLORS`. Add or change a style's colours
  in its own file — do not put literals back in the barrel. Two tables per palette-based style:
  `fills` (light/dark fill arrays + draftsman pencils) and `canvas` (light/dark canvas token map).
  Both builders read the same `canvas` table — the pyramid uses the page tokens (`background`,
  `separator`, `notes`, `chip*`, `title`, `ink`, `hint`), the graph the plot tokens (`axis`, `grid`,
  `phase*`, `event*`, `tick*`, `curve*`, `legend*`); the extra keys are inert on the other side. A
  builder writes `canvas: STYLE_COLORS.<id>.canvas` or, when a value differs per surface, spreads
  the table and overrides only that key
  (`light: { ...STYLE_COLORS.toon.canvas.light, hint: '#b3a88f' }`). Only `hint` differs.
  **`classic` follows the same rule:** one `canvas` table serves the pyramid and the graph, built
  from the pyramid's near-black ink on the white / `#1e232b` ground with the graph's plot tokens
  derived from that ink. Its `accent`/`accentBright`/`accentInk` are the graph's chrome overrides;
  it has no `fills` because both paint `classic` from their stored model `PALETTE`
  (`colorSource: 'data'`). Text pairs on both grounds: notes/title/chipText/tickLabel/legendMuted ≥
  7.1:1, `hint` 5.43 light / 7.44 dark. Grid lines and the chip plate stay decorative at 1.20
  (`#2a313c` on `#1e232b`) — the pyramid's own shipped pairing. The mindsets app (`app-tam`) has no
  canvas block of its own: its `styles/<id>.ts` seeds alias the same tables
  (`paper`/`ink`/`text`/`chip`/`muted` from `canvas`, `regions` from `fills` — the first five
  entries, since the mindsets are five), keeping a literal only where that surface differs. **No
  app-named key lives in `STYLE_COLORS` (owner, 2026-11-16):** the mindsets classic palette — its
  warm `ink`, `muted`/`danger` pairs, chrome `accent` and five-field `regions` ramp — is the app's
  own `classicPalette` in `apps/test-automation-mindsets/src/styles/classic-palette.ts`, read by
  `styles/classic.ts`; `STYLE_COLORS.classic` keeps only `accent`, `accentBright`, `accentInk` and
  the shared `canvas`. Guarded by `packages/styles/tests/unit/style-colors.test.ts`, which fails if
  a builder re-types a fill array or a `background:` literal, or if a tam seed does not
  **value-import** the table by name — `STYLE_COLORS` from `@repo/styles`, or `classicPalette` from
  a **relative** `./classic-palette` (`moduleImports` keeps each statement's specifier, `typeOnly`
  flag and bindings). A comment naming either reads no table, and neither does a whole-statement
  `import type` / `export type` or an all-`type` brace clause. **The provenance gate is per
  statement and stays that way** (wontfix, 2026-11-16): a `type`-marked binding inside a mixed brace
  clause and an `export … from` re-export would satisfy it, but no seed can occupy either shape — no
  seed imports a second value from `@repo/styles`, only `styles/index.ts` writes a mixed clause or a
  re-export — and a seed that reads no table and types its own colours reddens the two literal scans
  first. Do not re-file it as a hardening ticket.
- **One registry, one assembly.** Every app's `styles/index.ts` is
  `defineStyleRegistry<TStyle>([...styles], fallbackId)` -> `{ STYLES, isValidStyleId, getStyle }`
  (tam passes `classic` as the fallback; its extra `regionColor` accessor stays local). A registry's
  members are **function properties**, not methods: destructuring a method trips
  `@typescript-eslint/unbound-method`.
  `assembleStyle({ id, name, roles, fonts, fallback, canvas, treatment, stroke, layout, chrome, sparkles })`
  builds the `BaseStyle` half.
- **Seeds override only what differs.** The factory layers each seed's `layout` over the
  vocabulary's `baseLayout` — **classic's exact values**. A seed names its own `id` (a `StyleId`, so
  the `CHROME_BASE` lookup needs no assertion) and only the `Partial<layout>` that differs.
  **Transcribe every differing layout number**: the graph's other six styles all use
  `titleSpace: 44` and `phaseLabelGap: 32` (classic: 40 / 30), and a missing override shortens the
  sheet by 2–6 px. The canvas baselines are the only guard on a lost override.

- **One factory, one menu.** `@repo/styles` exports `STYLE_MENU` / `StyleId` / `isStyleId`
  (`core/style-menu.ts`; `DEFAULT_STYLE_ID` is typed against it) and `defineStyleVocabulary` /
  `createStyleFactory` / `createStyleValidator` plus `Styled` / `StyleSeed` / `StyleVocabulary`
  (`core/style-factory.ts`). A vocabulary freezes the app's names and merges
  `layout`/`roles`/`stroke` under a seed, resolves the classic treatment when a seed names no
  recipe, calls `chrome(seed)` verbatim and spreads the seed's `extra`. One public
  `createStyleValidator` lives in `core/style-factory.ts` and is the vocabulary-bound one (what the
  apps call); the options-shaped function it wraps is `createValidator` in `core/validate.ts`,
  called by `defineStyleValidator` and reached by its own test. Both are exported from the package
  entry point; nothing deep-imports. Never import `Styled`/`StyleSeed` from an app without the five
  type arguments in `<TCanvas, TStroke, TLayout, TRoles, TExtra>` order. Font resolution lives in
  `@repo/svg` (`styleFontSpec` / `styleFontStack`, generic over the role map) because `styles` must
  not import `svg`; an interface is not assignable to `Record<string, FontRole>`, hence the
  `TRoles extends Record<keyof TRoles, FontRole>` constraint.
- **The delivered style shape is `model-builders.md`'s "delivered shape".** The app-specific halves
  are: **canvas types live in the apps**, not in `@repo/styles` (which keeps only `CanvasTokens` +
  `groundOf`/`inkOf`); and the scaffold follows the same shape with one `classic` seed and no
  `styles/` directory yet — its `style.ts` keeps a `Partial<Record<StyleId, …>>` in `STYLE_MENU`
  order, so adding styles is data, not wiring.
- **A region label is two tokens, and they are not interchangeable (mindsets).** The words are
  `chipText` painted on the `chip` ground; the icon beside them is `regionLabel`, which
  `mindsetsCanvas` derives from the seed's `ink` and draws on the plane, outside the chip. So a
  palette cannot fix label legibility by moving `ink` — that repaints the icon over the region fill.
  A seed that needs a label colour of its own states it as its own chip-text slot (default: `ink`),
  and the invariant is asserted over the palettes (4.5:1 of `chipText` on `chip`, both themes, every
  style), never eyeballed (`REQ-app-tam-22`, `tests/unit/style.test.ts`). Each
  `STYLE_COLORS.<id>.canvas.<theme>.chipText` is the intended label colour for that style — read it
  rather than inventing one. The dark half is where this fails: de-stijl, unicorn and bartosz
  shipped a dark `chipText` equal to a plane colour (cream separator / bright pink / lilac) and read
  invisible on the cream chip until each seed named its own `chipText` from that table.
- **A boxed label's edge is the palette's `chipStroke`, fed to the plate branch as `colors.ink`
  (2026-11-14; seeded token 2026-11-16).** `drawLabel` (`packages/svg/src/label.ts`) strokes a box
  with `chipStroke` only for `mode: 'chip'`; every other boxed treatment (`plate` — de-stijl,
  `bubble` — toon and unicorn) strokes with `colors.ink`. So `MindsetsPalette.chipStroke` (default
  `ink`) feeds `mindsetsCanvas`'s `chipStroke` token, and `appendIconLabel` passes it as
  `colors.ink` for `mode: 'plate'` only — never change the shared helper, which the pyramid and the
  graph would follow. A style that overrides `ink` for the plane must therefore seed `chipStroke`
  too, or the edge inherits the override: bartosz dark's plane ink is `#c9b3f5` (1.87:1 on the white
  pill), so its seed names the table's own `canvas.dark.chipStroke` (`#9f7bea`, 3.23:1), and
  de-stijl dark's plate edge is the table's black on the cream `#f4f1e8` plate (16.7:1). Light is
  pixel-identical in both because `canvas.light.chipStroke === canvas.light.ink` (`#5a2cbc` /
  `#111111`). `REQ-app-tam-23` asserts ≥ 3:1 of `chipStroke` on `chip` for every `chip` and `plate`
  style in both themes. A change that moves a dark style baseline owns that reseed itself.
- **`src/styles/` holds seeds plus `types.ts` and `index.ts` — nothing else (2026-11-26).** The
  validator is shared, in `packages/styles/src/core/validate.ts`, reached through
  `requireStyleValidator` from `styles/index.ts`. The one extra `.ts` beside seeds and those two
  files is the mindsets' `classic-palette.ts`, which `styles/classic.ts` value-imports.
  `packages/styles/tests/unit/style-colors.test.ts`'s `seedFiles` comment names exactly this set.
- **A region icon is seated on the label's ground, so one palette token is enough (2026-11-28).**
  `iconSeat` (`apps/test-automation-mindsets/src/render/labels.ts`) returns `undefined` only for
  `plain-halo`; every grounded style (`chip`, `plate`, `bubble`) draws a chip-coloured disc edged
  like the label box and paints the icon in the label text colour. `REQ-app-tam-22` asserts that
  `chipText`-on-`chip` pair ≥ 4.5:1 over every style × theme, so the grounded styles no longer
  depend on `regionLabel` for the icon. `plain-halo` (draftsman) keeps the icon on the plane in
  `regionLabel`; its regions are hatched pencil strokes over paper, not a solid ramp fill, so the
  2026-11-14 "icon on the fill" measurement does not describe that painted pair. The old
  per-fill-colour-or-casing decision applied to the six grounded styles and is settled by the seat;
  a change to the draftsman icon is a new visual decision, not a reopen of this one.
- **`shapeOpacity` clamps, so the package is the last line of defence (2026-12-01).** `shapeOpacity`
  in `packages/styles/src/core/fills.ts` routes `shape.opacity ?? fallback` through `clampOpacity`,
  so a stored or foreign opacity paints within `0.05`–`1` and a non-finite one takes the builder's
  default. `packages/styles/tests/unit/fills.test.ts`'s `RISK-pkg-styles-01 shapeOpacity` case is
  red if the function trusts the stored value again — `opacity: 0` returned `0`, `opacity: 5`
  returned `5` — and the fallback case must stay green beside it.
