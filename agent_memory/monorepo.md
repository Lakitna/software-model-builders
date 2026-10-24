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
- **CRITICAL (verified Phase 2.1 the hard way): a `@repo/*` package imported from an app's `src/`
  MUST be listed in the app's `devDependencies`, never `dependencies`.** tsdown auto-externalizes
  `dependencies`/`peerDependencies` (library default), which left a bare
  `import {…} from "@repo/theme"` in the shipped bundle — browsers fail it at boot
  (`Failed to resolve module specifier`) and every e2e test goes red with "app never rendered".
  PLAN.md §6's example (`dependencies: {"@repo/svg": "workspace:*"}`) does not survive this reality.
  Tooling-only packages (`@repo/eslint-config`, `@repo/build-config`) are devDeps anyway;
  runtime-code packages stay devDeps so rolldown inlines them (C1/C3).
- **`@repo/eslint-config` factory (`strictConfig`) takes `rootDir` explicitly** — inside the package
  `import.meta.dirname` would point at `packages/eslint-config`, not the consuming app, and
  `tsconfigRootDir` would silently misanchor. Every wrapper passes its own `import.meta.dirname`.
  `tsconfigNode: true` opts a package into type-checking its root `*.config.ts` via
  `./tsconfig.node.json` (which must then exist and include those files).
- **`@repo/build-config` `defineWebBuild({ entry, outName })`** is a Phase 1 **pass-through** of the
  old per-repo tsdown config (ESM, browser, esnext, minify, copy html/css/fonts, `build:done`
  minifies HTML + CSS with the exact legacy settings). Shared-CSS inlining (D7) lands later — do not
  add it while "pass-through" is still true.
- **`@repo/typescript-config`:** `base.json` holds the full shared compilerOptions
  **self-contained** (the root `tsconfig.base.json` the plan's tree showed was removed at Phase 2.2:
  a package whose `extends` escapes it via `../../` breaks under typescript-eslint's `project:`
  loader, which walks the _symlink_ path `node_modules/@repo/typescript-config/../../` instead of
  the real folder — tsc realpath's and never noticed). `browser-app.json` for apps;
  `node-tooling.json` for Node-side packages (`types: ["node"]`, no DOM libs). Shared files carry
  **no `include`** — an extended `include` resolves relative to the file that declares it, so each
  consumer owns its own.
- **Packages (Phase 2 done):** `@repo/theme` (D8 `model-builders:theme`), `@repo/fonts` (owns
  `src/fonts/*.woff2` + `build:fonts`; the tsdown factory copies from
  `../../packages/fonts/src/fonts` — site layout, all apps sit at the same depth), `@repo/styles`
  (primitives/registry/contrast/ `validateStyleAgainst` — style DATA stays per app), `@repo/ui`
  (DOM/controls/snapshot history/ settings stores/gestures/export helpers + dialog kit), `@repo/svg`
  (element builders, `serializeSvg`, text metrics/wrap/font stacks, `mulberry32`+`smoothNoise`).
  Every one is a **devDependency** of a consuming app (tsdown externalizes `dependencies`) and
  imported from `src/` as `@repo/<name>`; each package owns tsconfig + lint wrapper + (where it has
  tests) vitest config + `tsconfig.node.json`.
- **Serving (Phase 3):** one origin. `scripts/serve.mjs [rootDir] [port]` (defaults `dist` on 8080;
  a lone numeric arg is the port; directory URLs serve their `index.html`; hashed `fonts/` get
  immutable caching, everything else `no-store`). `scripts/assemble-site.mjs` (run by root
  `pnpm build`) copies each app's `dist/web` → `dist/<app>/` and `site/index.html` →
  `dist/index.html`. Per-app e2e webServers use the same server with `dist/web`: pyramid **8081**,
  shift **8082** (owner: don't share 8080). Root `pnpm serve` serves the assembled site; root
  `dist/` is gitignored. The bundles keep their descriptive names (`model-test-pyramid.js`,
  `model-shift-left-right.js`) — the owner chose that over a standardized `app.js`, so the plan's
  step 5 is superseded.
- **Boundaries (`pnpm boundaries`, dependency-cruiser, Phase 4):** builders are independent
  (no app→app), packages never import apps, and every package has exactly one entry point — the
  target of its `package.json` `exports["."]` (all `src/index.ts` except theme/fonts/build-config,
  which keep `theme.ts`/`fonts.ts`/`tsdown.ts` because tsdown's native-ESM config loader cannot
  follow a re-export hop — an `index.ts` shim broke `tsdown` config loading). Gotchas learned the
  hard way: a rule only sees *resolvable* imports (a broken sibling path is reported as
  unresolved, not as a layer violation), and `to.pathNot`/lookahead groups resolve against the
  rule's own `from`/`to` captures — a sibling-app exemption needs a negative lookahead,
  `to: { path: '^apps/(?!$1/)([^/]+)/' }`.
- **Ports:** each app's e2e `webServer` owns its own port — test-pyramid **8081**, shift-left-right
  **8082** (owner decision 2026-10-22; 8080 stays the manual `serve:web` default). The root `test`
  script still pins `--workspace-concurrency=1` (pnpm recursive runs default to concurrency 4): two
  full Chromium+Firefox suites at once reintroduce the renderer-contention flakes PLAN.md risk 12
  warns about — serialization is about CPU, not ports.
- **Line endings:** `.gitattributes` pins `* text=auto eol=lf`; source repos were already LF — the
  plan's one-shot format commit (risk 7) was not needed.
- **`.baseline/`** holds the pre-migration `dist/web` copies + `hashes.txt` (manual reference). The
  committed `apps/*/tests/e2e/__screenshots__` are the primary visual gate (D13).
