# Requirements → test traceability

What `@repo/eslint-config` promises: one `strictConfig()` every workspace member spreads, so linting
means the same thing in every package and app.

**Tiers.**

| Tier | Tool        | Location | Encodes                                      |
| ---- | ----------- | -------- | -------------------------------------------- |
| —    | none        | —        | A ruleset is proven by the code it lints.    |
| —    | `pnpm lint` | —        | Every member lints through it on every gate. |

**Why no tests here.** The factory's output is a rules array. A test would assert the array equals
itself; the meaningful assertion is "does this codebase pass", which `pnpm lint` makes on every gate
— including the root lint of files no package owns.

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — All the rules

- The factory composes `@eslint/js` **all**, `unicorn` recommended and `typescript-eslint` **all**
  (twice: source/tests, and config files when a Node tsconfig is supplied).
- Where a default fights this codebase, the rule is switched `off` with a one-line reason. Options
  are not hand-tuned: the repo's rule is "on or off", not "on, but with these knobs" — the typed
  `max-params` is the single documented exception, because its limit is a measured signal.

### REQ-02 — Domains that cannot be typed by the ruleset

- Domain-hostile defaults (magic numbers for geometry, key sorting, one-var, `no-ternary`, …) are
  off for the whole repo, with reasons, rather than disabled per file.
- A disable inside a file is allowed only with a one-line reason on the line above it.

### REQ-03 — Scoping is per package

- `rootDir` is the package's own directory, so rule `files` globs are package-relative. A shared
  override for `tests/e2e/**` cannot reach a package's `src/**`; a package that needs one adds it in
  its own `eslint.config.js`.

### REQ-04 — Browser globals where they are real

- `tests/e2e/**` declares the browser globals that serialised `page.evaluate` callbacks use
  (`document`, `localStorage`, `HTMLInputElement`, `SVGElement`, …), so `unicorn/isolated-functions`
  is told the truth instead of guessing. The list grows only when a spec reaches for a new one.

### REQ-05 — Tool configs are exempt from the side-effect rule

- `unicorn/no-top-level-side-effects` is off for `*.config.js|ts`: those modules exist to export a
  call into a tool's factory.

## Traceability

| REQ | Proven by                                                                           |
| --- | ----------------------------------------------------------------------------------- |
| 01  | `pnpm lint` over the whole repo, `--max-warnings 0` semantics (any finding fails)   |
| 02  | the documented `off` list is the residue of a measured ladder (see `agent_memory/`) |
| 03  | every package's `eslint.config.js` passes with package-relative globs               |
| 04  | the GUI suites lint clean through those globals                                     |
| 05  | every `*.config.ts` in the repo lints clean                                         |
