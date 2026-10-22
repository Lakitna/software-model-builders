# Monorepo facts

Part of the builder memory set — index and working rules in `model-builders.md`. Site-wide.

- **Layout:** pnpm workspace (`apps/*`, `packages/*`). Root scripts delegate to `pnpm -r` (Turborepo
  deliberately skipped — OD2, owner decision 2026-10-22; adding `turbo.json` later needs no
  restructuring). `verify` = check-types + lint + build; `verify-dist.mjs` (C1 enforcement) is
  Phase 6.
- **Toolchain versions live in the pnpm **catalog\*\* (`pnpm-workspace.yaml`), referenced as
  `"catalog:"` — one version per tool across the workspace. `typescript: ^6.0.3` is pinned there
  (D11: the version VS Code bundles; `typescript-eslint` caps at `<6.1.0`, so no TS 7).
- **JIT internal packages (D3):** `packages/*` export `./src/*.ts` directly; consuming apps'
  bundlers/linters compile them at build time. No build step, no dist in packages. Node 24 strips
  the types natively, which is how ESLint (a `.js` config importing a `.ts` package) loads
  `@repo/eslint-config`; tsdown loads `@repo/build-config` through its own TS config loader.
  Verified working at Phase 1 — if a future tool fails to resolve a `workspace:` package, fall back
  to a relative `tools/` import (PLAN.md risk 2), do not add a build step.
- **`@repo/eslint-config` factory (`strictConfig`) takes `rootDir` explicitly** — inside the package
  `import.meta.dirname` would point at `packages/eslint-config`, not the consuming app, and
  `tsconfigRootDir` would silently misanchor. Every wrapper passes its own `import.meta.dirname`.
  `tsconfigNode: true` opts a package into type-checking its root `*.config.ts` via
  `./tsconfig.node.json` (which must then exist and include those files).
- **`@repo/build-config` `defineWebBuild({ entry, outName })`** is a Phase 1 **pass-through** of the
  old per-repo tsdown config (ESM, browser, esnext, minify, copy html/css/fonts, `build:done`
  minifies HTML + CSS with the exact legacy settings). Shared-CSS inlining (D7) lands later — do not
  add it while "pass-through" is still true.
- **`@repo/typescript-config`:** `base.json` extends the root `tsconfig.base.json` (the single
  compilerOptions source); `browser-app.json` for apps; `node-tooling.json` for Node-side packages
  (`types: ["node"]`, no DOM libs). Shared files carry **no `include`** — an extended `include`
  resolves relative to the file that declares it, so each consumer owns its own.
- **Ports:** both apps' e2e `webServer` use 8080. pnpm recursive run is NOT sequential — its default
  workspace concurrency is 4 — so the root `test` script pins `--workspace-concurrency=1`. Never run
  two e2e suites in parallel on one port (observed: `EADDRINUSE :::8080` plus collateral failure of
  the sibling app).
- **Line endings:** `.gitattributes` pins `* text=auto eol=lf`; source repos were already LF — the
  plan's one-shot format commit (risk 7) was not needed.
- **`.baseline/`** holds the pre-migration `dist/web` copies + `hashes.txt` (manual reference). The
  committed `apps/*/tests/e2e/__screenshots__` are the primary visual gate (D13).
