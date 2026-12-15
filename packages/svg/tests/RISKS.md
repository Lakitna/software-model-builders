# Risks — svg (`svg`)

The domain-free SVG primitives every renderer and exporter calls: the seed hash, deterministic
noise, text measurement and wrapping, gradient geometry, label drawing and the fill `<defs>`.

Medium+ totals: 17 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk              | Tier   | Kind   | Status   |
| ----------------- | ------ | ------ | -------- |
| `RISK-pkg-svg-01` | high   | render | tested   |
| `RISK-pkg-svg-02` | medium | render | tested   |
| `RISK-pkg-svg-03` | high   | export | tested   |
| `RISK-pkg-svg-04` | medium | export | tested   |
| `RISK-pkg-svg-05` | low    | render | low_risk |
| `RISK-pkg-svg-06` | medium | render | tested   |
| `RISK-pkg-svg-07` | medium | render | tested   |
| `RISK-pkg-svg-08` | high   | render | tested   |
| `RISK-pkg-svg-09` | medium | render | tested   |
| `RISK-pkg-svg-10` | medium | render | tested   |
| `RISK-pkg-svg-11` | medium | render | tested   |
| `RISK-pkg-svg-12` | medium | export | tested   |
| `RISK-pkg-svg-13` | medium | render | tested   |
| `RISK-pkg-svg-14` | medium | export | tested   |
| `RISK-pkg-svg-15` | medium | render | tested   |
| `RISK-pkg-svg-16` | medium | render | tested   |
| `RISK-pkg-svg-17` | high   | render | tested   |
| `RISK-pkg-svg-18` | low    | render | low_risk |
| `RISK-pkg-svg-19` | medium | render | tested   |

### RISK-pkg-svg-01 — The seed hash moves, so every drawing and baseline moves

| Field        | Value                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                    |
| Failure      | `hashNumbers` changes its arithmetic or truncation, so every jitter, sparkle and leader position is seeded differently and the same model renders differently from the file that shipped. |
| Impact       | 4 (Major): both builders' whole visual baseline set moves for an unrelated refactor; the change is recoverable by restoring the hash, but the false red covers every style.               |
| Likelihood   | 2 (Unlikely): only a deliberate edit to the hash reaches it; it is the drawing's seed, not a tunable.                                                                                     |
| Tier         | high                                                                                                                                                                                      |
| Requirements | `REQ-pkg-svg-01`                                                                                                                                                                          |
| Red if       | `hashNumbers([1])` or any pinned seed returns a different value.                                                                                                                          |
| Mutation     | Change `FNV_PRIME` from `16_777_619` to `16_777_621`.                                                                                                                                     |
| Verified     | read, 2026-12-10                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                    |

**Tests**

- unit — `packages/svg/tests/unit/hash.test.ts` — "RISK-pkg-svg-01 hashNumbers > pins the seeded
  values both builders draw with"

### RISK-pkg-svg-02 — A collapsed column wraps one character per line

| Field        | Value                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                   |
| Failure      | `wrapToWidth` treats a zero or negative `maxWidth` as a real width, so an empty or collapsed field hard-breaks every word and emits one character per line instead of returning the paragraph unwrapped. |
| Impact       | 3 (Moderate): the sheet grows or a label becomes a vertical stack; re-editing the text recovers.                                                                                                         |
| Likelihood   | 2 (Unlikely): needs a layout edit that passes a collapsed width or drops the `hasLegend` gate; no shipped caller passes a non-positive width today.                                                      |
| Tier         | medium                                                                                                                                                                                                   |
| Requirements | `REQ-pkg-svg-03`                                                                                                                                                                                         |
| Red if       | `wrapToWidth('aaa bbb\nccc', 0, font)` returns anything but one line per paragraph — nine one-character lines, or the whole input as one line.                                                           |
| Mutation     | Delete the `maxWidth <= 0` branch so the function falls through to the word loop.                                                                                                                        |
| Verified     | read, 2026-12-11                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                   |

**Tests**

- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 wrapToWidth > keeps one line per
  paragraph for a non-positive width"

### RISK-pkg-svg-03 — A label exports without its face

