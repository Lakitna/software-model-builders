# Risks — svg (`svg`)

The domain-free SVG primitives every renderer and exporter calls: the seed hash, deterministic
noise, text measurement and wrapping, gradient geometry, label drawing and the fill `<defs>`.

Medium+ totals: 7 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk              | Tier   | Kind   | Status |
| ----------------- | ------ | ------ | ------ |
| `RISK-pkg-svg-01` | high   | render | tested |
| `RISK-pkg-svg-02` | medium | render | tested |
| `RISK-pkg-svg-03` | high   | export | tested |
| `RISK-pkg-svg-04` | medium | export | tested |
| `RISK-pkg-svg-05` | medium | render | tested |
| `RISK-pkg-svg-06` | medium | render | tested |
| `RISK-pkg-svg-07` | medium | render | tested |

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
| Verified     | read, 2026-12-01                                                                                                                                                                          |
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
| Likelihood   | 2 (Unlikely): needs a zero-width column at render or export time.                                                                                                                                        |
| Tier         | medium                                                                                                                                                                                                   |
| Requirements | `REQ-pkg-svg-03`                                                                                                                                                                                         |
| Red if       | `wrapToWidth('aaa bbb ccc', 0, font)` returns more than one line, or `wrapToWidth('', 24, font)` returns a non-empty line.                                                                               |
| Mutation     | Delete the `maxWidth <= 0` branch so the function falls through to the word loop.                                                                                                                        |
| Verified     | read, 2026-12-01                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                   |

**Tests**

- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 wrapToWidth > returns each
  paragraph unwrapped for a non-positive width"
- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 wrapToWidth > returns no lines
  for empty text"

- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 round2"
- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 textWidth fallback (no canvas)"
- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 fontSpec"
- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 styleFontSpec / styleFontStack"
- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 titleClearance"
- unit — `packages/svg/tests/unit/text.test.ts` — "RISK-pkg-svg-02 sparkleStar"

### RISK-pkg-svg-03 — A label exports without its face

| Field        | Value                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                            |
| Failure      | `drawLabel` emits its `<text>` without `font-family`, so a downloaded SVG has no page to inherit from and every viewer paints the label in its own fallback face. |
| Impact       | 4 (Major): the exported file does not match the editor and the user notices on inspection; a fresh export is needed after a fix.                                  |
| Likelihood   | 2 (Unlikely): a deliberate refactor of the label builder; every treatment currently names the family.                                                             |
| Tier         | high                                                                                                                                                              |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                                  |
| Red if       | A label text in `plain-halo`, `chip`, `plate` or `bubble` has no `font-family`, or names a family without the style's fallback stack.                             |
| Mutation     | Delete the `'font-family': family` attribute from both `textElement` calls in `drawLabel`.                                                                        |
| Verified     | read, 2026-12-04                                                                                                                                                  |
| Status       | tested                                                                                                                                                            |

**Tests**

- gui — `packages/svg/tests/e2e/label.spec.ts` — "RISK-pkg-svg-03 label text names its face > both
  treatments carry the role family, then the fallback stack"
- gui — `packages/svg/tests/e2e/label.spec.ts` — "RISK-pkg-svg-03 label text names its face > a role
  with no family names the fallback stack alone"

### RISK-pkg-svg-04 — Serialising an element from another document throws

| Field        | Value                                                                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | export                                                                                                                                                                                             |
| Failure      | `serializeSvg` identifies the root with `instanceof SVGSVGElement`, so an element cloned from an iframe or another realm is rejected even though it is a valid SVG document, and the export fails. |
| Impact       | 3 (Moderate): the export is blocked until the user reloads or the clone path changes.                                                                                                              |
| Likelihood   | 2 (Unlikely): the cross-realm path is reached by a cloned or iframe-rendered sheet.                                                                                                                |
| Tier         | medium                                                                                                                                                                                             |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                                                                   |
| Red if       | Serialising an `<svg>` created in another document throws `TypeError`, or the output lacks `xmlns` or the viewBox-derived width/height.                                                            |
| Mutation     | Replace `isSvgRoot`'s structural check with `node instanceof SVGSVGElement`.                                                                                                                       |
| Verified     | read, 2026-12-04                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                             |

**Tests**

- gui — `packages/svg/tests/e2e/markup.spec.ts` — "RISK-pkg-svg-04 / RISK-pkg-svg-05 markup
  helpers > serialises an svg that lives in another realm"

### RISK-pkg-svg-05 — A `none` hatch emits a def it should not, or a needed one is missing

| Field        | Value                                                                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | render                                                                                                                                                                         |
| Failure      | `fillDefsElement` treats `none` as an empty hatch and emits a `<pattern>`, or skips a shape that needs a pattern/gradient, so the def count and the shape references disagree. |
| Impact       | 3 (Moderate): a shape paints an empty hatch or references a missing id; re-picking the fill recovers.                                                                          |
| Likelihood   | 2 (Unlikely): needs a style or shape at the `none` position, which pattern styles ship.                                                                                        |
| Tier         | medium                                                                                                                                                                         |
| Requirements | `REQ-pkg-svg-05`                                                                                                                                                               |
| Red if       | A sheet with one hatched, two gradient and one `none` shape emits four defs, or the def ids do not match the prefixes the fills reference.                                     |
| Mutation     | Remove the `pattern.name !== 'none'` guard in `fillDefsElement`.                                                                                                               |
| Verified     | read, 2026-12-04                                                                                                                                                               |
| Status       | tested                                                                                                                                                                         |

**Tests**

- gui — `packages/svg/tests/e2e/markup.spec.ts` — "RISK-pkg-svg-04 / RISK-pkg-svg-05 markup
  helpers > emits exactly one def per shape that needs one, and none for `none`"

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
| Verified     | read, 2026-12-01                                                                                                                                        |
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
| Verified     | probe (mutated smoothNoise without `/ norm`; pnpm exec vitest run --config tmp/cov-ui-styles-svg/vitest.config.ts, red), 2026-12-04                                                    |
| Status       | tested                                                                                                                                                                                 |

**Tests**

- unit — `packages/svg/tests/unit/noise.test.ts` — "RISK-pkg-svg-07 smoothNoise > is deterministic
  and bounded to [-1, 1]"
- unit — `packages/svg/tests/unit/noise.test.ts` — "RISK-pkg-svg-07 smoothNoise > actually moves"

- unit — `packages/svg/tests/unit/noise.test.ts` — "RISK-pkg-svg-07 mulberry32"
