# @repo/styles

Domain-free style machinery: the contract primitives, a generic registry, WCAG contrast maths and
style validation.

**Exports.** `createStyleRegistry()` / `DEFAULT_STYLE_ID`, the shared `RECIPES` (jitter, fills,
layout presets), `relativeLuminance` / `contrastRatio` / `channelLuminance`, and
`validateStyleAgainst()` for whole-style checks.

**Invariants.** Style **ids are public API**: they travel in `#s=` and in localStorage, so they are
never renamed. A registry falls back to the default for unknown ids rather than throwing, so an old
link still renders.

**Belongs elsewhere.** Style _data_ (palettes, typography, layout numbers) lives in each app's
`src/styles/`; no builder's colours appear here.