| Field        | Value                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                            |
| Failure      | `drawLabel` emits its `<text>` without `font-family`, so a downloaded SVG has no page to inherit from and every viewer paints the label in its own fallback face. |
| Impact       | 4 (Major): the exported file does not match the editor and the user notices on inspection; a fresh export is needed after a fix.                                  |
| Likelihood   | 2 (Unlikely): a deliberate refactor of the label builder; every treatment currently names the family.                                                             |
| Tier         | high                                                                                                                                                              |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                                  |
| Red if       | A label `<text>` in `plain-halo` or the boxed `chip` / `plate` / `bubble` treatment carries no `font-family` attribute.                                           |
| Mutation     | Delete the `'font-family': family` attribute from both `textElement` calls in `drawLabel`.                                                                        |
| Verified     | read, 2026-12-04                                                                                                                                                  |
| Status       | tested                                                                                                                                                            |

**Tests**

- gui — `packages/svg/tests/e2e/label.spec.ts` — "RISK-pkg-svg-03 label text names its face > both
  treatments carry the role family, then the fallback stack"
- gui — `packages/svg/tests/e2e/label.spec.ts` — "RISK-pkg-svg-03 label text names its face > a role
  with no family names the fallback stack alone"

### RISK-pkg-svg-04 — Serialising an element from another document throws

| Field        | Value                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                        |
| Failure      | `serializeSvg` rejects a root created in another document — an iframe-rendered or cloned sheet — even though it is a valid SVG document, so the export fails. |
| Impact       | 3 (Moderate): the export is blocked until the user reloads or the clone path changes.                                                                         |
| Likelihood   | 2 (Unlikely): the cross-realm path is reached by a cloned or iframe-rendered sheet.                                                                           |
| Tier         | medium                                                                                                                                                        |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                              |
| Red if       | Serialising an `<svg>` created in another document throws `TypeError` instead of serialising the document.                                                    |
| Mutation     | Replace `isSvgRoot`'s structural check with `node instanceof SVGSVGElement`.                                                                                  |
| Verified     | read, 2026-12-04                                                                                                                                              |
| Status       | tested                                                                                                                                                        |

**Tests**

- gui — `packages/svg/tests/e2e/markup.spec.ts` — "RISK-pkg-svg-04 / RISK-pkg-svg-05 markup
  helpers > serialises an svg that lives in another realm"

### RISK-pkg-svg-05 — A `none` hatch emits a pattern it should not

| Field        | Value                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                    |
| Failure      | `fillDefsElement` appends a `<pattern>` for a `none` hatch, so the exported defs carry an unreferenced empty pattern and the def count no longer matches the shapes that paint from them.                 |
| Impact       | 1 (Cosmetic): no shape references the id — `patternReference` maps `none` to the literal `none` and `patternTile('none')` draws an empty path — so nothing paints differently and nothing needs recovery. |
| Likelihood   | 2 (Unlikely): only a deliberate edit that drops the `name !== 'none'` guard reaches it.                                                                                                                   |
| Tier         | low                                                                                                                                                                                                       |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                                                                          |
| Red if       | A sheet with a `none` hatch emits a `<pattern>` for it, so the def count exceeds one def per filled shape.                                                                                                |
| Mutation     | Drop the `pattern.name !== 'none'` guard in `fillDefsElement`, so the `none` hatch falls through to `patternElement`.                                                                                     |
| Verified     | read, 2026-12-11                                                                                                                                                                                          |
| Status       | low_risk                                                                                                                                                                                                  |

**Tests**

### RISK-pkg-svg-06 — The gradient direction flips

| Field        | Value                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                  |
| Failure      | `gradientVector` swaps or negates a sign, so a 0° ramp runs to the bottom instead of the top and every gradient with an explicit direction is mirrored. |
| Impact       | 3 (Moderate): the ramp is visibly wrong; re-picking the direction recovers.                                                                             |
| Likelihood   | 2 (Unlikely): only a maths edit reaches it; the four cardinals and both diagonals are pinned.                                                           |
| Tier         | medium                                                                                                                                                  |
| Requirements | `REQ-pkg-svg-04`                                                                                                                                        |
| Red if       | `gradientVector(0)` is not `{ x1: 0.5, y1: 1, x2: 0.5, y2: 0 }`, or a diagonal does not reach the corners.                                              |
| Mutation     | Negate `dy` in `gradientVector`.                                                                                                                        |
| Verified     | read, 2026-12-10                                                                                                                                        |
| Status       | tested                                                                                                                                                  |

