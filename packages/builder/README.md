# @repo/builder

The builder adapter contract, plus the URL envelope both builders share.

**Exports.** `Builder<TModel>` and `defineBuilder()` (id, title, model operations, render, URL
codec); `encodeHashPayload()` / `decodeHashPayload()` — base64url of DEFLATE'd JSON, with a plain
base64url fallback so pre-compression links keep working.

**Invariants.** Encoding writes only the compressed form; decoding tries compressed first, then the
legacy form. There is no format flag — the payload shape is the discriminator. `Builder` carries no
style data and no DOM.

**Belongs elsewhere.** Anything that paints, persists a preference, or knows a specific model's JSON
shape (each app keeps its own wire format in `src/url-state.ts`).
