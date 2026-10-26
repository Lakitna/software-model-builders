# @repo/theme

Light/dark chrome theme, persisted site-wide, applied before the first render.

**Exports.** `initTheme()`, `toggleTheme()`, `isDarkMode()`, `DEFAULT_THEME_STORAGE_KEY`.

**Invariants.** The theme is **chrome, not model data**: it lives in `model-builders:theme` and must
never appear in the URL hash. `initTheme()` runs before the first paint, or the viewer sees a flash
of the wrong colours. Storage access is guarded — private mode must not break the dialog or the
toggle.

**Belongs elsewhere.** Per-style colour tokens; those come from the app's style registry and are
written by `@repo/ui`'s style state.
