# Requirements — pkg-builder

### REQ-pkg-builder-01 — `defineBuilder` is a pass-through

- `defineBuilder(config)` returns the configuration unchanged: it exists so a builder's definition
  has one typed home, not so it can acquire behaviour.
- Anything a builder needs at runtime is carried by its types, not by the call.

### REQ-pkg-builder-02 — JSON guards never throw

- `isRecord`, `isHexColor`, `isHexColorList`, `isFiniteNumber`, `isNonEmptyString` and
  `isOptionalString` answer a question and never raise: they are the first line of defence when
  reading untrusted JSON (a shared link, stored settings).
- Each boundary is exact: `isHexColor` accepts only `#rrggbb` in either case and rejects every other
  notation, three-digit shorthand and alpha suffixes included, because the models' own writers emit
  only `#rrggbb`; `isHexColorList` rejects a non-array and any element that is not a colour;
  `isFiniteNumber` rejects `NaN` and `Infinity`; `isNonEmptyString` accepts only a string that is
  non-empty after `trim()`; `isOptionalString` accepts `undefined || string` only.

### REQ-pkg-builder-03 — The `#p=` payload envelope round-trips

- A model is encoded as base64url of DEFLATE-compressed JSON, and decoding it reproduces the model
  exactly (key order aside).
- A corrupt, truncated or foreign-version payload is reported as invalid rather than partially
  applied. The caller decides what to do — this package never falls back silently.
- Unicode text (labels, notes) survives the round-trip.

### REQ-pkg-builder-04 — The shape fill wire vocabulary is validated and elided once

- `readShapeFillFields` reads the optional override fields a shape may carry (`colorCustom`,
  `fillPattern`, `patternColor`, `patternScale`, `gradientColors`, `gradientAngle`) and answers
  `undefined` when any present one is malformed, so a builder rejects the whole payload instead of
  repairing it. An absent field stays absent; fields belonging to the builder are ignored.
- `shapeFillOverrides` is the encoder: colours are lower-cased, a hatch density is clamped and
  elided at 1, and a direction is written only when stops exist and it is not the default diagonal.
- Opacity is deliberately excluded: the pyramid elides its default, the graph always writes one, and
  the mindsets stores one only when present, so each app parses and paints it app-side.
