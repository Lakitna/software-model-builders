# Risks — styles (`styles`)

The fill rule, colour maths, contrast audit, hatch tile and style registry every builder reads. App
style seeds and renderers live in their app's ledger; this file owns the shared contract they cite.

Medium+ totals: 56 tested · 2 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                 | Tier   | Kind           | Status  |
| -------------------- | ------ | -------------- | ------- |
| `RISK-pkg-styles-01` | medium | render         | tested  |
| `RISK-pkg-styles-02` | medium | a11y           | tested  |
| `RISK-pkg-styles-03` | high   | render         | tested  |
| `RISK-pkg-styles-04` | medium | render         | tested  |
| `RISK-pkg-styles-05` | medium | model          | tested  |
| `RISK-pkg-styles-06` | medium | render         | tested  |
| `RISK-pkg-styles-07` | medium | render         | tested  |
| `RISK-pkg-styles-08` | medium | model          | tested  |
| `RISK-pkg-styles-09` | medium | model          | tested  |
| `RISK-pkg-styles-10` | medium | model          | tested  |
| `RISK-pkg-styles-11` | medium | render         | tested  |
| `RISK-pkg-styles-12` | medium | model          | tested  |
| `RISK-pkg-styles-13` | medium | test-integrity | tested  |
| `RISK-pkg-styles-14` | medium | test-integrity | tested  |
| `RISK-pkg-styles-17` | medium | editor         | tested  |
| `RISK-pkg-styles-18` | medium | editor         | tested  |
| `RISK-pkg-styles-19` | medium | visual         | tested  |
| `RISK-pkg-styles-20` | medium | test-integrity | tested  |
| `RISK-pkg-styles-21` | medium | a11y           | tested  |
| `RISK-pkg-styles-22` | medium | a11y           | tested  |
| `RISK-pkg-styles-23` | medium | a11y           | tested  |
| `RISK-pkg-styles-24` | high   | render         | tested  |
| `RISK-pkg-styles-25` | medium | render         | tested  |
| `RISK-pkg-styles-26` | medium | render         | tested  |
| `RISK-pkg-styles-27` | medium | render         | tested  |
| `RISK-pkg-styles-28` | medium | test-integrity | tested  |
| `RISK-pkg-styles-29` | medium | test-integrity | tested  |
| `RISK-pkg-styles-30` | medium | test-integrity | tested  |
| `RISK-pkg-styles-31` | medium | test-integrity | tested  |
| `RISK-pkg-styles-32` | medium | test-integrity | tested  |
| `RISK-pkg-styles-33` | medium | render         | tested  |
| `RISK-pkg-styles-34` | medium | render         | partial |
| `RISK-pkg-styles-35` | medium | render         | tested  |
| `RISK-pkg-styles-36` | medium | editor         | tested  |
| `RISK-pkg-styles-37` | medium | editor         | tested  |
| `RISK-pkg-styles-38` | medium | model          | tested  |
| `RISK-pkg-styles-39` | medium | model          | tested  |
| `RISK-pkg-styles-40` | medium | editor         | tested  |
| `RISK-pkg-styles-41` | medium | model          | tested  |
| `RISK-pkg-styles-42` | medium | model          | tested  |
| `RISK-pkg-styles-43` | medium | model          | tested  |
| `RISK-pkg-styles-44` | medium | model          | tested  |
| `RISK-pkg-styles-45` | medium | model          | tested  |
| `RISK-pkg-styles-46` | medium | a11y           | tested  |
| `RISK-pkg-styles-47` | medium | model          | tested  |
| `RISK-pkg-styles-48` | medium | model          | tested  |
| `RISK-pkg-styles-49` | medium | model          | tested  |
| `RISK-pkg-styles-50` | medium | model          | tested  |
| `RISK-pkg-styles-51` | medium | render         | tested  |
| `RISK-pkg-styles-52` | medium | render         | tested  |
| `RISK-pkg-styles-53` | medium | render         | tested  |
| `RISK-pkg-styles-54` | medium | render         | partial |
| `RISK-pkg-styles-55` | medium | render         | tested  |
| `RISK-pkg-styles-56` | medium | render         | tested  |
| `RISK-pkg-styles-57` | medium | render         | tested  |
| `RISK-pkg-styles-58` | medium | render         | tested  |
| `RISK-pkg-styles-59` | medium | render         | tested  |
| `RISK-pkg-styles-60` | medium | test-integrity | tested  |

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

### RISK-pkg-styles-02 — The contrast style's title pair falls below its 7:1 AAA claim

| Field        | Value                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                                                          |
| Failure      | A palette edit drops the `contrast` style's title-on-ground pair below the 7:1 it promises in either theme while the audit reports no issue, so the shipped High contrast style paints unreadable title text. |
| Impact       | 3 (Moderate): low-vision readers cannot read the pair; switching style or theme recovers, but the shipped look is wrong.                                                                                      |
| Likelihood   | 2 (Unlikely): only a palette edit introduces it; every shipped style currently passes.                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                        |
| Requirements | `REQ-pkg-styles-07`                                                                                                                                                                                           |
| Red if       | `validateStyle(getStyle('contrast'), true)` returns no issue while the title-on-ground pair is below 7:1 in a theme.                                                                                          |
| Mutation     | Set the `contrast` style's light `title` to the light background in `packages/styles/src/core/colors/contrast.ts`.                                                                                            |
| Verified     | read, 2026-12-11                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                        |

**Tests**

- unit — `apps/test-pyramid/tests/unit/validate.test.ts` — "style contrast claims > passes the High
  contrast style at AAA for text"

### RISK-pkg-styles-03 — A missing chrome token paints an invisible control

| Field        | Value                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                |
| Failure      | A style × theme omits a chrome token, so a control that reads it paints transparent, invisible or unstyled in that style.             |
| Impact       | 4 (Major): a core control such as the primary button or the active accent disappears in one style; switching style or theme recovers. |
| Likelihood   | 2 (Unlikely): a style edit; all seven styles ship the whole set today.                                                                |
| Tier         | high                                                                                                                                  |
| Requirements | `REQ-pkg-styles-02`                                                                                                                   |
| Red if       | Any style × theme lacks a base token.                                                                                                 |
| Mutation     | Delete `--accent` from `CHROME_BASE.draftsman.dark`.                                                                                  |
| Verified     | read, 2026-12-11                                                                                                                      |
| Status       | tested                                                                                                                                |

**Tests**

- unit — `packages/styles/tests/unit/chrome-tokens.test.ts` — "RISK-pkg-styles-03 chrome tokens >
  gives every style and theme the whole base token set"

Tier note for the owner, not a re-rate: impact 4 rests on a core control disappearing in one style,
while recovery is an ordinary style or theme switch, so an impact 3 argument also holds. The rating
stays at impact 4 (the task affected is the primary action) unless the owner re-rates it.
`RISK-pkg-styles-24` (the empty-value sibling) shares this note.

### RISK-pkg-styles-04 — A hand-picked colour loses to the style's own cycle

