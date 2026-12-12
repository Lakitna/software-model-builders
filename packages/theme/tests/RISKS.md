# Risks — theme (`theme`)

Theme boot, persistence and the DOM read every consumer trusts. The toggle control is in `@repo/ui`;
the storage key and the applied theme live here.

Medium+ totals: 9 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                | Tier   | Kind    | Status |
| ------------------- | ------ | ------- | ------ |
| `RISK-pkg-theme-01` | high   | storage | tested |
| `RISK-pkg-theme-02` | medium | storage | tested |
| `RISK-pkg-theme-03` | medium | storage | tested |
| `RISK-pkg-theme-04` | high   | storage | tested |
| `RISK-pkg-theme-05` | medium | storage | tested |
| `RISK-pkg-theme-06` | high   | storage | tested |
| `RISK-pkg-theme-07` | medium | storage | tested |
| `RISK-pkg-theme-08` | high   | storage | tested |
| `RISK-pkg-theme-09` | high   | storage | tested |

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

### RISK-pkg-theme-02 — An unknown stored value forces dark on a light system

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                         |
| Failure      | `initTheme` resolves an unrecognised stored string to dark instead of the system preference, so a stale or foreign value paints the dark palette on a light OS. |
| Impact       | 3 (Moderate): every control and canvas opens in the dark palette; toggling or clearing storage recovers.                                                        |
| Likelihood   | 2 (Unlikely): needs a stale or hand-edited storage value on a light system.                                                                                     |
| Tier         | medium                                                                                                                                                          |
| Requirements | `REQ-pkg-theme-01`                                                                                                                                              |
| Red if       | A stored `'purple'` with a light system preference opens dark instead of light.                                                                                 |
| Mutation     | Change the condition to `stored === 'dark' \|\| (stored !== 'light' && (stored !== undefined \|\| isSystemDark))`, so an unrecognised value forces dark.        |
| Verified     | read, 2026-12-11                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-01 / RISK-pkg-theme-02 booting
  the theme > follows a light system preference when the stored value is unknown"

### RISK-pkg-theme-03 — Toggling throws when storage throws

| Field        | Value                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                                       |
| Failure      | `toggleTheme` lets a `setItem` failure escape, so with storage denied the click handler aborts after the `data-theme` flip: the button keeps its old label and the canvas repaint never runs. |
| Impact       | 3 (Moderate): chrome and canvas end up in opposite palettes and the toggle label is stale; a reload returns to the system preference.                                                         |
| Likelihood   | 2 (Unlikely): private mode or quota failure.                                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                        |
| Requirements | `REQ-pkg-theme-02`                                                                                                                                                                            |
| Red if       | A storage setter that throws makes `toggleTheme` throw.                                                                                                                                       |
| Mutation     | Remove the `try`/`catch` around `localStorage.setItem` in `toggleTheme`.                                                                                                                      |
| Verified     | read, 2026-12-11                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                        |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-03 toggling the theme > still
  toggles for the session when storage throws"

### RISK-pkg-theme-04 — With nothing stored, boot forces light on a dark system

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

### RISK-pkg-theme-06 — A stored light choice loses to a dark system preference

| Field        | Value                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                                      |
| Failure      | `initTheme` lets the system preference override a stored `'light'`, so a visitor on a dark OS who chose light opens dark on every load and the choice can never stick.       |
| Impact       | 4 (Major): the whole app paints the wrong palette on every load, and re-toggling cannot persist — the stored choice stays ignored; only changing the OS preference recovers. |
| Likelihood   | 3 (Possible): a dark OS plus an explicit light choice is a normal state for a real subset of visitors, and every reload takes the path.                                      |
| Tier         | high                                                                                                                                                                         |
| Requirements | `REQ-pkg-theme-01`                                                                                                                                                           |
| Red if       | With a stored `'light'` and a dark system preference, the boot paints dark instead of light.                                                                                 |
| Mutation     | Change the condition to `stored === 'dark' \|\| isSystemDark`, so a stored light choice is ignored.                                                                          |
| Verified     | read, 2026-12-11                                                                                                                                                             |
| Status       | tested                                                                                                                                                                       |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "stored theme choice over the system
  preference > applies a stored light choice over a dark system preference"

### RISK-pkg-theme-07 — An unknown stored value forces light on a dark system

| Field        | Value                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                          |
| Failure      | `initTheme` resolves an unrecognised stored string to light instead of the system preference, so a stale or foreign value paints the light palette on a dark OS. |
| Impact       | 3 (Moderate): every control and canvas opens in the light palette; toggling or clearing storage recovers.                                                        |
| Likelihood   | 2 (Unlikely): needs a stale or hand-edited storage value on a dark system.                                                                                       |
| Tier         | medium                                                                                                                                                           |
| Requirements | `REQ-pkg-theme-01`                                                                                                                                               |
| Red if       | A stored `'purple'` with a dark system preference opens light instead of dark.                                                                                   |
| Mutation     | Change the condition to `stored === 'dark' \|\| (stored === undefined && isSystemDark)`, so an unrecognised value forces light.                                  |
| Verified     | read, 2026-12-11                                                                                                                                                 |
| Status       | tested                                                                                                                                                           |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-01 / RISK-pkg-theme-02 booting
  the theme > ignores a stored value nobody recognises"

### RISK-pkg-theme-08 — A successful toggle does not persist the new choice

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                  |
| Failure      | `toggleTheme` applies the new theme but never stores it, so the choice survives only until the next reload and then snaps back to the system preference. |
| Impact       | 3 (Moderate): the theme resets on reload; re-toggling recovers for one more session.                                                                     |
| Likelihood   | 4 (Likely): every toggle with working storage takes the path, and a reload is an ordinary next step.                                                     |
| Tier         | high                                                                                                                                                     |
| Requirements | `REQ-pkg-theme-02`                                                                                                                                       |
| Red if       | A successful toggle does not store the new value under `model-builders:theme`.                                                                           |
| Mutation     | Delete the `setItem` call in `toggleTheme`, so a successful toggle applies the new theme but never stores it.                                            |
| Verified     | read, 2026-12-11                                                                                                                                         |
| Status       | tested                                                                                                                                                   |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-03 toggling the theme > flips
  the applied theme and persists the new choice"

### RISK-pkg-theme-09 — With nothing stored, boot forces dark on a light system

| Field        | Value                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | storage                                                                                                                                                    |
| Failure      | `initTheme` resolves a missing stored value to dark instead of the system preference, so a first-visit visitor whose OS is light opens dark on every load. |
| Impact       | 3 (Moderate): every surface is painted in the wrong palette; one toggle recovers and stores the choice.                                                    |
| Likelihood   | 4 (Likely): every first visit with no stored value and a light system preference takes this path.                                                          |
| Tier         | high                                                                                                                                                       |
| Requirements | `REQ-pkg-theme-01`                                                                                                                                         |
| Red if       | With nothing stored and a light system preference, the boot paints dark instead of light.                                                                  |
| Mutation     | Change the condition to `stored === 'dark' \|\| (stored !== 'light' && (stored === undefined \|\| isSystemDark))`, so a missing stored value forces dark.  |
| Verified     | read, 2026-12-11                                                                                                                                           |
| Status       | tested                                                                                                                                                     |

**Tests**

- unit — `packages/theme/tests/unit/theme.test.ts` — "RISK-pkg-theme-01 / RISK-pkg-theme-02 booting
  the theme > follows the system preference when nothing is stored"