**Tests**

- unit — `packages/svg/tests/unit/gradient.test.ts` — "RISK-pkg-svg-06 gradientVector > maps the
  four cardinal directions to edges of the box"
- unit — `packages/svg/tests/unit/gradient.test.ts` — "RISK-pkg-svg-06 gradientVector > reaches the
  corners on the diagonal, which is the historical look"

### RISK-pkg-svg-07 — The smooth noise leaves its [-1, 1] band

| Field        | Value                                                                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                 |
| Failure      | `smoothNoise` stops normalising its harmonic sum, so a sampled value exceeds 1 and every jittered edge or sparkle offset built from it can jump outside the drawing's intended wobble. |
| Impact       | 3 (Moderate): a wobbly edge or sparkle visibly jumps or leaves the sheet; every style that samples the noise is affected, and restoring the divisor recovers.                          |
| Likelihood   | 2 (Unlikely): only an edit to the noise function reaches it; the one normalisation line is the guard.                                                                                  |
| Tier         | medium                                                                                                                                                                                 |
| Requirements | `REQ-pkg-svg-02`                                                                                                                                                                       |
| Red if       | A sampled `smoothNoise` value is outside [-1, 1].                                                                                                                                      |
| Mutation     | Delete the `/ norm` from the value `smoothNoise` returns.                                                                                                                              |
| Verified     | probe (pnpm exec vitest run --root tmp/probe-svg, red), 2026-12-11                                                                                                                     |
| Status       | tested                                                                                                                                                                                 |

**Tests**

- unit — `packages/svg/tests/unit/noise.test.ts` — "RISK-pkg-svg-07 smoothNoise > is deterministic
  and bounded to [-1, 1]"

### RISK-pkg-svg-08 — The noise stream moves, so every drawing and baseline moves

| Field        | Value                                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                                                                                |
| Failure      | A constants edit to `mulberry32`'s increment or `smoothNoise`'s wave pairs changes the seeded stream, so every jittered edge, sparkle and leader position moves and the same model re-renders differently from the file that shipped. |
| Impact       | 4 (Major): the whole drawing moves and the change is invisible until someone diffs baselines; the only recovery is restoring the constant.                                                                                            |
| Likelihood   | 2 (Unlikely): only a deliberate edit to the noise constants reaches it.                                                                                                                                                               |
| Tier         | high                                                                                                                                                                                                                                  |
| Requirements | `REQ-pkg-svg-02`                                                                                                                                                                                                                      |
| Red if       | `mulberry32(1)()` returns anything but `0.6270739405881613`, or `smoothNoise(99)(1)` returns anything but `-0.3869709494884674`.                                                                                                      |
| Mutation     | Change the increment `0x6d_2b_79_f5` to `0x6d_2b_79_f6` in `mulberry32`.                                                                                                                                                              |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                      |
| Status       | tested                                                                                                                                                                                                                                |

**Tests**

- unit — `packages/svg/tests/unit/noise.test.ts` — "mulberry32 > pins the first sample for seed 1"
- unit — `packages/svg/tests/unit/noise.test.ts` — "RISK-pkg-svg-07 smoothNoise > pins the value at
  t = 1 for seed 99"

### RISK-pkg-svg-09 — An overlong word spills past its line

