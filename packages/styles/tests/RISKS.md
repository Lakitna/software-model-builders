# Risks — styles (`styles`)

The fill rule, colour maths, contrast audit, hatch tile and style registry every builder reads. App
style seeds and renderers live in their app's ledger; this file owns the shared contract they cite.

Medium+ totals: 7 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                 | Tier   | Kind   | Status |
| -------------------- | ------ | ------ | ------ |
| `RISK-pkg-styles-01` | medium | render | tested |
| `RISK-pkg-styles-02` | medium | a11y   | tested |
| `RISK-pkg-styles-03` | high   | render | tested |
| `RISK-pkg-styles-04` | medium | render | tested |
| `RISK-pkg-styles-05` | medium | model  | tested |
| `RISK-pkg-styles-06` | medium | render | tested |
| `RISK-pkg-styles-07` | medium | render | tested |

### RISK-pkg-styles-01 — A stored opacity outside the shared bounds is painted as-is

| Field        | Value                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                        |
| Failure      | `shapeOpacity` hands back whatever `opacity` the shape carries, so a payload with `0` opens with an invisible shape and one above `1` is handed to `fill-opacity` outside its range, instead of the shared `0.05`–`1` bounds. |
| Impact       | 3 (Moderate): the shape is visibly wrong or missing; re-picking the alpha or reopening a preset recovers it.                                                                                                                  |
| Likelihood   | 2 (Unlikely): the picker clamps what it writes, but the mindsets parser stores any finite value, so a hand-edited or foreign share link reaches it.                                                                           |
| Tier         | medium                                                                                                                                                                                                                        |
| Requirements | `REQ-pkg-styles-03`                                                                                                                                                                                                           |
| Red if       | `shapeOpacity({ opacity: 0 }, 1)` returns `0` instead of `0.05`, or `shapeOpacity({ opacity: 5 }, 1)` returns `5` instead of `1`.                                                                                             |
| Mutation     | Make `shapeOpacity` return `shape.opacity ?? fallback` instead of routing it through `clampOpacity`.                                                                                                                          |
| Verified     | read, 2026-12-02                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                        |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "REQ-pkg-styles-03 shapeOpacity > clamps a
  stored opacity into the shared bounds, falling back for a non-finite one"

### RISK-pkg-styles-02 — A style palette drops below its contrast claim

| Field        | Value                                                                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                                                                                |
| Failure      | A colour pair in `STYLE_COLORS` or a style's canvas falls below the ratio the style promises - 3:1 for a solid fill against its ground, 7:1 for the `contrast` style's text - and a builder paints unreadable text or a boundary that is not there. |
| Impact       | 3 (Moderate): low-vision readers cannot read the pair; switching style or theme recovers, but the shipped look is wrong.                                                                                                                            |
| Likelihood   | 2 (Unlikely): only a palette edit introduces it; every shipped style currently passes.                                                                                                                                                              |
| Tier         | medium                                                                                                                                                                                                                                              |
| Requirements | `REQ-pkg-styles-07`                                                                                                                                                                                                                                 |
| Red if       | The `contrast` style's title-on-ground ratio is below 7 in either theme while the audit returns no issue, or a solid fill is below 3:1 against its ground and the audit stays silent.                                                               |
| Mutation     | Set the `contrast` style's light `title` to the light background in `core/colors/contrast.ts`.                                                                                                                                                      |
| Verified     | read, 2026-12-01                                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                                              |

**Tests**

- unit — `apps/test-pyramid/tests/unit/validate.test.ts` — "style contrast claims > passes the High
  contrast style at AAA for text"
- unit — `apps/test-pyramid/tests/unit/validate.test.ts` — "style contrast claims > reports no
  issues for the current palettes"
- unit — `apps/shift-left-right/tests/unit/validate.test.ts` — "REQ-07 WCAG 2.2 Level AA > AA: every
  shipped style keeps its non-text contrast claims"

### RISK-pkg-styles-03 — A missing chrome token paints an invisible control

| Field        | Value                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                            |
| Failure      | A style × theme omits a chrome token or ships an empty value, so a control that reads it paints transparent, invisible or unstyled in that style. |
| Impact       | 4 (Major): a core control such as the primary button or the active accent disappears in one style; switching style or theme recovers.             |
| Likelihood   | 2 (Unlikely): a style edit; all seven styles ship the whole set today.                                                                            |
| Tier         | high                                                                                                                                              |
| Requirements | `REQ-pkg-styles-02`                                                                                                                               |
| Red if       | Any style × theme lacks a base token, or ships one whose trimmed value is empty.                                                                  |
| Mutation     | Delete `--accent` from `CHROME_BASE.draftsman.dark`.                                                                                              |
| Verified     | read, 2026-12-01                                                                                                                                  |
| Status       | tested                                                                                                                                            |

**Tests**

- unit — `packages/styles/tests/unit/chrome-tokens.test.ts` — "REQ-pkg-styles-02 chrome tokens >
  gives every style and theme the whole base token set"