| Field        | Value                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                               |
| Failure      | A shape with a hand-picked colour paints the style's positional hatch instead, so the colour the user chose never reaches the paint. |
| Impact       | 3 (Moderate): the shape is visibly wrong; re-picking the fill or resetting to style default recovers.                                |
| Likelihood   | 3 (Possible): any shape carrying a hand-picked colour under a style whose cycle differs.                                             |
| Tier         | medium                                                                                                                               |
| Requirements | `REQ-pkg-styles-03`                                                                                                                  |
| Red if       | A shape with `colorCustom` still paints the style's hatch.                                                                           |
| Mutation     | Drop the `shape.colorCustom === true` guard from `patternForShape`.                                                                  |
| Verified     | read, 2026-12-11                                                                                                                     |
| Status       | tested                                                                                                                               |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 patternForShape > yields
  nothing once a colour is hand-picked"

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

### RISK-pkg-styles-06 — Adding a stop passes the gradient maximum

| Field        | Value                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                    |
| Failure      | `insertGradientStop` exceeds the maximum of eight stops, so the stop row and the stored `gradientColors` disagree or the renderer stops drawing the ramp. |
| Impact       | 3 (Moderate): the ramp visibly changes or disappears; re-picking the fill recovers.                                                                       |
| Likelihood   | 3 (Possible): every Add press at the bound reaches it.                                                                                                    |
| Tier         | medium                                                                                                                                                    |
| Requirements | `REQ-pkg-styles-03`                                                                                                                                       |
| Red if       | Inserting at eight stops produces nine.                                                                                                                   |
| Mutation     | Remove the `MAX_GRADIENT_STOPS` guard from `insertGradientStop`.                                                                                          |
| Verified     | read, 2026-12-11                                                                                                                                          |
| Status       | tested                                                                                                                                                    |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-06 insertGradientStop > never
  passes the maximum stop count"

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

### RISK-pkg-styles-11 — Shared code reads the wrong canvas ground

| Field        | Value                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                            |
| Failure      | `groundOf` answers a different token, so a painter that asks for the ground paints the ink and every shared decoration lands on the wrong colour. |
| Impact       | 3 (Moderate): the frame, sparkles or a label paints against the wrong colour in every style; switching style does not recover.                    |
| Likelihood   | 2 (Unlikely): only an edit to the accessor reaches it.                                                                                            |
| Tier         | medium                                                                                                                                            |
| Requirements | `REQ-pkg-styles-09`                                                                                                                               |
| Red if       | `groundOf(canvas)` returns anything but `canvas.background`.                                                                                      |
| Mutation     | Make `groundOf` return `canvas.ink`.                                                                                                              |
| Verified     | read, 2026-12-11                                                                                                                                  |
| Status       | tested                                                                                                                                            |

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

### RISK-pkg-styles-13 — A style palette becomes empty in a theme

| Field        | Value                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                  |
| Failure      | The shared colour table loses a palette-based style's light or dark fill list, so that style paints an empty ramp in one theme. |
| Impact       | 3 (Moderate): one style paints an empty ramp; the look changes on inspection, and a code change is needed.                      |
| Likelihood   | 2 (Unlikely): only a palette edit reaches it.                                                                                   |
| Tier         | medium                                                                                                                          |
| Requirements | `REQ-pkg-styles-11`                                                                                                             |
| Red if       | A palette-based style has an empty light or dark fill list.                                                                     |
| Mutation     | Clear `STYLE_COLORS.contrast.fills.light` to `[]`.                                                                              |
| Verified     | read, 2026-12-11                                                                                                                |
| Status       | tested                                                                                                                          |

**Tests**

- unit — `packages/styles/tests/unit/style-colors.test.ts` — "RISK-pkg-styles-13 STYLE_COLORS >
  gives every palette-based style a non-empty light/dark fill palette"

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
| Verified     | read, 2026-12-11                                                                                                                                                             |
| Status       | tested                                                                                                                                                                       |

**Tests**

- unit — `packages/styles/tests/unit/shell-drift.test.ts` — "RISK-pkg-styles-14 the shared shell
  frame is owned once > no builder re-declares a shared frame selector"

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

### RISK-pkg-styles-21 — A solid fill below 3:1 passes the audit

| Field        | Value                                                                                                                                                                             |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                                                              |
| Failure      | The fill-vs-ground check stops reporting a pair below 3:1, so a low-contrast fill ships while the audit stays silent.                                                             |
| Impact       | 3 (Moderate): a low-contrast fill ships in a style whose tokens claim the boundary is drawn elsewhere; changing style recovers for the viewer, but the audit's promise is broken. |
| Likelihood   | 2 (Unlikely): only an edit to the check or the contrast maths reaches it; every shipped style passes today.                                                                       |
| Tier         | medium                                                                                                                                                                            |
| Requirements | `REQ-pkg-styles-07`                                                                                                                                                               |
| Red if       | A white fill on a white ground is not reported by `validateStyleAgainst`.                                                                                                         |
| Mutation     | Make `contrastRatio` return `21` for every pair.                                                                                                                                  |
| Verified     | read, 2026-12-11                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                            |

**Tests**

- unit — `packages/styles/tests/unit/validate.test.ts` — "RISK-pkg-styles-02 validateStyleAgainst >
  reports fills below 3:1 against the ground"

### RISK-pkg-styles-22 — The 7:1 text check stops reporting a failing pair

| Field        | Value                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | a11y                                                                                                                                     |
| Failure      | The strict-text loop stops reporting a pair below 7:1, so a style's text pair drops below the AAA claim while the audit reports nothing. |
| Impact       | 3 (Moderate): unreadable text can ship unnoticed; the audit's promise is broken.                                                         |
| Likelihood   | 2 (Unlikely): only an edit to the text loop reaches it.                                                                                  |
| Tier         | medium                                                                                                                                   |
| Requirements | `REQ-pkg-styles-07`                                                                                                                      |
| Red if       | A text pair below 7:1 in either theme is not reported under strictText.                                                                  |
| Mutation     | Delete the text-pair loop from `validateStyleAgainst`.                                                                                   |
| Verified     | read, 2026-12-11                                                                                                                         |
| Status       | tested                                                                                                                                   |

**Tests**

- unit — `packages/styles/tests/unit/validate.test.ts` — "RISK-pkg-styles-02 validateStyleAgainst >
  reports text pairs below 7:1 when strictText, in both themes"

### RISK-pkg-styles-23 — Strict text applies beyond the contrast style

| Field        | Value                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | a11y                                                                                                                                                                                 |
| Failure      | The strict-text rule applies to styles other than `contrast` (or stops applying to `contrast`), so the audit reports text findings a style never promised or hides the one that did. |
| Impact       | 3 (Moderate): the `?validate-styles` output lies; a real AAA regression hides in noise or a false claim ships.                                                                       |
| Likelihood   | 2 (Unlikely): only an edit to the binding reaches it.                                                                                                                                |
| Tier         | medium                                                                                                                                                                               |
| Requirements | `REQ-pkg-styles-07`                                                                                                                                                                  |
| Red if       | `validateAllStyles()` returns a 7:1 issue from a style other than `contrast`.                                                                                                        |
| Mutation     | Change the `options.strictTextId ?? 'contrast'` fallback in `createValidator` to another id.                                                                                         |
| Verified     | read, 2026-12-11                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                               |

