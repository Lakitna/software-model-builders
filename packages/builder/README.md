# @repo/builder

The builder adapter contract, plus the URL envelope and JSON guards both builders share.

**Exports.** `Builder<TModel>` and `defineBuilder()` (id, title, model operations, render, URL
codec); `encodeHashPayload()` / `decodeHashPayload()` — base64url of DEFLATE'd JSON, with a plain
base64url fallback so pre-compression links keep working; `isRecord()` / `isHexColor()` /
`isHexColorList()` / `isOptionalString()` — the guards each app's `parseModel` narrows `unknown`
with instead of asserting.

**Invariants.** Encoding writes only the compressed form; decoding tries compressed first, then the
legacy form. There is no format flag — the payload shape is the discriminator. `Builder` carries no
style data and no DOM. The guards carry no per-builder policy: versions, bounds and required fields
belong to the app's own parser.

**Belongs elsewhere.** Anything that paints, persists a preference, or knows a specific model's JSON
shape (each app keeps its own wire format in `src/url-state.ts`).