| Field        | Value                                                                                                                                      |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                     |
| Failure      | `wrapToWidth`'s chunk loop accepts a chunk wider than `maxWidth`, so a URL or compound word spills past the legend column or marker plate. |
| Impact       | 3 (Moderate): a visibly overflowing label in the editor and the export; re-editing the text recovers.                                      |
| Likelihood   | 2 (Unlikely): only a deliberate edit to the chunk condition reaches it; the long token itself is ordinary label text.                      |
| Tier         | medium                                                                                                                                     |
| Requirements | `REQ-pkg-svg-03`                                                                                                                           |
| Red if       | `wrapToWidth('xxxxxxxx', 24, font)` returns a chunk longer than three characters (today `['xxx', 'xxx', 'xx']`).                           |
| Mutation     | Change the chunk condition from `> maxWidth` to `> maxWidth * 2` in `wrapToWidth`.                                                         |
| Verified     | read, 2026-12-11                                                                                                                           |
| Status       | tested                                                                                                                                     |

**Tests**

- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 wrapToWidth > hard-breaks words
  longer than the line"

### RISK-pkg-svg-10 — A multi-word line wraps per character instead of per word

| Field        | Value                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                    |
| Failure      | `wrapToWidth` stops breaking on words, so a multi-word paragraph hard-breaks at the wrong points and every wrapped label or note re-renders with different line geometry. |
| Impact       | 3 (Moderate): the label or note visibly wraps wrong in the editor and the export; re-editing the text recovers.                                                           |
| Likelihood   | 2 (Unlikely): only a deliberate edit to the word loop reaches it.                                                                                                         |
| Tier         | medium                                                                                                                                                                    |
| Requirements | `REQ-pkg-svg-03`                                                                                                                                                          |
| Red if       | `wrapToWidth('aaa bbb ccc', 24, font)` returns anything but `['aaa', 'bbb', 'ccc']`.                                                                                      |
| Mutation     | Replace `paragraph.split(/\s+/u).filter((w) => w !== '')` with `paragraph.split('')`, so the word loop walks single characters.                                           |
| Verified     | read, 2026-12-11                                                                                                                                                          |
| Status       | tested                                                                                                                                                                    |

**Tests**

- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 wrapToWidth > wraps by measured
  width"

### RISK-pkg-svg-11 — A blank line between paragraphs is dropped

| Field        | Value                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                   |
| Failure      | `wrapToWidth` drops the empty-paragraph branch, so a field with blank lines between paragraphs collapses them into one block and the reserved vertical space disappears. |
| Impact       | 3 (Moderate): a multi-paragraph label or note visibly collapses; re-editing the text recovers.                                                                           |
| Likelihood   | 2 (Unlikely): only a deliberate edit to the paragraph loop reaches it.                                                                                                   |
| Tier         | medium                                                                                                                                                                   |
| Requirements | `REQ-pkg-svg-03`                                                                                                                                                         |
| Red if       | `wrapToWidth('a\n\nb', 24, font)` returns anything but `['a', '', 'b']`.                                                                                                 |
| Mutation     | Delete the `if (paragraph === '')` branch in `wrapToWidth`.                                                                                                              |
| Verified     | read, 2026-12-11                                                                                                                                                         |
| Status       | tested                                                                                                                                                                   |

**Tests**

- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 wrapToWidth > keeps blank lines
  as vertical space"

### RISK-pkg-svg-12 — A label names a role family without the fallback stack

| Field        | Value                                                                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                              |
| Failure      | `fontStack` stops appending the style's fallback stack, so a downloaded label whose role family is absent on the viewer's machine falls back to the viewer's own default face instead of the stack. |
| Impact       | 3 (Moderate): the exported label renders in the wrong face where the role family is missing; a fresh export after a fix recovers.                                                                   |
| Likelihood   | 2 (Unlikely): only a deliberate edit to `fontStack` reaches it.                                                                                                                                     |
| Tier         | medium                                                                                                                                                                                              |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                                                                    |
| Red if       | A label `<text>` names only the role family, or a role with no family names an empty stack instead of the fallback alone.                                                                           |
| Mutation     | Make `fontStack` return `role.family` only, dropping the fallback stack.                                                                                                                            |
| Verified     | read, 2026-12-11                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                              |

**Tests**

- gui — `packages/svg/tests/e2e/label.spec.ts` — "RISK-pkg-svg-03 label text names its face > a role
  with no family names the fallback stack alone"
- gui — `packages/svg/tests/e2e/label.spec.ts` — "RISK-pkg-svg-03 label text names its face > both
  treatments carry the role family, then the fallback stack"

