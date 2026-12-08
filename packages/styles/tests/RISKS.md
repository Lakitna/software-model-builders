# Risks — styles (`styles`)

The fill rule, colour maths, contrast audit, hatch tile and style registry every builder reads. App
style seeds and renderers live in their app's ledger; this file owns the shared contract they cite.

Medium+ totals: 20 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                 | Tier   | Kind           | Status |
| -------------------- | ------ | -------------- | ------ |
| `RISK-pkg-styles-01` | medium | render         | tested |
| `RISK-pkg-styles-02` | medium | a11y           | tested |
| `RISK-pkg-styles-03` | high   | render         | tested |
| `RISK-pkg-styles-04` | medium | render         | tested |
| `RISK-pkg-styles-05` | medium | model          | tested |
| `RISK-pkg-styles-06` | medium | render         | tested |
| `RISK-pkg-styles-07` | medium | render         | tested |
| `RISK-pkg-styles-08` | medium | model          | tested |
| `RISK-pkg-styles-09` | medium | model          | tested |
| `RISK-pkg-styles-10` | medium | model          | tested |
| `RISK-pkg-styles-11` | medium | render         | tested |
| `RISK-pkg-styles-12` | medium | model          | tested |
| `RISK-pkg-styles-13` | medium | test-integrity | tested |
| `RISK-pkg-styles-14` | medium | test-integrity | tested |
| `RISK-pkg-styles-15` | medium | render         | tested |
| `RISK-pkg-styles-16` | medium | render         | tested |
| `RISK-pkg-styles-17` | medium | editor         | tested |
| `RISK-pkg-styles-18` | medium | editor         | tested |
| `RISK-pkg-styles-19` | medium | visual         | tested |
| `RISK-pkg-styles-20` | medium | test-integrity | tested |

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

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-01 shapeOpacity > clamps a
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
- unit — `apps/shift-left-right/tests/unit/validate.test.ts` — "RISK-app-slr-37 WCAG 2.2 Level AA >
  AA: every shipped style keeps its non-text contrast claims"

- unit — `packages/styles/tests/unit/contrast.test.ts` — "RISK-pkg-styles-02 contrast maths"
- unit — `packages/styles/tests/unit/validate.test.ts` — "RISK-pkg-styles-02 validateStyleAgainst"
- unit — `packages/styles/tests/unit/validate.test.ts` — "RISK-pkg-styles-02 createValidator"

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

- unit — `packages/styles/tests/unit/chrome-tokens.test.ts` — "RISK-pkg-styles-03 chrome tokens >
  gives every style and theme the whole base token set"
- unit — `packages/styles/tests/unit/chrome-tokens.test.ts` — "RISK-pkg-styles-03 chrome tokens >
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

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 gradientForShape > is
  suppressed by a hand-picked colour or an explicit hatch"
- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 patternForShape > yields
  nothing once a colour is hand-picked"
- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 fillForShape > lets a
  hand-picked colour win over every style-driven fill"

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 stylePatternAt"
- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 styleGradientAt"
- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 clampPatternScale"
- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 normalizeGradientAngle"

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

- unit — `packages/styles/tests/unit/registry.test.ts` — "RISK-pkg-styles-05 style registry > falls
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

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-06 insertGradientStop > never
  passes the maximum stop count"
- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-06 removeGradientStop > never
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

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-07 patternTile > holds the
  tile and the stroke inside a visible minimum"