- unit — `packages/styles/tests/unit/chrome-tokens.test.ts` — "REQ-pkg-styles-02 chrome tokens >
  never ships an empty token"

### RISK-pkg-styles-04 — A fill override loses to the style's own cycle

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                    |
| Failure      | A shape with a hand-picked colour, an explicit hatch or its own gradient stops paints the style's positional hatch or gradient instead, so the override the user chose disappears or the wrong kind wins. |
| Impact       | 3 (Moderate): the shape is visibly wrong; re-picking the fill or resetting to style default recovers.                                                                                                     |
| Likelihood   | 3 (Possible): any shape carrying an override under a style whose cycle differs.                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-styles-03`                                                                                                                                                                                       |
| Red if       | A hand-picked colour paints the style's hatch, or an explicit hatch paints the style's gradient.                                                                                                          |
| Mutation     | Remove the `shape.fillPattern !== undefined` guard from `gradientForShape`.                                                                                                                               |
| Verified     | read, 2026-12-01                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                    |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "REQ-pkg-styles-03 gradientForShape > is
  suppressed by a hand-picked colour or an explicit hatch"
- unit — `packages/styles/tests/unit/fills.test.ts` — "REQ-pkg-styles-03 patternForShape > yields
  nothing once a colour is hand-picked"
- unit — `packages/styles/tests/unit/fills.test.ts` — "REQ-pkg-styles-03 fillForShape > lets a
  hand-picked colour win over every style-driven fill"

### RISK-pkg-styles-05 — An unknown style id fails to open a stale link

| Field        | Value                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                           |
| Failure      | `getStyle` throws for an id the registry does not know, or resolves it to a different style than the documented default, so a link written by an older or newer build does not open as Classic. |
| Impact       | 3 (Moderate): the page fails to boot or shows the wrong look; clearing `#s=` or reloading recovers.                                                                                             |
| Likelihood   | 2 (Unlikely): a stale or hand-edited link; shipped links name the seven current ids.                                                                                                            |
| Tier         | medium                                                                                                                                                                                          |
| Requirements | `REQ-pkg-styles-01`                                                                                                                                                                             |
| Red if       | `getStyle('nope')` throws, or returns anything other than the registry's fallback.                                                                                                              |
| Mutation     | Make `createStyleRegistry`'s `getStyle` throw when the lookup misses.                                                                                                                           |
| Verified     | read, 2026-12-01                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                          |

**Tests**

- unit — `packages/styles/tests/unit/registry.test.ts` — "REQ-pkg-styles-01 style registry > falls
  back for unknown or absent ids (forward-compat)"

### RISK-pkg-styles-06 — Add or remove leaves the gradient outside two to eight stops

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                                     |
| Failure      | `insertGradientStop` exceeds the maximum or `removeGradientStop` drops below the minimum, so the stop row and the stored `gradientColors` disagree or the renderer stops drawing the ramp. |
| Impact       | 3 (Moderate): the ramp visibly changes or disappears; re-picking the fill recovers.                                                                                                        |
| Likelihood   | 3 (Possible): every Add or Remove press at a bound reaches it.                                                                                                                             |
| Tier         | medium                                                                                                                                                                                     |
| Requirements | `REQ-pkg-styles-03`                                                                                                                                                                        |
| Red if       | Inserting at eight stops produces nine, or removing at two produces one.                                                                                                                   |
| Mutation     | Remove the `MAX_GRADIENT_STOPS` guard from `insertGradientStop`.                                                                                                                           |
| Verified     | read, 2026-12-01                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                     |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "REQ-pkg-styles-03 insertGradientStop > never
  passes the maximum stop count"
- unit — `packages/styles/tests/unit/fills.test.ts` — "REQ-pkg-styles-03 removeGradientStop > never
  goes below two stops"

### RISK-pkg-styles-07 — A degenerate hatch tile draws nothing

| Field        | Value                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                   |
| Failure      | `patternTile` stops flooring the tile size and stroke weight, so a stored spacing under two or a hairline stroke renders an invisible hatch or a texture instead of the visible minimum. |
| Impact       | 3 (Moderate): the shape looks unfilled; re-picking the fill recovers.                                                                                                                    |
| Likelihood   | 2 (Unlikely): needs a tiny or zero density from a foreign payload.                                                                                                                       |
| Tier         | medium                                                                                                                                                                                   |
| Requirements | `REQ-pkg-styles-04`                                                                                                                                                                      |
| Red if       | `patternTile('diag45', 0, 0)` returns a size below 2 or a stroke below 1.                                                                                                                |
| Mutation     | Remove the `Math.max(2, spacing)` and `Math.max(1, stroke)` floors from `patternTile`.                                                                                                   |
| Verified     | read, 2026-12-01                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                   |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "REQ-pkg-styles-04 patternTile > holds the
  tile and the stroke inside a visible minimum"
