# Monorepo facts

Index and rules: `model-builders.md`. Site-wide.

- **Layout:** pnpm workspace (`apps/*`, `packages/*`), no Turborepo. Root scripts delegate to
  `pnpm -r`; `pnpm verify` = typecheck + lint + boundaries + build + verify:dist.
- **Catalog:** third-party versions live once in `pnpm-workspace.yaml` as `catalog:`.
  `typescript: ^6.0.3` is the version VS Code bundles; `typescript-eslint` caps at `<6.1.0`.
- **JIT packages:** `packages/*` export `./src/*.ts` — bundlers and linters compile them at build
  time. No build step, no `dist` in packages. Node strips the types natively, which is how ESLint
  loads `@repo/eslint-config` from a `.js` config.
- **CRITICAL: a `@repo/*` package imported from an app's `src/` belongs in `devDependencies`, never
  `dependencies`.** tsdown auto-externalizes `dependencies`, which ships a bare `@repo/…` specifier
  the browser cannot resolve — the app dies at boot. Runtime packages stay devDeps so rolldown
  inlines them.
- **`strictConfig` takes `rootDir`** explicitly: inside the package `import.meta.dirname` points at
  the package, not the consumer. `tsconfigNode: true` type-checks root `*.config.ts` through
  `./tsconfig.node.json` (required when set).
- **`@repo/typescript-config`:** `base.json` is self-contained — an `extends` escaping the package
  breaks under symlink resolution (typescript-eslint's `project:` loader walks the symlink path).
  Shared files carry no `include`; each consumer owns its own.
- **Packages:** `theme` (site-wide theme key), `fonts` (owns `src/fonts/*.woff2` + `build:fonts`;
  the tsdown factory copies from `../../packages/fonts/src/fonts` for standalone dev, while the
  assembled site ships that folder ONCE as `dist/fonts/`), `styles` (primitives, registry, contrast,
  recipes, validation — style data stays per app), `ui` (DOM, controls, history, settings, gestures,
  export plumbing, dialog kit), `svg` (element builders, `serializeSvg`, text metrics, noise),
  `builder` (the `Builder<TModel>` contract), plus the three tooling packages.
- **Serving:** `scripts/serve.mjs [rootDir] [port]` (default `dist` on 8080; a lone number is the
  port; directory URLs serve `index.html`; hashed fonts immutable, everything else `no-store`).
  `scripts/assemble-site.mjs` (run by root `pnpm build`) copies each app's `dist/web` into
  `dist/<app>/`. Ports: pyramid **8081**, graph **8082**, site suite **8090**.
- **Boundaries (`pnpm boundaries`):** no app→app, no package→app, no deep imports into packages (one
  entry = each `exports["."]`), no cycles. Rules only see _resolvable_ imports, and capture groups
  resolve per rule — a sibling-app exemption needs a negative lookahead.
- **Tests run serially** (`--workspace-concurrency=1`): two full Chromium+Firefox suites at once
  CPU-starve each other.
