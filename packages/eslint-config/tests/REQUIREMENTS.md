# Requirements — pkg-eslintcfg

### REQ-pkg-eslintcfg-01 — All the rules

- The factory composes `@eslint/js` **all**, `unicorn` recommended and `typescript-eslint` **all**
  (twice: source/tests, and config files when a Node tsconfig is supplied).
- Where a default fights this codebase, the rule is switched `off` with a one-line reason. Options
  are not hand-tuned: the repo's rule is "on or off", not "on, but with these knobs" — the typed
  `max-params` is the single documented exception, because its limit is a measured signal.

### REQ-pkg-eslintcfg-02 — Domains that cannot be typed by the ruleset

- Domain-hostile defaults (magic numbers for geometry, key sorting, one-var, `no-ternary`, …) are
  off for the whole repo, with reasons, rather than disabled per file.
- A disable inside a file is allowed only with a one-line reason on the line above it.

### REQ-pkg-eslintcfg-03 — Scoping is per package

- `rootDir` is the package's own directory, so rule `files` globs are package-relative. A shared
  override for `tests/e2e/**` cannot reach a package's `src/**`; a package that needs one adds it in
  its own `eslint.config.js`.

### REQ-pkg-eslintcfg-04 — Browser globals where they are real

- `tests/e2e/**` declares the browser globals that serialised `page.evaluate` callbacks use
  (`document`, `localStorage`, `HTMLInputElement`, `SVGElement`, …), so `unicorn/isolated-functions`
  is told the truth instead of guessing. The list grows only when a spec reaches for a new one.

### REQ-pkg-eslintcfg-05 — Tool configs are exempt from the side-effect rule

- `unicorn/no-top-level-side-effects` is off for `*.config.js|ts`: those modules exist to export a
  call into a tool's factory.
