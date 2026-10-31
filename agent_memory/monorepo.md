# Monorepo facts

Index and rules: `model-builders.md`. Site-wide.

- **Layout:** pnpm workspace (`apps/*`, `packages/*`), no Turborepo. Root scripts delegate to
  `pnpm -r`; root `test` pins `--workspace-concurrency=1` because two browser suites at once
  CPU-starve each other. Ports: pyramid 8081, graph 8082, `@repo/ui` 8083, `@repo/svg` 8084, site
  suite 8090.
- **Catalog:** third-party versions live once in `pnpm-workspace.yaml` as `catalog:`.
- **No versioning/publishing tooling:** every package is `private` at `0.0.0`. Changesets were
  REMOVED on purpose (owner, 2026-10-31) — do not reintroduce `.changeset/`, a `changeset` script,
  `version-packages` or the catalog entry.
- **JIT packages:** `packages/*` export `./src/*.ts` — bundlers and linters compile them at build
  time; no build step, no `dist` in packages. Node strips the types natively, which is how ESLint
  loads `@repo/eslint-config` from a `.js` config.
- **CRITICAL: a `@repo/*` package imported from an app's `src/` is a devDependency, never a
  dependency.** tsdown auto-externalizes `dependencies`, which ships a bare `@repo/…` specifier the
  browser cannot resolve — the app dies at boot.
- **`strictConfig` takes `rootDir`** explicitly; `tsconfigNode: true` type-checks root `*.config.ts`
  through `./tsconfig.node.json`. `@repo/typescript-config`'s `base.json` is self-contained — an
  `extends` escaping the package breaks under symlink resolution — and carries no `include`.
- **Packages:** `theme`, `fonts` (owns the woff2 files), `styles` (primitives, registry, contrast,
  recipes, validation — style data stays per app), `ui` (DOM, controls, history, settings, gestures,
  export plumbing, dialog kit), `svg` (element builders, `serializeSvg`, text metrics, noise),
  `builder` (the `Builder<TModel>` contract and the shape-fill wire codec), plus the tooling ones.
- **Boundaries (`pnpm boundaries`):** no app→app, no package→app, no deep imports into packages (one
  entry = each `exports["."]`), no cycles. Rules only see _resolvable_ imports, and capture groups
  resolve per rule — a sibling-app exemption needs a negative lookahead. **A rule whose `from`
  pattern matches a package's own `src/` also forbids that package's internal imports**: when
  `e2e-support` became six modules, `no-src-into-e2e-support` had to gain
  `pathNot: '^packages/e2e-support/src/'`.