### RISK-pkg-svg-13 — A shape that needs a def exports without it

| Field        | Value                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                             |
| Failure      | `fillDefsElement` skips the gradient (or pattern) append, so a filled shape references an id no def declares and paints nothing or an empty hatch. |
| Impact       | 3 (Moderate): a shape paints an empty hatch or references a missing id; re-picking the fill recovers.                                              |
| Likelihood   | 2 (Unlikely): only a deliberate refactor of the append loop reaches it.                                                                            |
| Tier         | medium                                                                                                                                             |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                   |
| Red if       | A sheet with one hatched and two gradient-filled shapes emits fewer than three defs, or the def ids do not match the prefixes the fills reference. |
| Mutation     | Skip the gradient append in `fillDefsElement`, so a gradient-filled shape emits no `<linearGradient>` and its fill points at an absent id.         |
| Verified     | read, 2026-12-11                                                                                                                                   |
| Status       | tested                                                                                                                                             |

**Tests**

- gui — `packages/svg/tests/e2e/markup.spec.ts` — "RISK-pkg-svg-04 / RISK-pkg-svg-05 markup
  helpers > emits exactly one def per shape that needs one, and none for `none`"

### RISK-pkg-svg-14 — A serialised sheet opens without its intrinsic size

| Field        | Value                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | export                                                                                                                                                             |
| Failure      | `serializeSvg` drops the viewBox-derived `width` / `height`, so the downloaded SVG has no intrinsic size and opens at the viewer's default instead of the sheet's. |
| Impact       | 3 (Moderate): the exported file opens at the wrong size in an image context; a fresh export after a fix recovers.                                                  |
| Likelihood   | 2 (Unlikely): only a deliberate refactor of the serialiser reaches it.                                                                                             |
| Tier         | medium                                                                                                                                                             |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                                   |
| Red if       | A serialised sheet whose `<svg>` carries a `viewBox` has no `width` / `height` derived from it.                                                                    |
| Mutation     | Delete the viewBox width/height block in `serializeSvg`.                                                                                                           |
| Verified     | read, 2026-12-11                                                                                                                                                   |
| Status       | tested                                                                                                                                                             |

**Tests**

- gui — `packages/svg/tests/e2e/markup.spec.ts` — "RISK-pkg-svg-04 / RISK-pkg-svg-05 markup
  helpers > serialises an svg that lives in another realm"

### RISK-pkg-svg-15 — The label chip is sized off its text

| Field        | Value                                                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                 |
| Failure      | `drawLabel` sizes the box from anything but `textWidth(text, fontSpec(role, fallback))` plus the treatment's `padX` on each side, so the chip no longer fits its text. |
| Impact       | 3 (Moderate): the chip visibly overflows or pads its text; re-editing recovers.                                                                                        |
| Likelihood   | 2 (Unlikely): only a deliberate edit to the box sizing reaches it.                                                                                                     |
| Tier         | medium                                                                                                                                                                 |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                                       |
| Red if       | A chip label's box width disagrees with the measured `textWidth + 2 × padX`.                                                                                           |
| Mutation     | Size the box with `padX` once instead of on each side (`+ treatment.padX` instead of `* 2`).                                                                           |
| Verified     | read, 2026-12-11                                                                                                                                                       |
| Status       | tested                                                                                                                                                                 |

**Tests**

- gui — `packages/svg/tests/e2e/label.spec.ts` — "RISK-pkg-svg-03 label text names its face > naming
  the family leaves the chip box on the measured width"

### RISK-pkg-svg-16 — The frame draws at the wrong inset from the caller's bounds

| Field        | Value                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                        |
| Failure      | `appendFrame` stops insetting the border by its constants from the caller's bounds, so the wall-art border meets the sheet edge or floats at the wrong inset. |
| Impact       | 3 (Moderate): the exported border is visibly wrong; recovery is the code fix plus a fresh export.                                                             |
| Likelihood   | 2 (Unlikely): only a deliberate edit to the frame geometry reaches it.                                                                                        |
| Tier         | medium                                                                                                                                                        |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                              |
| Red if       | A `double` frame over a 200 × 120 bounds box draws its outer rect at anything but x/y 4 with a 192 × 112 size.                                                |
| Mutation     | Drop the `- 8` from the first frame rect's width in `appendFrame`.                                                                                            |
| Verified     | read, 2026-12-11                                                                                                                                              |
| Status       | tested                                                                                                                                                        |

