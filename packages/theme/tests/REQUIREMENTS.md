# Requirements → test traceability

What `@repo/theme` owns: light/dark mode as chrome — decided before the first paint, remembered per
site, never part of the model or the URL.

**Tiers.**

| Tier | Tool                    | Location   | Encodes                                                     |
| ---- | ----------------------- | ---------- | ----------------------------------------------------------- |
| —    | none here               | —          | The module is three DOM calls; a unit test would stub them. |
| GUI  | Playwright, in each app | app suites | Toggling, remembering, and never writing the hash.          |

**Why no unit tier.** Every branch of this module reads `localStorage`, `matchMedia` or
`document.documentElement.dataset`. Stubbing all three would test the stubs, not the behaviour, so
the contract is proven where it actually runs: each app's theme spec, over real browser storage and
a real media query. That is a deliberate exception to "pure logic goes to the unit tier", not an
omission.

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — The theme is chosen before the first paint

- `initTheme` runs before the app renders, so the page never flashes the wrong palette.
- The stored choice (`model-builders:theme`, site-wide) wins; an unknown or unreadable value falls
  back to `prefers-color-scheme`.
- Storage that throws (private mode) degrades to the system preference instead of breaking boot.

### REQ-02 — Toggling persists and never touches the model

- `toggleTheme` flips `data-theme` and stores the new value; a storage failure still toggles for the
  session.
- `isDarkMode` reads the applied theme (the DOM), so every consumer agrees with what is painted.
- The theme never appears in the URL hash and never changes a `#p=` payload: it is chrome, not data.

## Traceability

| REQ | Suite                                      | Representative tests                                                                      |
| --- | ------------------------------------------ | ----------------------------------------------------------------------------------------- |
| 01  | each app's `tests/e2e/theme-style.spec.ts` | `toggles light and dark` · `remembers the choice across reloads` · system-preference boot |
| 02  | each app's `tests/e2e/theme-style.spec.ts` | `never writes the theme to the hash`                                                      |