### RISK-pkg-styles-08 — A picked fill leaves the old hatch on the shape

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                          |
| Failure      | A fill choice stops clearing the shape's explicit hatch before it writes the picked colour, so the shape keeps hatching and the colour the user chose never reaches the paint. |
| Impact       | 3 (Moderate): the shape is visibly wrong; re-picking the fill recovers.                                                                                                        |
| Likelihood   | 2 (Unlikely): only an edit to the one transition function reaches it; both apps run the same code.                                                                             |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-pkg-styles-05`                                                                                                                                                            |
| Red if       | A shape with `fillPattern` keeps a pattern after a `customColor` choice.                                                                                                       |
| Mutation     | Delete `delete shape.fillPattern` from `applyFillChoiceToShape`.                                                                                                               |
| Verified     | read, 2026-12-03                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- unit — `packages/styles/tests/unit/fill-options.test.ts` — "RISK-pkg-styles-08
  applyFillChoiceToShape > paints the picked colour and clears every style-driven fill"
- unit — `packages/styles/tests/unit/fill-options.test.ts` — "RISK-pkg-styles-08
  applyFillChoiceToShape > drops the hatch density when the shape stops hatching"

- unit — `packages/styles/tests/unit/fill-options.test.ts` — "RISK-pkg-styles-08 presetSwatchesFor"
- unit — `packages/styles/tests/unit/fill-options.test.ts` — "RISK-pkg-styles-08 fillChipsFor hatch
  masks"
- unit — `packages/styles/tests/unit/fill-options.test.ts` — "RISK-pkg-styles-08 fillChipsFor
  gradient seed"
- unit — `packages/styles/tests/unit/fill-options.test.ts` — "RISK-pkg-styles-08
  applyFillChoiceToShape keeps own stops"
- unit — `packages/styles/tests/unit/fill-options.test.ts` — "RISK-pkg-styles-08 fillSelectionFor"
- unit — `packages/styles/tests/unit/fill-options.test.ts` — "RISK-pkg-styles-08 fillChoiceOf"
- unit — `packages/styles/tests/unit/fill-options.test.ts` — "RISK-pkg-styles-08 isPatternName"
- unit — `packages/styles/tests/unit/fill-options.test.ts` — "RISK-pkg-styles-08 PATTERN_LABELS"

### RISK-pkg-styles-09 — A four-digit hex is accepted as a colour

| Field        | Value                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                 |
| Failure      | The hex reader accepts a digit count the notation does not define, so `#ff00` is read as a colour instead of rejected and a typed field writes a value the model's validator refuses. |
| Impact       | 3 (Moderate): a malformed colour reaches the model or the field shows a colour nobody typed; re-picking the colour recovers.                                                          |
| Likelihood   | 2 (Unlikely): needs a hand-typed four-digit hex.                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                |
| Requirements | `REQ-pkg-styles-06`                                                                                                                                                                   |
| Red if       | `parseHex('#ff00')` returns a colour instead of `undefined`.                                                                                                                          |
| Mutation     | Add `body.length === 4` to the accepted lengths in `readHexDigits`.                                                                                                                   |
| Verified     | read, 2026-12-03                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                |

**Tests**

- unit — `packages/styles/tests/unit/color.test.ts` — "RISK-pkg-styles-09 parseHex > rejects lengths
  and characters hex cannot have"
- unit — `packages/styles/tests/unit/color.test.ts` — "RISK-pkg-styles-09 parseColorString > returns
  undefined for anything that is not a colour"

- unit — `packages/styles/tests/unit/color.test.ts` — "RISK-pkg-styles-09 fraction channels"
- unit — `packages/styles/tests/unit/color.test.ts` — "RISK-pkg-styles-09 round trips"
- unit — `packages/styles/tests/unit/color.test.ts` — "RISK-pkg-styles-09 formatting"

### RISK-pkg-styles-10 — The fill gate treats a patterned style as unoutlined

| Field        | Value                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                      |
| Failure      | The fill-versus-ground gate stops checking the fill mode, so a patterned style with no ink outline is audited as if its solid fills carried the boundary and every failing pair is hidden. |
| Impact       | 3 (Moderate): a low-contrast fill ships in a style whose tokens claim the boundary is drawn elsewhere; changing style recovers for the viewer, but the audit's promise is broken.          |
| Likelihood   | 2 (Unlikely): only an edit to the gate reaches it; every shipped style passes today.                                                                                                       |
| Tier         | medium                                                                                                                                                                                     |
| Requirements | `REQ-pkg-styles-08`                                                                                                                                                                        |
| Red if       | `hasUnoutlinedSolidFills(0, 'pattern')` is true.                                                                                                                                           |
| Mutation     | Return only `outlineWidth === 0` from `hasUnoutlinedSolidFills`.                                                                                                                           |
| Verified     | read, 2026-12-03                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                     |

**Tests**

- unit — `packages/styles/tests/unit/validate.test.ts` — "RISK-pkg-styles-10 the builder-facing
  validator helpers > gates the fill check on a solid fill and no ink outline"
- unit — `packages/styles/tests/unit/validate.test.ts` — "RISK-pkg-styles-10 the builder-facing
  validator helpers > builds the standard text pairs in one wording"