**Tests**

- unit — `packages/styles/tests/unit/validate.test.ts` — "RISK-pkg-styles-02 createValidator > holds
  the `contrast` style to AAA text and no other"

### RISK-pkg-styles-24 — A style × theme ships an empty chrome token

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                         |
| Failure      | A style × theme ships a chrome token whose value is empty, so a control that reads it paints transparent, invisible or unstyled in that style. |
| Impact       | 4 (Major): a core control such as the primary button or the active accent disappears in one style; switching style or theme recovers.          |
| Likelihood   | 2 (Unlikely): a style edit; all seven styles ship the whole set today.                                                                         |
| Tier         | high                                                                                                                                           |
| Requirements | `REQ-pkg-styles-02`                                                                                                                            |
| Red if       | Any style × theme ships a base token whose trimmed value is empty.                                                                             |
| Mutation     | Set `--accent` to an empty string in `CHROME_BASE.draftsman.light`.                                                                            |
| Verified     | read, 2026-12-11                                                                                                                               |
| Status       | tested                                                                                                                                         |

**Tests**

- unit — `packages/styles/tests/unit/chrome-tokens.test.ts` — "RISK-pkg-styles-03 chrome tokens >
  never ships an empty token"

### RISK-pkg-styles-25 — An explicit hatch paints the style's gradient

| Field        | Value                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                    |
| Failure      | A shape with an explicit hatch paints the style's positional gradient instead, so the override the user chose disappears. |
| Impact       | 3 (Moderate): the shape is visibly wrong; re-picking the fill or resetting to style default recovers.                     |
| Likelihood   | 3 (Possible): any shape carrying an explicit hatch under a style whose cycle differs.                                     |
| Tier         | medium                                                                                                                    |
| Requirements | `REQ-pkg-styles-03`                                                                                                       |
| Red if       | A shape with `fillPattern` paints the style's gradient.                                                                   |
| Mutation     | Remove the `shape.fillPattern !== undefined` guard from `gradientForShape`.                                               |
| Verified     | read, 2026-12-11                                                                                                          |
| Status       | tested                                                                                                                    |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 gradientForShape > is
  suppressed by a hand-picked colour or an explicit hatch"

### RISK-pkg-styles-26 — Removing a stop drops the ramp below two

| Field        | Value                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                         |
| Failure      | `removeGradientStop` drops the ramp below the minimum of two stops, so the stored `gradientColors` no longer read as a ramp and the renderer stops drawing it. |
| Impact       | 3 (Moderate): the ramp visibly changes or disappears; re-picking the fill recovers.                                                                            |
| Likelihood   | 3 (Possible): every Remove press at the bound reaches it.                                                                                                      |
| Tier         | medium                                                                                                                                                         |
| Requirements | `REQ-pkg-styles-03`                                                                                                                                            |
| Red if       | Removing at two stops produces one.                                                                                                                            |
| Mutation     | Remove the `MIN_GRADIENT_STOPS` guard from `removeGradientStop`.                                                                                               |
| Verified     | read, 2026-12-11                                                                                                                                               |
| Status       | tested                                                                                                                                                         |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-06 removeGradientStop > never
  goes below two stops"

### RISK-pkg-styles-27 — The ink accessor answers the wrong token

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                         |
| Failure      | `inkOf` answers a different token, so a painter that asks for the ink paints the ground and every shared decoration lands on the wrong colour. |
| Impact       | 3 (Moderate): the frame, sparkles or a label paints against the wrong colour in every style; switching style does not recover.                 |
| Likelihood   | 2 (Unlikely): only an edit to the accessor reaches it.                                                                                         |
| Tier         | medium                                                                                                                                         |
| Requirements | `REQ-pkg-styles-09`                                                                                                                            |
| Red if       | `inkOf(canvas)` returns anything but `canvas.ink`.                                                                                             |
| Mutation     | Make `inkOf` return `canvas.background`.                                                                                                       |
| Verified     | read, 2026-12-11                                                                                                                               |
| Status       | tested                                                                                                                                         |

**Tests**

- unit — `packages/styles/tests/unit/canvas.test.ts` — "RISK-pkg-styles-11 canvas roles > reads the
  ground and ink every painter shares"

### RISK-pkg-styles-28 — A builder re-types its fill palette

| Field        | Value                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                           |
| Failure      | A builder seed goes back to typing its own hex fill array, so the same look has two sources and one of them drifts.      |
| Impact       | 3 (Moderate): one style paints a different ramp in one app; the look changes on inspection, and a code change is needed. |
| Likelihood   | 2 (Unlikely): only a seed edit reaches it.                                                                               |
| Tier         | medium                                                                                                                   |
| Requirements | `REQ-pkg-styles-11`                                                                                                      |
| Red if       | A builder seed types its own hex array instead of reading the shared table.                                              |
| Mutation     | Type `light: ['#ffffff']` into a builder seed's `palette:` block (e.g. `apps/shift-left-right/src/styles/classic.ts`).   |
| Verified     | read, 2026-12-11                                                                                                         |
| Status       | tested                                                                                                                   |

**Tests**

- unit — `packages/styles/tests/unit/style-colors.test.ts` — "RISK-pkg-styles-13 STYLE_COLORS > no
  builder hardcodes a fill palette array"

### RISK-pkg-styles-29 — A builder hardcodes canvas colours

| Field        | Value                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                              |
| Failure      | A builder seed types its own canvas colours instead of reading the shared table, so the same palette has two copies and one of them drifts. |
| Impact       | 3 (Moderate): one style paints a different ground or ink in one app; the look changes on inspection, and a code change is needed.           |
| Likelihood   | 2 (Unlikely): only a seed edit reaches it.                                                                                                  |
| Tier         | medium                                                                                                                                      |
| Requirements | `REQ-pkg-styles-11`                                                                                                                         |
| Red if       | A builder seed types a `background:` hex literal.                                                                                           |
| Mutation     | Type `background: '#ffffff'` into a builder seed's canvas block.                                                                            |
| Verified     | read, 2026-12-29                                                                                                                            |
| Status       | tested                                                                                                                                      |

**Tests**

- unit — `packages/styles/tests/unit/style-colors.test.ts` — "RISK-pkg-styles-13 STYLE_COLORS > no
  builder hardcodes canvas colours"

### RISK-pkg-styles-30 — A palette-based style ships no canvas ground

| Field        | Value                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                           |
| Failure      | A palette-based style's canvas table loses its light or dark `background`, so that style paints a broken or missing ground in one theme. |
| Impact       | 3 (Moderate): the sheet paints without its ground in one theme; switching theme shows it, and a table edit recovers.                     |
| Likelihood   | 2 (Unlikely): only a palette edit reaches it.                                                                                            |
| Tier         | medium                                                                                                                                   |
| Requirements | `REQ-pkg-styles-11`                                                                                                                      |
| Red if       | A palette-based style's light or dark canvas ground is not a hex colour.                                                                 |
| Mutation     | Delete `canvas.dark.background` from a palette-based style's module (e.g. `packages/styles/src/core/colors/bartosz.ts`).                 |
| Verified     | read, 2026-12-11                                                                                                                         |
| Status       | tested                                                                                                                                   |