**Tests**

- gui — `packages/svg/tests/e2e/markup.spec.ts` — "RISK-pkg-svg-04 / RISK-pkg-svg-05 markup
  helpers > derives the frame from the bounds it is given"

### RISK-pkg-svg-17 — The seed hash stops rounding fractional seeds

| Field        | Value                                                                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                                                                                                     |
| Failure      | `hashNumbers` feeds fractional seeds raw, so models seeded with fractional coordinates hash differently and the same model renders differently from the file that shipped. |
| Impact       | 4 (Major): both builders' visual baseline set moves for a subtle refactor; recovery is restoring the rounding.                                                             |
| Likelihood   | 2 (Unlikely): only a deliberate edit to the hash loop reaches it; the trap is that `Math.imul` truncates anyway, so the rounding looks redundant.                          |
| Tier         | high                                                                                                                                                                       |
| Requirements | `REQ-pkg-svg-01`                                                                                                                                                           |
| Red if       | `hashNumbers([-4, 12.6, 99])` returns anything but `3_631_600_435`, or it differs from `hashNumbers([-4, 13, 99])`.                                                        |
| Mutation     | Delete `Math.round` from the seed loop in `hashNumbers`.                                                                                                                   |
| Verified     | read, 2026-12-11                                                                                                                                                           |
| Status       | tested                                                                                                                                                                     |

**Tests**

- unit — `packages/svg/tests/unit/hash.test.ts` — "RISK-pkg-svg-01 hashNumbers > rounds fractional
  seeds and folds negative ones without losing determinism"

### RISK-pkg-svg-18 — Every seed draws the same jitter

| Field        | Value                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------- |
| Kind         | render                                                                                         |
| Failure      | `mulberry32` ignores its seed, so every model and sheet shares one jitter and sparkle pattern. |
| Impact       | 1 (Cosmetic): each drawing still gets a hand-drawn wobble, so nothing a user can see differs.  |
| Likelihood   | 1 (Remote): only a deliberate edit that drops the seed from the state update.                  |
| Tier         | low                                                                                            |
| Requirements | `REQ-pkg-svg-02`                                                                               |
| Red if       | `mulberry32(1)` and `mulberry32(2)` produce the same first samples.                            |
| Mutation     | Replace the seeded state with a constant in `mulberry32`.                                      |
| Verified     | read, 2026-12-11                                                                               |
| Status       | low_risk                                                                                       |

**Tests**

- unit — `packages/svg/tests/unit/noise.test.ts` — "mulberry32 > differs across seeds" → remove

### RISK-pkg-svg-19 — The helpers stop drawing in the SVG namespace, so nothing they emit paints

| Field        | Value                                                                                                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                               |
| Failure      | `svgElement` stops creating elements in the SVG namespace, so every helper's label, def, frame and sparkle stops painting in the editor even though the serialised file still opens. |
| Impact       | 3 (Moderate): the builders' canvases lose their shared decoration until the builder is restored; a code revert recovers.                                                             |
| Likelihood   | 2 (Unlikely): only a deliberate refactor of the element builder reaches it.                                                                                                          |
| Tier         | medium                                                                                                                                                                               |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                                                     |
| Red if       | An element built by `svgElement` reads a namespace other than `SVG_NS`, so it does not paint inside the sheet.                                                                       |
| Mutation     | Replace `document.createElementNS(SVG_NS, tag)` with `document.createElement(tag)` in `svgElement`.                                                                                  |
| Verified     | read, 2026-12-11                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                               |

**Tests**

- gui — `packages/svg/tests/e2e/markup.spec.ts` — "RISK-pkg-svg-04 / RISK-pkg-svg-05 markup
  helpers > emits exactly one def per shape that needs one, and none for `none`"
