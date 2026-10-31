# Requirements — pkg-builder

### REQ-pkg-builder-01 — `defineBuilder` is a pass-through

- `defineBuilder(config)` returns the configuration unchanged: it exists so a builder's definition
  has one typed home, not so it can acquire behaviour.
- Anything a builder needs at runtime is carried by its types, not by the call.

### REQ-pkg-builder-02 — JSON guards never throw

- `isRecord`, `isHexColor`, `isHexColorList`, `isFiniteNumber` and `isOptionalString` answer a
  question and never raise: they are the first line of defence when reading untrusted JSON (a shared
  link, stored settings).
- Each boundary is exact: `isHexColor` accepts `#rrggbb` and `#rgb` and rejects everything else;
  `isHexColorList` rejects a non-array and any element that is not a colour; `isFiniteNumber`
  rejects `NaN` and `Infinity`; `isOptionalString` accepts `undefined || string` only.

### REQ-pkg-builder-03 — The `#p=` payload envelope round-trips

- A model is encoded as base64url of DEFLATE-compressed JSON, and decoding it reproduces the model
  exactly (key order aside).
- A corrupt, truncated or foreign-version payload is reported as invalid rather than partially
  applied. The caller decides what to do — this package never falls back silently.
- Unicode text (labels, notes) survives the round-trip.
