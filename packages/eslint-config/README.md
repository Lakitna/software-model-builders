# @repo/eslint-config

The one strict, type-aware flat config for the workspace. Presets are used as published; nothing is
switched off to make a diff smaller.

**Exports.** `strictConfig(options)` — the whole lint config, including the `unicorn` and
`typescript-eslint` type-checked rule sets; `StrictConfigOptions` for the per-package knobs.

**Invariants.** Every package's `eslint.config.js` is a one-liner calling this, so a rule change
lands everywhere at once. Boolean identifiers need an `is`/`should`/`has`/`can`/`did` prefix,
including interface properties; wire-format keys (URL model fields, palette names, DOM props) are
the documented exception.

**Belongs elsewhere.** Rule suppressions that are not workspace-wide: use a narrow inline disable
with a reason at the call site.
