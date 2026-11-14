# @repo/styles

Domain-free style machinery: the contract primitives, a generic registry, WCAG contrast maths and
style validation.

**Exports.** `createStyleRegistry()` / `DEFAULT_STYLE_ID`, the shared `RECIPES` (jitter, fills,
layout presets), `relativeLuminance` / `contrastRatio` / `channelLuminance`, and
`validateStyleAgainst()` for whole-style checks.

**Invariants.** Style **ids are public API**: they travel in `#s=` and in localStorage, so they are
never renamed. A registry falls back to the default for unknown ids rather than throwing, so an old
link still renders.

**One pipeline per app.** `STYLE_MENU` is the only list of style ids and their order; every builder
maps it over its own registry.
`defineStyleVocabulary({ baseLayout, classicTreatment, roles, stroke, fallback, chrome, paletteOf, fillList, textPairList })`
freezes an app's names, and `createStyleFactory(vocabulary)` returns the app's `defineStyle(seed)`:
it merges layout/roles/stroke under the seed, resolves the classic treatment when a seed names no
recipe, calls `chrome(seed)` and spreads the seed's `extra`. A seed never assembles itself.
`requireStyleValidator(vocabulary, styles)` binds the contrast audit to the same vocabulary and
throws when no `textPairList` was supplied, so an app cannot silently validate nothing.
`defineStyleRegistry(styles)` hands back the `{ STYLES, isValidStyleId, getStyle }` shape the shell
and the renderers read.

**Belongs elsewhere.** Style _data_ (palettes, typography, layout numbers) lives in each app's
`src/styles/`; no builder's colours appear here.