### RISK-pkg-styles-11 — Shared code reads the wrong canvas role

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                        |
| Failure      | `groundOf` or `inkOf` answers a different token, so a painter that asks for the ground paints the ink (or the reverse) and every shared decoration lands on the wrong colour. |
| Impact       | 3 (Moderate): the frame, sparkles or a label paints against the wrong colour in every style; switching style does not recover.                                                |
| Likelihood   | 2 (Unlikely): only an edit to the two accessors reaches it.                                                                                                                   |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-pkg-styles-09`                                                                                                                                                           |
| Red if       | `groundOf(canvas)` returns anything but `canvas.background`, or `inkOf(canvas)` returns anything but `canvas.ink`.                                                            |
| Mutation     | Make `groundOf` return `canvas.ink`.                                                                                                                                          |
| Verified     | read, 2026-12-03                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |

**Tests**

- unit — `packages/styles/tests/unit/canvas.test.ts` — "RISK-pkg-styles-11 canvas roles > reads the
  ground and ink every painter shares"

### RISK-pkg-styles-12 — The style factory mutates its vocabulary

| Field        | Value                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                  |
| Failure      | The vocabulary factory returns a mutable object, so one app's seed can change the shared base and the next style is built from a different vocabulary. |
| Impact       | 3 (Moderate): styles built after the change share the wrong base; a reload cannot recover because the source is wrong.                                 |
| Likelihood   | 2 (Unlikely): only an edit to the factory reaches it; every app builds its registry once at boot.                                                      |
| Tier         | medium                                                                                                                                                 |
| Requirements | `REQ-pkg-styles-10`                                                                                                                                    |
| Red if       | The vocabulary returned by `defineStyleVocabulary` is not frozen.                                                                                      |
| Mutation     | Return `vocabulary` from `defineStyleVocabulary` without `Object.freeze`.                                                                              |
| Verified     | read, 2026-12-03                                                                                                                                       |
| Status       | tested                                                                                                                                                 |

**Tests**

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "RISK-pkg-styles-12
  defineStyleVocabulary > returns a frozen vocabulary"
- unit — `packages/styles/tests/unit/style-factory.test.ts` — "RISK-pkg-styles-12
  createStyleFactory > merges layout over baseLayout, the seed winning"
- unit — `packages/styles/tests/unit/style-factory.test.ts` — "RISK-pkg-styles-12
  createStyleFactory > merges roles and stroke the same way"

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "RISK-pkg-styles-12
  createStyleValidator"
- unit — `packages/styles/tests/unit/style-factory.test.ts` — "RISK-pkg-styles-12
  requireStyleValidator"
- unit — `packages/styles/tests/unit/style-factory.test.ts` — "RISK-pkg-styles-12 STYLE_MENU"

### RISK-pkg-styles-13 — A style palette becomes empty or is retyped in an app

| Field        | Value                                                                                                                                                                                            |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                   |
| Failure      | The shared colour table loses a palette-based style's light or dark fill list, or a builder seed goes back to typing its own hex array, so the same look has two sources and one of them drifts. |
| Impact       | 3 (Moderate): one style paints an empty or different ramp in one app; the look changes on inspection, and a code change is needed.                                                               |
| Likelihood   | 2 (Unlikely): only a palette edit or a seed copied back to literals reaches it.                                                                                                                  |
| Tier         | medium                                                                                                                                                                                           |
| Requirements | `REQ-pkg-styles-11`                                                                                                                                                                              |
| Red if       | A palette-based style has an empty light or dark fill list.                                                                                                                                      |
| Mutation     | Clear `STYLE_COLORS.contrast.fills.light` to `[]`.                                                                                                                                               |
| Verified     | read, 2026-12-03                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                           |

**Tests**

- unit — `packages/styles/tests/unit/style-colors.test.ts` — "RISK-pkg-styles-13 STYLE_COLORS >
  gives every palette-based style a non-empty light/dark fill palette"
- unit — `packages/styles/tests/unit/style-colors.test.ts` — "RISK-pkg-styles-13 STYLE_COLORS > no
  builder hardcodes a fill palette array"

### RISK-pkg-styles-14 — A builder re-declares a shared frame selector

| Field        | Value                                                                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                               |
| Failure      | An app's stylesheet copies a frame rule the shared chrome sheets own, so a later fix in the shared sheet stops reaching that builder and the page frame drifts between apps. |
| Impact       | 3 (Moderate): one app's frame diverges from the others and a shared fix is invisible; moving the rule back recovers.                                                         |
| Likelihood   | 2 (Unlikely): a builder sheet edit; every app currently keeps its own rules scoped.                                                                                          |
| Tier         | medium                                                                                                                                                                       |
| Requirements | `REQ-pkg-styles-12`                                                                                                                                                          |
| Red if       | An app stylesheet opens a rule for a selector the chrome sheets own (`.app-header`, `.toolbar`, `button`, `body`).                                                           |
| Mutation     | Add an `.app-header { }` rule to `apps/test-pyramid/src/styles.css`.                                                                                                         |
| Verified     | read, 2026-12-03                                                                                                                                                             |
| Status       | tested                                                                                                                                                                       |

**Tests**

- unit — `packages/styles/tests/unit/shell-drift.test.ts` — "RISK-pkg-styles-14 the shared shell
  frame is owned once > no builder re-declares a shared frame selector"
- unit — `packages/styles/tests/unit/shell-drift.test.ts` — "RISK-pkg-styles-14 the shared shell
  frame is owned once > declares each shared frame selector in the chrome sheets"

### RISK-pkg-styles-15 — A narrow window scales the sheet instead of scrolling the frame

| Field        | Value                                                                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                    |
| Failure      | The canvas column is allowed to shrink with the window, so the fixed-width frame stops scrolling and the card scrolls internally; once the sheet also loses its intrinsic width it is painted below its viewBox, and the on-screen text no longer matches the 1:1 export. |
| Impact       | 3 (Moderate): the canvas stops being WYSIWYG; the export stays correct, and widening the window or reloading restores the 1:1 view.                                                                                                                                       |
| Likelihood   | 2 (Unlikely): only an edit to the column width rule or an app's SVG width override reaches it.                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                    |
| Requirements | `REQ-08`                                                                                                                                                                                                                                                                  |
| Red if       | At a 600 px viewport the canvas column shrinks with the window instead of keeping its fixed width, so the frame stops scrolling (or the rendered SVG width drops below its viewBox).                                                                                      |
| Mutation     | In `packages/styles/src/chrome/base.css`, change `.canvas-column`'s `min-width` from `var(--canvas-column-width, 1240px)` to `0`.                                                                                                                                         |
| Verified     | read, 2026-12-04                                                                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                                                                    |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/layout.spec.ts` — "RISK-app-pyr-42 canvas sizing > shows the
  sheet at its intrinsic size and scrolls instead of scaling"

