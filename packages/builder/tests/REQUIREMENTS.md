# Requirements → test traceability

What this package promises its consumers, and where each promise is proven. `@repo/builder` is the
thin shared layer between an app's model and its editor: a builder definition, the JSON guards both
parsers lean on, and the `#p=` payload envelope.

**Tiers.**

| Tier | Tool                          | Location       | Encodes                                      |
| ---- | ----------------------------- | -------------- | -------------------------------------------- |
| Unit | vitest (`node`)               | `tests/unit/`  | The contract below, as pure logic.           |
| —    | both apps' unit suites        | their own apps | The payload envelope is app-facing; see 03.  |
| GUI  | Playwright (Chromium+Firefox) | the apps       | Nothing here — this package renders nothing. |

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — `defineBuilder` is a pass-through

- `defineBuilder(config)` returns the configuration unchanged: it exists so a builder's definition
  has one typed home, not so it can acquire behaviour.
- Anything a builder needs at runtime is carried by its types, not by the call.

### REQ-02 — JSON guards never throw

- `isRecord`, `isHexColor`, `isHexColorList`, `isFiniteNumber` and `isOptionalString` answer a
  question and never raise: they are the first line of defence when reading untrusted JSON (a shared
  link, stored settings).
- Each boundary is exact: `isHexColor` accepts `#rrggbb` and `#rgb` and rejects everything else;
  `isHexColorList` rejects a non-array and any element that is not a colour; `isFiniteNumber`
  rejects `NaN` and `Infinity`; `isOptionalString` accepts `undefined || string` only.

### REQ-03 — The `#p=` payload envelope round-trips

- A model is encoded as base64url of DEFLATE-compressed JSON, and decoding it reproduces the model
  exactly (key order aside).
- A corrupt, truncated or foreign-version payload is reported as invalid rather than partially
  applied. The caller decides what to do — this package never falls back silently.
- Unicode text (labels, notes) survives the round-trip.

## Traceability

| REQ | Suite                                     | Representative tests                                |
| --- | ----------------------------------------- | --------------------------------------------------- |
| 01  | `tests/unit/builder.test.ts`              | `defineBuilder` → identity of the returned object   |
| 02  | `tests/unit/guards.test.ts`               | one `describe` per guard, boundaries both ways      |
| 03  | both apps' `tests/unit/url-state.test.ts` | encode/decode round-trip · invalid payload rejected |

REQ-03 has no unit test here on purpose: the envelope is only meaningful next to an app's model, so
the two app suites (which do have models) pin it.
