# Monorepo facts

Index and rules: `model-builders.md`. Site-wide.

- **Layout:** pnpm workspace (`apps/*`, `packages/*`), no Turborepo. Root scripts delegate to
  `pnpm -r`; root `test` pins `--workspace-concurrency=1` because two browser suites at once
  CPU-starve each other.
- **Catalog:** third-party versions live once in `pnpm-workspace.yaml` as `catalog:`.
- **JIT packages:** `packages/*` export `./src/*.ts` — bundlers and linters compile them at build
  time; no build step, no `dist` in packages. Node strips the types natively, which is how ESLint
  loads `@repo/eslint-config` from a `.js` config.
- **CRITICAL: a `@repo/*` package imported from an app's `src/` is a devDependency, never a
  dependency.** tsdown auto-externalizes `dependencies`, which ships a bare `@repo/…` specifier the
  browser cannot resolve — the app dies at boot.
- **`strictConfig` takes `rootDir`** explicitly (inside a package `import.meta.dirname` points at
  the package); `tsconfigNode: true` type-checks root `*.config.ts` through `./tsconfig.node.json`.
  `@repo/typescript-config`'s `base.json` is self-contained — an `extends` escaping the package
  breaks under symlink resolution — and the shared files carry no `include`.
- **Packages:** `theme` (site-wide theme key), `fonts` (owns the woff2 files), `styles` (primitives,
  registry, contrast, recipes, validation — style data stays per app), `ui` (DOM, controls, history,
  settings, gestures, export plumbing, dialog kit), `svg` (element builders, `serializeSvg`, text
  metrics, noise), `builder` (the `Builder<TModel>` contract and the shape-fill wire codec — the one
  package that depends on `@repo/styles`), plus the tooling packages.
- **Serving:** `scripts/serve.mjs [rootDir] [port]` (default `dist` on 8080; a lone number is the
  port; directory URLs serve `index.html`; hashed fonts immutable, everything else `no-store`).
  `scripts/assemble-site.mjs` (run by root `pnpm build`) copies each app's `dist/web` into
  `dist/<app>/`. Ports: pyramid **8081**, graph **8082**, site suite **8090**, `@repo/svg` **8084**.
- **Boundaries (`pnpm boundaries`):** no app→app, no package→app, no deep imports into packages (one
  entry = each `exports["."]`), no cycles. Rules only see _resolvable_ imports, and capture groups
  resolve per rule — a sibling-app exemption needs a negative lookahead.
