# Risks — theme (`theme`)

Theme boot, persistence and the DOM read every consumer trusts. The toggle control is in `@repo/ui`;
the storage key and the applied theme live here.

Medium+ totals: 5 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                | Tier   | Kind    | Status |
| ------------------- | ------ | ------- | ------ |
| `RISK-pkg-theme-01` | high   | storage | tested |
| `RISK-pkg-theme-02` | medium | storage | tested |
| `RISK-pkg-theme-03` | medium | storage | tested |
| `RISK-pkg-theme-04` | high   | storage | tested |
| `RISK-pkg-theme-05` | medium | storage | tested |

### RISK-pkg-theme-01 — Storage that throws breaks boot

| Field        | Value                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                               |
| Failure      | `initTheme` lets a `localStorage.getItem` failure escape, so private mode or disabled storage leaves the page without a theme and boot throws before the first paint. |
| Impact       | 5 (Severe): the whole builder does not open; there is no repair path inside the page.                                                                                 |
| Likelihood   | 2 (Unlikely): needs private mode or storage denied by policy.                                                                                                         |
| Tier         | high                                                                                                                                                                  |
| Requirements | `REQ-pkg-theme-01`                                                                                                                                                    |
| Red if       | A storage getter that throws makes `initTheme` throw, or leaves `dataset.theme` unset instead of applying the system preference.                                      |
| Mutation     | Remove the `try`/`catch` around `localStorage.getItem` in `initTheme`.                                                                                                |
| Verified     | read, 2026-12-01                                                                                                                                                      |
| Status       | tested                                                                                                                                                                |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-01 / RISK-pkg-theme-02 booting
  the theme > falls back to the system preference when storage throws"

### RISK-pkg-theme-02 — An unknown stored value paints the wrong theme

| Field        | Value                                                                                                                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                                                                |
| Failure      | `initTheme` treats any non-`light` stored string as dark, so a renamed, truncated or foreign value overrides the system preference and the page opens in the wrong palette.                                                                                            |
| Impact       | 3 (Moderate): every control and canvas is painted in the wrong palette; toggling or clearing storage recovers.                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): needs a stale or hand-edited storage value.                                                                                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                                                 |
| Requirements | `REQ-pkg-theme-01`                                                                                                                                                                                                                                                     |
| Red if       | A stored `'purple'` opens against the system preference in either direction: dark over a light system, or light over a dark system.                                                                                                                                    |
| Mutation     | Change the condition to `stored === 'dark' \|\| (stored !== 'light' && (stored !== undefined \|\| isSystemDark))`, so an unrecognised value forces dark; or to `stored === 'dark' \|\| (stored === undefined && isSystemDark)`, so an unrecognised value forces light. |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                                 |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-01 / RISK-pkg-theme-02 booting
  the theme > follows a light system preference when the stored value is unknown"
- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-01 / RISK-pkg-theme-02 booting
  the theme > ignores a stored value nobody recognises"

### RISK-pkg-theme-03 — Toggling fails when storage throws, or persists the wrong value

| Field        | Value                                                                                                                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                                                 |
| Failure      | `toggleTheme` lets a `setItem` failure escape mid-toggle, or writes a value the next boot ignores, so the button appears broken or the choice does not survive a reload.                                                |
| Impact       | 3 (Moderate): the theme does not change for the session, or resets on reload; a second toggle or a reload recovers.                                                                                                     |
| Likelihood   | 2 (Unlikely): private mode or quota failure.                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                  |
| Requirements | `REQ-pkg-theme-02`                                                                                                                                                                                                      |
| Red if       | A storage setter that throws makes `toggleTheme` throw, or a successful toggle does not store the new value under `model-builders:theme`.                                                                               |
| Mutation     | Remove the `try`/`catch` around `localStorage.setItem` in `toggleTheme`, so a throwing setter escapes; or delete the `setItem` call in `toggleTheme`, so a successful toggle applies the new theme but never stores it. |
| Verified     | read, 2026-12-10                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                  |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-03 toggling the theme > flips
  the applied theme and persists the new choice"
- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-03 toggling the theme > still
  toggles for the session when storage throws"

### RISK-pkg-theme-04 — With nothing stored, boot ignores the system preference

| Field        | Value                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                                                  |
| Failure      | `initTheme` resolves a missing stored value to a fixed palette instead of the system preference, so a first-visit visitor whose OS is dark opens in light on every load. |
| Impact       | 3 (Moderate): every surface is painted in the wrong palette; one toggle recovers and stores the choice.                                                                  |
| Likelihood   | 4 (Likely): every first visit with no stored value and a dark system preference takes this path.                                                                         |
| Tier         | high                                                                                                                                                                     |
| Requirements | `REQ-pkg-theme-01`                                                                                                                                                       |
| Red if       | With nothing stored and a dark system preference, the boot paints light instead of dark.                                                                                 |
| Mutation     | Change the condition to `stored === 'dark' \|\| (stored !== 'light' && stored !== undefined && isSystemDark)`, so a missing stored value forces light.                   |
| Verified     | read, 2026-12-10                                                                                                                                                         |
| Status       | tested                                                                                                                                                                   |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-01 / RISK-pkg-theme-02 booting
  the theme > follows the system preference when nothing is stored"

### RISK-pkg-theme-05 — `isDarkMode` answers from storage instead of the painted theme

| Field        | Value                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | storage                                                                                                                                                                                          |
| Failure      | `isDarkMode` reads the stored value instead of `data-theme`, so the toggle label, the canvas and the markers disagree with the painted theme, and with storage denied the toggle stops flipping. |
| Impact       | 3 (Moderate): the toggle label and every consumer are visibly wrong; reloading recovers once storage agrees with the DOM.                                                                        |
| Likelihood   | 2 (Unlikely): needs storage and the DOM to disagree, e.g. denied storage after a toggle or a failed `setItem`.                                                                                   |
| Tier         | medium                                                                                                                                                                                           |
| Requirements | `REQ-pkg-theme-02`                                                                                                                                                                               |
| Red if       | With a stored value that disagrees with the painted theme, `isDarkMode` reports the stored value instead of the applied theme.                                                                   |
| Mutation     | Change `isDarkMode` to `return globalThis.localStorage.getItem(DEFAULT_THEME_STORAGE_KEY) === 'dark';`, so it answers from storage.                                                              |
| Verified     | read, 2026-12-10                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                           |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-03 toggling the theme > reports
  the applied theme, not the stored one"