### RISK-pkg-styles-16 — The canvas column stops matching the drawing width

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                         |
| Failure      | A builder sets `--canvas-column-width` to a value other than its sheet width plus the card padding and border, so the card no longer hugs the drawing or the sheet is clipped. |
| Impact       | 3 (Moderate): The frame floats inside the card or the drawing is cut off; a CSS edit repairs it.                                                                               |
| Likelihood   | 2 (Unlikely): An edit to the drawing width, the card chrome or the column token reaches it.                                                                                    |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-pkg-styles-02`                                                                                                                                                            |
| Red if       | An app column width is not `SHEET_WIDTH` plus 12 px padding and 1 px border on each side, or an app has no canvas column rule.                                                 |
| Mutation     | Set `--canvas-column-width: 1200px` in `apps/test-pyramid/src/styles.css`.                                                                                                     |
| Verified     | read, 2026-12-03                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- unit — `apps/test-automation-mindsets/tests/unit/column-width.test.ts` — "RISK-app-tam-51 the
  canvas column width"
- unit — `apps/test-pyramid/tests/unit/column-width.test.ts` — "RISK-app-pyr-55 the canvas column
  width"
- unit — `apps/shift-left-right/tests/unit/column-width.test.ts` — "RISK-app-slr-40 the canvas
  column width"
- gui — `apps/test-pyramid/tests/e2e/shell.spec.ts` — "RISK-app-pyr-55 the canvas column matches the
  drawing width"
- gui — `apps/shift-left-right/tests/e2e/shell.spec.ts` — "RISK-app-slr-40 the canvas column matches
  the drawing width"

### RISK-pkg-styles-17 — The fill menu omits the custom-gradient choice

| Field        | Value                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | editor                                                                                                                                                             |
| Failure      | `fillOptionsFor` stops offering the custom-gradient entry, so a style that ships no gradients locks the user out of authoring one.                                 |
| Impact       | 3 (Moderate): The gradient tab cannot be reached in a gradient-free style; no reload fixes it.                                                                     |
| Likelihood   | 2 (Unlikely): only a menu edit reaches it.                                                                                                                         |
| Tier         | medium                                                                                                                                                             |
| Requirements | `REQ-pkg-styles-05`                                                                                                                                                |
| Red if       | A style with no gradients offers no custom-gradient option.                                                                                                        |
| Mutation     | Delete the `options.push({ value: FILL_VALUE.customGradient, label: 'Custom gradient' })` line from `fillOptionsFor` (`packages/styles/src/core/fill-options.ts`). |
| Verified     | read, 2026-12-06                                                                                                                                                   |
| Status       | tested                                                                                                                                                             |

**Tests**

- unit — `apps/test-pyramid/tests/unit/fill-options.test.ts` — "fillOptionsFor > always offers the
  style default, a custom colour and a custom gradient, in that order"
- unit — `apps/test-pyramid/tests/unit/fill-options.test.ts` — "fillOptionsFor > offers a custom
  gradient even in a style that ships none"

### RISK-pkg-styles-18 — An inherited hatch is dropped from the fill menu after a style switch

| Field        | Value                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                |
| Failure      | `fillOptionsFor` stops appending a layer's inherited hatch after switching to a style that does not offer it, so the override can no longer be seen or reset.         |
| Impact       | 3 (Moderate): The layer is stuck on a hatch the menu cannot show; the user cannot return to the style default from the menu.                                          |
| Likelihood   | 3 (Possible): a hatched layer switched to a style with no hatches.                                                                                                    |
| Tier         | medium                                                                                                                                                                |
| Requirements | `REQ-pkg-styles-05`                                                                                                                                                   |
| Red if       | A hatched layer switched to a style with no hatches offers no hatch option to reset it.                                                                               |
| Mutation     | Remove the `existingPattern` append block from `fillOptionsFor` (`packages/styles/src/core/fill-options.ts`), so an override the style does not offer is never added. |
| Verified     | read, 2026-12-06                                                                                                                                                      |
| Status       | tested                                                                                                                                                                |

**Tests**

- unit — `apps/test-pyramid/tests/unit/fill-options.test.ts` — "fillOptionsFor > keeps an inherited
  pattern selectable after a style switch"

### RISK-pkg-styles-19 — The classic palette's two copies drift apart

| Field        | Value                                                                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | visual                                                                                                                                                                                                                                                                   |
| Failure      | The default chrome palette is declared twice, once as the stylesheet's pre-JS fallback and once as the booted classic frame, and nothing ties the two, so a palette edit in one copy leaves the other stale and the first paint and booted frame show different colours. |
| Impact       | 3 (Moderate): the default style shows two palettes, a wrong first paint or a stale booted frame; the app still works, and a one-line edit in the stale copy recovers.                                                                                                    |
| Likelihood   | 2 (Unlikely): only a palette edit that touches one of the two copies reaches it; the shared values agree today, and no ordinary user path writes either copy.                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                   |
| Requirements | —                                                                                                                                                                                                                                                                        |
| Red if       | A shared default-chrome token differs between the pre-JS stylesheet fallback and the booted classic frame for the same theme while the suite is green.                                                                                                                   |
| Mutation     | Change `tokens.css`'s `:root` `--background` from `#f5f6f8` to `#f5f6f9`, so the first paint and the classic chrome disagree.                                                                                                                                            |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                                   |

