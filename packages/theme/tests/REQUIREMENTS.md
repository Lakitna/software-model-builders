# Requirements — pkg-theme

### REQ-pkg-theme-01 — The theme is chosen before the first paint

- `initTheme` runs before the app renders, so the page never flashes the wrong palette.
- The stored choice (`model-builders:theme`, site-wide) wins; an unknown or unreadable value falls
  back to `prefers-color-scheme`.
- Storage that throws (private mode) degrades to the system preference instead of breaking boot.

### REQ-pkg-theme-02 — Toggling persists and never touches the model

- `toggleTheme` flips `data-theme` and stores the new value; a storage failure still toggles for the
  session.
- `isDarkMode` reads the applied theme (the DOM), so every consumer agrees with what is painted.
- The theme never appears in the URL hash and never changes a `#p=` payload: it is chrome, not data.