**Tests**

- unit — `packages/styles/tests/unit/style-colors.test.ts` — "RISK-pkg-styles-13 STYLE_COLORS >
  gives every palette-based style a light/dark canvas ground"

### RISK-pkg-styles-31 — A mindsets seed stops reading a shared colour table

| Field        | Value                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                        |
| Failure      | A mindsets seed stops value-importing its shared colour table (`STYLE_COLORS` or the app's `classicPalette`), so that builder reads a private copy and the two drift. |
| Impact       | 3 (Moderate): the mindsets paints a different palette than the other builders; a code change is needed.                                                               |
| Likelihood   | 2 (Unlikely): only a seed edit reaches it.                                                                                                                            |
| Tier         | medium                                                                                                                                                                |
| Requirements | `REQ-pkg-styles-11`                                                                                                                                                   |
| Red if       | A mindsets seed file value-imports neither `STYLE_COLORS` from `@repo/styles` nor `classicPalette` from a relative `./classic-palette`.                               |
| Mutation     | Change one mindsets seed's `STYLE_COLORS` import specifier from `@repo/styles` to a relative module.                                                                  |
| Verified     | read, 2026-12-11                                                                                                                                                      |
| Status       | tested                                                                                                                                                                |

**Tests**

- unit — `packages/styles/tests/unit/style-colors.test.ts` — "RISK-pkg-styles-13 STYLE_COLORS > the
  mindsets seed files read a shared table, never typed inline"

### RISK-pkg-styles-32 — A chrome sheet stops declaring a shared frame selector

| Field        | Value                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                    |
| Failure      | A chrome sheet drops a rule for a selector the shared frame owns, so every app's shell loses that frame rule and the page frame changes in every builder at once. |
| Impact       | 3 (Moderate): a shared frame rule disappears in every app; moving it back recovers.                                                                               |
| Likelihood   | 2 (Unlikely): a chrome sheet edit; every sheet declares the set today.                                                                                            |
| Tier         | medium                                                                                                                                                            |
| Requirements | `REQ-pkg-styles-12`                                                                                                                                               |
| Red if       | A chrome sheet stops declaring one of the shared frame selectors (`.app-header`, `.toolbar`, `button`, `body`).                                                   |
| Mutation     | Delete the `.app-header` rule from `packages/styles/src/chrome/base.css`.                                                                                         |
| Verified     | read, 2026-12-11                                                                                                                                                  |
| Status       | tested                                                                                                                                                            |

**Tests**

- unit — `packages/styles/tests/unit/shell-drift.test.ts` — "RISK-pkg-styles-14 the shared shell
  frame is owned once > declares each shared frame selector in the chrome sheets"

### RISK-pkg-styles-33 — The sheet is painted below its viewBox

| Field        | Value                                                                                                                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                        |
| Failure      | The sheet loses its intrinsic width and is painted scaled below its viewBox, so the on-screen text and rules no longer match the 1:1 export.                                                                                                                                  |
| Impact       | 3 (Moderate): the canvas stops being WYSIWYG; the export stays correct, and widening the window or reloading restores the 1:1 view.                                                                                                                                           |
| Likelihood   | 2 (Unlikely): only a `max-width` reintroduction in an app's sheet reaches it.                                                                                                                                                                                                 |
| Tier         | medium                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-08`                                                                                                                                                                                                                                                                      |
| Red if       | At a narrow viewport the rendered SVG width drops below its viewBox while the suite is green.                                                                                                                                                                                 |
| Mutation     | Replace `max-width: none` with `max-width: 100vw` on `#pyramid-container svg` in `apps/test-pyramid/src/styles.css`; at the 600 px viewport the rendered width caps to 600 while the viewBox width is 1100, so the case reds at `Math.abs(size.rendered - size.viewBox) < 1`. |
| Verified     | read, 2026-12-30                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                        |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/layout.spec.ts` — "RISK-app-pyr-42 canvas sizing > shows the
  sheet at its intrinsic size and scrolls instead of scaling"

This entry cites the case's rendered-size assertion (`|rendered − viewBox| < 1`), which reds when
the sheet is capped to the column; the case's `hasOverflow` assertion belongs to `RISK-app-pyr-42`,
which cites the same case. The column-shrink half of the old `RISK-pkg-styles-15` (the frame stops
scrolling while the sheet stays 1:1) re-rated to impact 2 and was retired with the 2026-12-11 split.

### RISK-pkg-styles-34 — A hatch's documented tile geometry drifts

| Field        | Value                                                                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                         |
| Failure      | The tile geometry `patternTile` documents — the per-name paths, the dot circle and the density scaling — drifts, so every hatch in every builder is drawn differently from the documented one. |
| Impact       | 3 (Moderate): hatches look wrong everywhere; reverting the geometry recovers.                                                                                                                  |
| Likelihood   | 2 (Unlikely): only an edit to the tile maths reaches it.                                                                                                                                       |
| Tier         | medium                                                                                                                                                                                         |
| Requirements | `REQ-pkg-styles-04`                                                                                                                                                                            |
| Red if       | `patternTile('diag45', 10, 2)` no longer returns the documented path.                                                                                                                          |
| Mutation     | Alter the `d45` path string in `patternTile` (`packages/styles/src/core/fills.ts`).                                                                                                            |
| Verified     | read, 2026-12-30                                                                                                                                                                               |
| Status       | partial                                                                                                                                                                                        |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-07 patternTile > describes
  every hatch at the given tile size"

### RISK-pkg-styles-35 — The chip mask and the painted hatch drift apart

| Field        | Value                                                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                        |
| Failure      | The picker's chip mask stops being built from `patternTile`, so a chip previews a tile the painted shape does not draw and the user picks a fill the renderer will not paint. |
| Impact       | 3 (Moderate): the shape is visibly wrong; re-picking the fill recovers.                                                                                                       |
| Likelihood   | 2 (Unlikely): only an edit to the mask builder reaches it.                                                                                                                    |
| Tier         | medium                                                                                                                                                                        |
| Requirements | `REQ-pkg-styles-04`                                                                                                                                                           |
| Red if       | A chip mask's path differs from the tile `patternTile` describes.                                                                                                             |
| Mutation     | Hard-code a different path in `patternMaskFor` (`packages/styles/src/core/fill-chips.ts`).                                                                                    |
| Verified     | read, 2026-12-11                                                                                                                                                              |
| Status       | tested                                                                                                                                                                        |

**Tests**

- unit — `packages/styles/tests/unit/fill-options.test.ts` — "fillChipsFor hatch masks > draws the
  hatch from the shared tile"

### RISK-pkg-styles-36 — The Gradient tab previews a ramp the press does not write

| Field        | Value                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                                     |
| Failure      | The Gradient tab's stop chips and preview resolve a different ramp than the `Custom gradient` press writes, so the user edits a ramp other than the one the picker showed. |
| Impact       | 3 (Moderate): the shape paints a ramp the user did not see; re-picking the fill recovers.                                                                                  |
| Likelihood   | 2 (Unlikely): only an edit to the chip resolution reaches it.                                                                                                              |
| Tier         | medium                                                                                                                                                                     |
| Requirements | `REQ-pkg-styles-05`                                                                                                                                                        |
| Red if       | The stop chips the Gradient tab shows differ from the stops the press writes.                                                                                              |
| Mutation     | Resolve `customStops` from `styleGradientAt(context.fills, 0)` instead of `shownGradient` in `fillChipsFor`.                                                               |
| Verified     | read, 2026-12-30                                                                                                                                                           |
| Status       | tested                                                                                                                                                                     |

**Tests**

- unit — `packages/styles/tests/unit/fill-options.test.ts` — "fillChipsFor gradient seed > shows the
  style gradient at the shape index when the style is gradient-filled"

### RISK-pkg-styles-37 — Re-pressing Custom gradient replaces the shape's own stops

| Field        | Value                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                  |
| Failure      | Re-pressing `Custom gradient` replaces the shape's own stops with a fresh seed, so the ramp the user authored is lost on a no-op press. |
| Impact       | 3 (Moderate): an authored ramp disappears; re-authoring recovers.                                                                       |
| Likelihood   | 2 (Unlikely): only an edit to the press path reaches it.                                                                                |
| Tier         | medium                                                                                                                                  |
| Requirements | `REQ-pkg-styles-05`                                                                                                                     |
| Red if       | A shape's own stops do not survive a re-press of `Custom gradient`.                                                                     |
| Mutation     | In `applyFillChoiceToShape`'s `customGradient` branch, always write `gradientSeedStops(context.colour)`.                                |
| Verified     | read, 2026-12-11                                                                                                                        |
| Status       | tested                                                                                                                                  |

**Tests**

- unit — `packages/styles/tests/unit/fill-options.test.ts` — "applyFillChoiceToShape keeps own
  stops > keeps the own stops and angle of a solid policy shape when Custom gradient is re-pressed"

### RISK-pkg-styles-38 — getStyle resolves a known id to the wrong style

| Field        | Value                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                               |
| Failure      | `getStyle` returns the wrong style for a registered id, so every `#s=` link or stored choice paints the wrong look. |
| Impact       | 3 (Moderate): the page shows the wrong look; clearing `#s=` or reloading recovers.                                  |
| Likelihood   | 2 (Unlikely): only an edit to the lookup reaches it.                                                                |
| Tier         | medium                                                                                                              |
| Requirements | `REQ-pkg-styles-01`                                                                                                 |
| Red if       | `getStyle('toon')` returns anything other than the registered `toon` style.                                         |
| Mutation     | Make `createStyleRegistry`'s `getStyle` always return the fallback.                                                 |
| Verified     | read, 2026-12-11                                                                                                    |
| Status       | tested                                                                                                              |

**Tests**

- unit — `packages/styles/tests/unit/registry.test.ts` — "RISK-pkg-styles-05 style registry >
  resolves known ids"

### RISK-pkg-styles-39 — isValidStyleId rejects a valid id

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                    |
| Failure      | `isValidStyleId` rejects a registered id, so the shell treats a valid `#s=` as invalid and the link falls back to classic instead of the style it names. |
| Impact       | 3 (Moderate): a shared link opens as classic; clearing `#s=` recovers.                                                                                   |
| Likelihood   | 2 (Unlikely): only an edit to the validator reaches it.                                                                                                  |
| Tier         | medium                                                                                                                                                   |
| Requirements | `REQ-pkg-styles-01`                                                                                                                                      |
| Red if       | `isValidStyleId('toon')` is false.                                                                                                                       |
| Mutation     | Make `isValidStyleId` always return false.                                                                                                               |
| Verified     | read, 2026-12-11                                                                                                                                         |
| Status       | tested                                                                                                                                                   |

**Tests**

- unit — `packages/styles/tests/unit/registry.test.ts` — "RISK-pkg-styles-05 style registry >
  validates ids, undefined-safe"

### RISK-pkg-styles-40 — A preset swatch stores a colour the model cannot hold

| Field        | Value                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | editor                                                                                                                                                            |
| Failure      | The preset row stops normalizing the colours it offers, so a swatch click writes an un-normalized colour into the model and the field or the renderer refuses it. |
| Impact       | 3 (Moderate): a malformed colour reaches the model; re-picking the colour recovers.                                                                               |
| Likelihood   | 2 (Unlikely): only an edit to the preset assembly reaches it.                                                                                                     |
| Tier         | medium                                                                                                                                                            |
| Requirements | `REQ-pkg-styles-05`                                                                                                                                               |
| Red if       | A preset swatch's colour is not a normalized `#rrggbb`.                                                                                                           |
| Mutation     | Drop the `normalizeHex` call in `presetSwatchesFor` (`packages/styles/src/core/presets.ts`).                                                                      |
| Verified     | read, 2026-12-11                                                                                                                                                  |
| Status       | tested                                                                                                                                                            |

**Tests**

- unit — `packages/styles/tests/unit/fill-options.test.ts` — "presetSwatchesFor > normalizes every
  colour it offers, so a model can never receive junk"

### RISK-pkg-styles-41 — The hsl↔rgb conversion drifts

| Field        | Value                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                               |
| Failure      | The hsl↔rgb conversion drifts from the documented agreement, so the picker's HSL tab shows a different colour than the RGB tab and the model stores a colour the user did not pick. |
| Impact       | 3 (Moderate): a picked colour is visibly wrong; re-picking recovers.                                                                                                                |
| Likelihood   | 2 (Unlikely): only an edit to the conversion reaches it.                                                                                                                            |
| Tier         | medium                                                                                                                                                                              |
| Requirements | `REQ-pkg-styles-06`                                                                                                                                                                 |
| Red if       | A documented `hsl()` string no longer converts to its agreed `#rrggbb`.                                                                                                             |
| Mutation     | Rotate the hue in `hslToRgb` (`packages/styles/src/core/color-conversions.ts`).                                                                                                     |
| Verified     | read, 2026-12-11                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                              |

**Tests**

- unit — `packages/styles/tests/unit/color.test.ts` — "parseColorString > accepts hsl() with commas
  or spaces, with or without %"

### RISK-pkg-styles-42 — The factory drops a seed's layout override

| Field        | Value                                                                                                                                                                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                                                                                                                                                                                      |
| Failure      | The factory stops merging a seed's layout over the base, so a style loses its custom layout numbers and its sheet shortens or reflows.                                                                                                                                                     |
| Impact       | 3 (Moderate): the sheet renders at the wrong layout; restoring the merge recovers.                                                                                                                                                                                                         |
| Likelihood   | 2 (Unlikely): only an edit to the factory reaches it.                                                                                                                                                                                                                                      |
| Tier         | medium                                                                                                                                                                                                                                                                                     |
| Requirements | `REQ-pkg-styles-10`                                                                                                                                                                                                                                                                        |
| Red if       | A seed's `layout` does not win over the vocabulary's `baseLayout`.                                                                                                                                                                                                                         |
| Mutation     | Drop `seed.layout` from the `Object.assign(structuredClone(vocabulary.baseLayout), seed.layout)` merge in `createStyleFactory` (for example return `layout: structuredClone(vocabulary.baseLayout)`); the layout case reds at `expect(style.layout).toEqual({ width: 100, padding: 40 })`. |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                                                                                                     |

**Tests**

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "createStyleFactory > merges layout
  over baseLayout, the seed winning"

### RISK-pkg-styles-43 — A seed resolves the wrong recipe

| Field        | Value                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| Kind         | model                                                                                                                    |
| Failure      | A seed that names a recipe resolves the classic treatment instead, so the style paints the wrong fills, jitter or frame. |
| Impact       | 3 (Moderate): the style's look is visibly wrong; restoring the lookup recovers.                                          |
| Likelihood   | 2 (Unlikely): only an edit to the factory reaches it.                                                                    |
| Tier         | medium                                                                                                                   |
| Requirements | `REQ-pkg-styles-10`                                                                                                      |
| Red if       | A seed with a named recipe is assembled from the classic treatment.                                                      |
| Mutation     | Ignore `seed.recipe` in `createStyleFactory` and always use `vocabulary.classicTreatment`.                               |
| Verified     | read, 2026-12-11                                                                                                         |
| Status       | tested                                                                                                                   |

**Tests**

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "createStyleFactory > uses the named
  recipe when the seed has one"

### RISK-pkg-styles-44 — The factory alters a style's resolved chrome

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                     |
| Failure      | The factory stops taking the vocabulary's resolved chrome verbatim, so a style's UI tokens change on the way through and its chrome diverges from what the seed declared. |
| Impact       | 3 (Moderate): the style's chrome (accent, background) paints wrong; restoring the pass-through recovers.                                                                  |
| Likelihood   | 2 (Unlikely): only an edit to the factory reaches it.                                                                                                                     |
| Tier         | medium                                                                                                                                                                    |
| Requirements | `REQ-pkg-styles-10`                                                                                                                                                       |
| Red if       | The assembled style's chrome is not the vocabulary's `chrome(seed)` object.                                                                                               |
| Mutation     | Spread an override over `vocabulary.chrome(seed)` in `createStyleFactory`.                                                                                                |
| Verified     | read, 2026-12-11                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |

**Tests**

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "createStyleFactory > takes the
  vocabulary chrome verbatim"

### RISK-pkg-styles-45 — A seed's font override is dropped

| Field        | Value                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                         |
| Failure      | The factory stops carrying a seed's fonts, so a style paints its fallback stack instead of its own typefaces. |
| Impact       | 3 (Moderate): the style's look changes everywhere it is used; restoring the mapping recovers.                 |
| Likelihood   | 2 (Unlikely): only an edit to the factory reaches it.                                                         |
| Tier         | medium                                                                                                        |
| Requirements | `REQ-pkg-styles-10`                                                                                           |
| Red if       | A seed that declares fonts assembles with none.                                                               |
| Mutation     | Return `[]` for fonts in `createStyleFactory`.                                                                |
| Verified     | read, 2026-12-11                                                                                              |
| Status       | tested                                                                                                        |

**Tests**

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "createStyleFactory > keeps the seed
  fonts when it has some"

### RISK-pkg-styles-46 — The vocabulary-bound validator reports nothing

| Field        | Value                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | a11y                                                                                                                                                                                 |
| Failure      | The vocabulary-bound validator stops binding the app's adapters to the shared audit, so `validateStyle` reports nothing for a failing pair and every app's contrast check is silent. |
| Impact       | 3 (Moderate): a contrast regression can ship unnoticed because the audit reports nothing.                                                                                            |
| Likelihood   | 2 (Unlikely): only an edit to the binding reaches it.                                                                                                                                |
| Tier         | medium                                                                                                                                                                               |
| Requirements | `REQ-pkg-styles-10`                                                                                                                                                                  |
| Red if       | `createStyleValidator`'s validator reports no issue for a pair that fails 7:1 under strictText.                                                                                      |
| Mutation     | Bind empty callbacks in `createStyleValidator` (`fillList: () => undefined`, `textPairList: () => []`).                                                                              |
| Verified     | read, 2026-12-11                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                               |

**Tests**

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "createStyleValidator > binds the
  vocabulary adapters to the shared audit"

### RISK-pkg-styles-47 — A recipe-less seed resolves a non-classic treatment

| Field        | Value                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                         |
| Failure      | A seed that names no recipe resolves a treatment other than the vocabulary's classic, so the default look of a style changes. |
| Impact       | 3 (Moderate): a style paints the wrong fills or frame; restoring the fallback recovers.                                       |
| Likelihood   | 2 (Unlikely): only an edit to the factory reaches it.                                                                         |
| Tier         | medium                                                                                                                        |
| Requirements | `REQ-pkg-styles-10`                                                                                                           |
| Red if       | A seed without a recipe is assembled from a treatment other than `classicTreatment`.                                          |
| Mutation     | In `createStyleFactory`, fall back to `RECIPES.toon` instead of `vocabulary.classicTreatment`.                                |
| Verified     | read, 2026-12-11                                                                                                              |
| Status       | tested                                                                                                                        |

**Tests**

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "createStyleFactory > uses the
  vocabulary classic treatment when the seed names no recipe"

### RISK-pkg-styles-48 — A seed's stroke override is dropped

| Field        | Value                                                                                                                                                                                                                                                                                         |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                         |
| Failure      | The factory stops merging a seed's stroke over the vocabulary, so a style loses its custom stroke numbers.                                                                                                                                                                                    |
| Impact       | 3 (Moderate): the style renders with the wrong stroke; restoring the merge recovers.                                                                                                                                                                                                          |
| Likelihood   | 2 (Unlikely): only an edit to the factory reaches it.                                                                                                                                                                                                                                         |
| Tier         | medium                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-pkg-styles-10`                                                                                                                                                                                                                                                                           |
| Red if       | A seed's `stroke` does not win over the vocabulary's.                                                                                                                                                                                                                                         |
| Mutation     | Drop `seed.stroke` from the `Object.assign(structuredClone(vocabulary.stroke), seed.stroke)` merge in `createStyleFactory` (for example return `stroke: structuredClone(vocabulary.stroke)`); the roles-and-stroke case reds at `expect(style.stroke).toEqual({ outline: 0, separator: 5 })`. |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                                        |

**Tests**

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "createStyleFactory > merges roles and
  stroke the same way"

### RISK-pkg-styles-49 — A seed's roles override is dropped

| Field        | Value                                                                                                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                                                                                                                                                             |
| Failure      | The factory stops merging a seed's roles over the vocabulary, so a style loses its custom typography (the per-style title size is the shared reference the other builders copy) and every sheet reflows.                                                                                          |
| Impact       | 3 (Moderate): the style renders with the wrong typography; restoring the merge recovers.                                                                                                                                                                                                          |
| Likelihood   | 2 (Unlikely): only an edit to the factory reaches it.                                                                                                                                                                                                                                             |
| Tier         | medium                                                                                                                                                                                                                                                                                            |
| Requirements | `REQ-pkg-styles-10`                                                                                                                                                                                                                                                                               |
| Red if       | A seed's `roles` do not win over the vocabulary's.                                                                                                                                                                                                                                                |
| Mutation     | Drop `seed.roles` from the `Object.assign(structuredClone(vocabulary.roles), seed.roles)` merge in `createStyleFactory` (for example return `roles: structuredClone(vocabulary.roles)`); the roles-and-stroke case reds at `expect(style.typography.roles).toEqual({ title: seedTitle, label })`. |
| Verified     | read, 2026-12-19                                                                                                                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                                                                                                                            |

**Tests**

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "createStyleFactory > merges roles and
  stroke the same way"

### RISK-pkg-styles-50 — The style id list or its order drifts

| Field        | Value                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | model                                                                                                                                                   |
| Failure      | `STYLE_MENU` drifts from the seven public ids in menu order, so a shared `#s=` stops meaning the same look in every builder and the menu order changes. |
| Impact       | 3 (Moderate): a stored link opens as classic and the menu reorders; reverting the list recovers.                                                        |
| Likelihood   | 2 (Unlikely): only an edit to the constant reaches it.                                                                                                  |
| Tier         | medium                                                                                                                                                  |
| Requirements | `REQ-pkg-styles-10`                                                                                                                                     |
| Red if       | `STYLE_MENU` is not the seven ids in the documented order.                                                                                              |
| Mutation     | Rename or reorder an id in `STYLE_MENU` (`packages/styles/src/core/style-menu.ts`).                                                                     |
| Verified     | read, 2026-12-11                                                                                                                                        |
| Status       | tested                                                                                                                                                  |

**Tests**

- unit — `packages/styles/tests/unit/style-factory.test.ts` — "STYLE_MENU > is the seven ids in the
  documented order"

### RISK-pkg-styles-51 — A shape's own hatch loses to the style's cycle

| Field        | Value                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                         |
| Failure      | A shape with its own explicit hatch paints the style's positional cycle entry instead, so the hatch the user chose disappears. |
| Impact       | 3 (Moderate): the shape is visibly wrong; re-picking the fill recovers.                                                        |
| Likelihood   | 3 (Possible): any shape carrying an explicit hatch under a style whose cycle differs.                                          |
| Tier         | medium                                                                                                                         |
| Requirements | `REQ-pkg-styles-03`                                                                                                            |
| Red if       | A shape with `fillPattern` paints the style's cycle hatch.                                                                     |
| Mutation     | In `patternForShape`, always return `stylePatternAt(fills, index, ink, shape.patternColor)`.                                   |
| Verified     | read, 2026-12-11                                                                                                               |
| Status       | tested                                                                                                                         |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 patternForShape > uses the
  shape's own hatch, tinted by its patternColor, over the style cycle"

### RISK-pkg-styles-52 — A shape's own gradient stops lose to the cycle hatch

| Field        | Value                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                        |
| Failure      | A shape with its own gradient stops paints the style's positional hatch instead, so the stops the user authored never appear. |
| Impact       | 3 (Moderate): the shape is visibly wrong; re-picking the fill recovers.                                                       |
| Likelihood   | 3 (Possible): any shape carrying stops under a pattern style.                                                                 |
| Tier         | medium                                                                                                                        |
| Requirements | `REQ-pkg-styles-03`                                                                                                           |
| Red if       | A shape with `gradientColors` paints the style's cycle hatch.                                                                 |
| Mutation     | Remove the `shape.fillPattern === undefined && shape.gradientColors !== undefined` early return from `patternForShape`.       |
| Verified     | read, 2026-12-11                                                                                                              |
| Status       | tested                                                                                                                        |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "RISK-pkg-styles-04 patternForShape > yields
  nothing when the shape carries its own gradient stops, but keeps an explicit hatch"

### RISK-pkg-styles-53 — The hatch density clamp drifts

| Field        | Value                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                               |
| Failure      | The hatch density stops clamping to the shared `0.5`–`3` of the style's tile, so a stored scale turns the hatch into texture or drops its last line. |
| Impact       | 3 (Moderate): the hatch stops reading as one; re-picking the fill recovers.                                                                          |
| Likelihood   | 2 (Unlikely): a foreign or stale scale value, or an edit to the clamp, reaches it.                                                                   |
| Tier         | medium                                                                                                                                               |
| Requirements | `REQ-pkg-styles-03`                                                                                                                                  |
| Red if       | `clampPatternScale(0.1)` returns `0.1` instead of the minimum, or `clampPatternScale(9)` returns `9` instead of the maximum.                         |
| Mutation     | Remove the bounds from `clampPatternScale`.                                                                                                          |
| Verified     | read, 2026-12-11                                                                                                                                     |
| Status       | tested                                                                                                                                               |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "clampPatternScale > holds the multiplier
  inside its bounds, to two decimals"

### RISK-pkg-styles-54 — The style's positional cycle reads the wrong entry

| Field        | Value                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                      |
| Failure      | `stylePatternAt` or `styleGradientAt` reads the wrong cycle entry for a position, so every hatched or gradient shape paints the wrong fill. |
| Impact       | 3 (Moderate): shapes paint the wrong cycle entry in every pattern or gradient style; switching style or re-picking recovers.                |
| Likelihood   | 2 (Unlikely): only an edit to the cycle lookup reaches it.                                                                                  |
| Tier         | medium                                                                                                                                      |
| Requirements | `REQ-pkg-styles-03`                                                                                                                         |
| Red if       | `stylePatternAt(PATTERN_FILLS, 4, INK)` returns the first entry instead of the wrapped one.                                                 |
| Mutation     | In `stylePatternAt`, read `fills.patterns[0]` instead of `fills.patterns[index % fills.patterns.length]`.                                   |
| Verified     | read, 2026-12-30                                                                                                                            |
| Status       | partial                                                                                                                                     |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "stylePatternAt > wraps the cycle, and falls
  back to ink when the pattern carries no colour"

### RISK-pkg-styles-55 — The positional palette paints the wrong colour

| Field        | Value                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                        |
| Failure      | The positional palette resolution reads the wrong index, so a shape paints a different ramp colour than its position demands. |
| Impact       | 3 (Moderate): shapes paint the wrong ramp colour; re-picking the fill recovers.                                               |
| Likelihood   | 2 (Unlikely): only an edit to the palette lookup reaches it.                                                                  |
| Tier         | medium                                                                                                                        |
| Requirements | `REQ-pkg-styles-03`                                                                                                           |
| Red if       | A shape at a non-zero index paints the palette's first colour.                                                                |
| Mutation     | In `fillForShape`, resolve `palette[0]` instead of `palette[index % palette.length]`.                                         |
| Verified     | read, 2026-12-11                                                                                                              |
| Status       | tested                                                                                                                        |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "fillForShape > uses the style's palette
  positionally, then the stored colour as the floor"

### RISK-pkg-styles-56 — A data-coloured style skips the hatches too

| Field        | Value                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                     |
| Failure      | A `colorSource: 'data'` style stops painting hatches, so a classic shape with a hatch keeps the stored colour and the hatch never appears. |
| Impact       | 3 (Moderate): the shape loses its hatch; switching style or re-picking recovers.                                                           |
| Likelihood   | 2 (Unlikely): only an edit to the fill resolution reaches it.                                                                              |
| Tier         | medium                                                                                                                                     |
| Requirements | `REQ-pkg-styles-03`                                                                                                                        |
| Red if       | A hatched shape under a data-coloured style resolves to its stored colour instead of the hatch reference.                                  |
| Mutation     | In `fillForShape`, return `shape.color` early when `palette === undefined`.                                                                |
| Verified     | read, 2026-12-11                                                                                                                           |
| Status       | tested                                                                                                                                     |

**Tests**

- unit — `packages/styles/tests/unit/fills.test.ts` — "fillForShape > treats a data-coloured style
  as \"skip the palette\", not \"skip the fills\""

### RISK-pkg-styles-57 — One builder retypes a style's title size

| Field        | Value                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                                                             |
| Failure      | One builder retypes a style's title size so the same style's title drifts between apps.                                                                                                                            |
| Impact       | 3 (Moderate): the same style's title size differs in one builder; switching style or rebuilding recovers.                                                                                                          |
| Likelihood   | 2 (Unlikely): only a seed or vocabulary edit that re-types the number reaches it; every shipped style currently reads the shared table.                                                                            |
| Tier         | medium                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-styles-14`                                                                                                                                                                                                |
| Red if       | An app's `title` role declaration carries a numeric `size:` literal instead of a `STYLE_TITLE_SIZES` reference.                                                                                                    |
| Mutation     | Replace `STYLE_TITLE_SIZES.toon` with `21` in `apps/test-pyramid/src/styles/toon.ts`; `every app title role takes its size from STYLE_TITLE_SIZES, never a numeric literal` reds at the numeric-literal assertion. |
| Verified     | read, 2026-12-22                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                             |

**Tests**

- unit — `packages/styles/tests/unit/title-size.test.ts` — "RISK-pkg-styles-57 STYLE_TITLE_SIZES >
  every app title role takes its size from STYLE_TITLE_SIZES, never a numeric literal"

### RISK-pkg-styles-58 — The shared title-size table drifts from the recorded style sizes

| Field        | Value                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                     |
| Failure      | `STYLE_TITLE_SIZES` drops a style key, gains an unknown key or holds a size other than its recorded value, so a style has no shared title size or every builder paints its title at a changed size.        |
| Impact       | 3 (Moderate): the sheet title paints at the wrong size in every builder; correcting the table recovers.                                                                                                    |
| Likelihood   | 2 (Unlikely): a table edit is the only path in; the case reads the table against the recorded sizes on every run.                                                                                          |
| Tier         | medium                                                                                                                                                                                                     |
| Requirements | `REQ-pkg-styles-14`                                                                                                                                                                                        |
| Red if       | `STYLE_TITLE_SIZES` keys are not exactly `STYLE_MENU`, or a style's size is not its recorded positive value.                                                                                               |
| Mutation     | Change `STYLE_TITLE_SIZES.toon` from `22` to `21` in `packages/styles/src/core/title-size.ts`; `keys exactly the STYLE_MENU ids, each a positive recorded title size` reds at `EXPECTED_TITLE_SIZES.toon`. |
| Verified     | read, 2026-12-22                                                                                                                                                                                           |
| Status       | tested                                                                                                                                                                                                     |

**Tests**

- unit — `packages/styles/tests/unit/title-size.test.ts` — "RISK-pkg-styles-57 STYLE_TITLE_SIZES >
  keys exactly the STYLE_MENU ids, each a positive recorded title size"

### RISK-pkg-styles-59 — An app reads a local title-size table instead of the shared value import

| Field        | Value                                                                                                                                                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                                                                          |
| Failure      | An app file that declares a title role defines its own `STYLE_TITLE_SIZES` or type-imports the table instead of value-importing it from `@repo/styles`, so that builder's title size no longer follows the shared values and drifts from the other builders.                                    |
| Impact       | 3 (Moderate): the same style's title size differs in one builder; a code fix and rebuild recover.                                                                                                                                                                                               |
| Likelihood   | 2 (Unlikely): only an app edit that shadows or type-imports the table reaches it; every shipped file value-imports it today.                                                                                                                                                                    |
| Tier         | medium                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-styles-14`                                                                                                                                                                                                                                                                             |
| Red if       | An app file that declares a title role does not value-import `STYLE_TITLE_SIZES` from `@repo/styles` (it defines a local copy or imports it only as a type).                                                                                                                                    |
| Mutation     | In `apps/test-pyramid/src/styles/toon.ts`, remove `STYLE_TITLE_SIZES` from the `@repo/styles` value import and declare a local `const STYLE_TITLE_SIZES = { toon: 21 }` for the title role; `every app file that declares a title role value-imports STYLE_TITLE_SIZES from @repo/styles` reds. |
| Verified     | read, 2026-12-22                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                          |

**Tests**

- unit — `packages/styles/tests/unit/title-size.test.ts` — "RISK-pkg-styles-57 STYLE_TITLE_SIZES >
  every app file that declares a title role value-imports STYLE_TITLE_SIZES from @repo/styles"

### RISK-pkg-styles-60 — A scaffold seed stops value-importing the shared colour table

| Field        | Value                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                                                         |
| Failure      | A scaffold-shaped builder's `src/style.ts` seed stops value-importing `STYLE_COLORS` from `@repo/styles` (a comment or type-only import reads no table), so that builder keeps a private copy of the classic palette and drifts from the shared table. |
| Impact       | 3 (Moderate): a scaffolded builder paints a different palette than the shared classic; a code fix and rebuild recover.                                                                                                                                 |
| Likelihood   | 2 (Unlikely): only a scaffold seed edit reaches it; no scaffold-shaped app is committed today, and the case discovers every one in `apps/` on each run.                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                                 |
| Requirements | `REQ-pkg-styles-11`                                                                                                                                                                                                                                    |
| Red if       | A scaffold `src/style.ts` seed does not value-import `STYLE_COLORS` from `@repo/styles`.                                                                                                                                                               |
| Mutation     | Add a scaffold-shaped `apps/zz-probe/src/style.ts` seed whose only mention of `STYLE_COLORS` is a comment, so the case discovers it and its value-import assertion reds.                                                                               |
| Verified     | read, 2026-12-29                                                                                                                                                                                                                                       |
| Status       | tested                                                                                                                                                                                                                                                 |

**Tests**

- unit — `packages/styles/tests/unit/style-colors.test.ts` — "RISK-pkg-styles-13 STYLE_COLORS > a
  scaffold seed value-imports STYLE_COLORS from @repo/styles"