**Tests**

- unit — `packages/styles/tests/unit/chrome-tokens.test.ts` — "RISK-pkg-styles-19 tokens.css and
  CHROME_BASE.classic agree > matches every shared token in both themes"

### RISK-pkg-styles-20 — The chrome directory and CHROME_SHEETS drift apart

| Field        | Value                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                        |
| Failure      | A sheet is added to `packages/styles/src/chrome/` without a `CHROME_SHEETS` entry, or an entry names no file, so the one ordered list no longer matches the directory and every app's `chromeStyles` omits (or cannot build) a sheet. |
| Impact       | 3 (Moderate): a sheet is silently dropped from every app's concatenation, or a build fails on a missing file; one edit to the constant or the file recovers.                                                                          |
| Likelihood   | 2 (Unlikely): only adding, renaming or removing a chrome sheet reaches it.                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                |
| Requirements | `REQ-pkg-styles-13`                                                                                                                                                                                                                   |
| Red if       | The `.css` stems in `src/chrome/` are not the names `CHROME_SHEETS` lists, in either direction.                                                                                                                                       |
| Mutation     | Add `packages/styles/src/chrome/scratch.css`, or add a `'scratch'` entry to `CHROME_SHEETS` with no file.                                                                                                                             |
| Verified     | probe (`scratch.css` added, then `'scratch'` added to `CHROME_SHEETS`; `pnpm --filter @repo/styles exec vitest run tests/unit/shell-drift.test.ts`, red at the tie's `toEqual`), 2026-12-08                                           |
| Status       | tested                                                                                                                                                                                                                                |

**Tests**

- unit — `packages/styles/tests/unit/shell-drift.test.ts` — "RISK-pkg-styles-20 the chrome directory
  ties to CHROME_SHEETS > holds exactly the sheets CHROME_SHEETS names"
