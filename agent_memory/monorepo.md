# Monorepo facts

Index and rules: `model-builders.md`. Site-wide.

- **Layout:** pnpm workspace (`apps/*`, `packages/*`, `tools/*`), no Turborepo. Root scripts
  delegate to `pnpm -r`; root `test` pins `--workspace-concurrency=1` because two browser suites at
  once CPU-starve each other. Ports: pyramid 8081, graph 8082, mindsets 8100, `@repo/ui` 8083,
  `@repo/svg` 8084, `@repo/e2e-support` 8085, site suite 8090.
- **Catalog:** third-party versions live once in `pnpm-workspace.yaml` as `catalog:`.
- **No versioning/publishing tooling:** every package is `private` at `0.0.0`. Changesets were
  REMOVED on purpose (owner, 2026-10-31) — do not reintroduce `.changeset/`, a `changeset` script,
  `version-packages` or the catalog entry.
- **JIT packages:** `packages/*` export `./src/*.ts` — bundlers and linters compile them at build
  time; no package compiles its exports and none publishes a `dist` — the only package outputs are
  the gitignored `dist/e2e` harness bundles in `ui` and `svg`, the generated font files in
  `@repo/fonts`, and the built font generator under `packages/fonts/scripts/dist/`. Node strips the
  types natively, which is how ESLint loads `@repo/eslint-config` from a `.js` config. A package
  entry a Node config loader imports must be one self-contained module: Node's ESM resolver cannot
  follow an **extensionless** relative import in a JIT barrel, which is why `@repo/build-config`,
  `@repo/test-config` and `@repo/eslint-config` are single-file entries. The exception is an
  explicit `./sibling.ts` specifier: Node's type stripping loads it once the package project and its
  consumers set `allowImportingTsExtensions`, as `@repo/workspace-state`'s `src/index.ts` does for
  `tools/gate` and `tools/board`. A JIT package can expose a self-contained **subpath** for that
  loader instead of making its barrel loadable: `@repo/styles/chrome-sheets` resolves to
  `src/chrome/sheets.ts`, which imports nothing, so a `tsdown.config.ts` can read `CHROME_SHEETS`
  from it while the barrel stays consumer-only.
- **CRITICAL: a `@repo/*` package imported from an app's `src/` is a devDependency, never a
  dependency.** tsdown auto-externalizes `dependencies`, which ships a bare `@repo/…` specifier the
  browser cannot resolve — the app dies at boot.
- **`strictConfig` takes `rootDir`** explicitly; `tsconfigNode: true` type-checks root `*.config.ts`
  and a package's `scripts/**/*.ts` through `./tsconfig.node.json`. `@repo/typescript-config`'s
  `base.json` is self-contained — an `extends` escaping the package breaks under symlink resolution
  — and carries no `include`.
- **Packages:** `theme`, `fonts` (owns the woff2 files), `styles` (primitives, registry, contrast,
  recipes, validation — style data stays per app), `ui` (DOM, controls, history, settings, gestures,
  export plumbing, dialog kit), `svg` (element builders, `serializeSvg`, text metrics, noise),
  `builder` (the `Builder<TModel>` contract and the shape-fill wire codec), plus the tooling ones.
- **`@repo/e2e-support` owns no storage-key literal (2026-12-05).**
  `packages/e2e-support/src/keys.ts`'s `STORAGE_KEYS` re-exports `DEFAULT_THEME_STORAGE_KEY` from
  `@repo/theme` and `STYLE_STORAGE_KEY`, `MODEL_STORAGE_KEY`, `PNG_SETTINGS_KEY`, `SVG_SETTINGS_KEY`
  from `@repo/ui` — which is why the package dev-depends on both — so a typo in an owner constant
  reaches every suite. `MODEL_STORAGE_KEY` is now an `@repo/ui` entry export
  (`packages/ui/src/index.ts`). Its consumers still read
  `STORAGE_KEYS.theme|style|colorModel|pngExport|svgExport`.
- **`@repo/typescript-config` owns the compiler options; apps only extend it (2026-11-08).** Every
  `apps/*/tsconfig.json` is `extends: "@repo/typescript-config/browser-app.json"` +
  `include: ["src"]`
    - the node reference; each `tests/tsconfig.json` extends the same preset with `types: ["node"]`.
      `packages/typescript-config/tests/unit/app-tsconfig.test.ts` fails if an app re-inlines
      `compilerOptions`. That test tier forced one compromise: this package carries **no ESLint
      wrapper and no `lint` script**, because `@repo/eslint-config` and `@repo/test-config` both
      dev-depend on it — the reverse devDependency closes a workspace task cycle and
      `pnpm -r typecheck`/`lint` refuse to run. Its vitest config is therefore self-contained. Do
      not "fix" the missing wrapper without breaking that cycle first.
- **A preset is proven by its resolved chain, not its file-local keys (2026-12-02).**
  `packages/typescript-config/tests/unit/app-tsconfig.test.ts`'s `resolveConfig` resolves every
  preset with `ts.getParsedCommandLineOfConfigFile`, so `base.json`'s `types: []` and the four base
  flags (`strict`, `noUnusedLocals`, `verbatimModuleSyntax`, `noEmit`), `browser-app.json`'s
  inherited `types: []`/DOM libs and those four flags, and `node-tooling.json`'s
  `types: ["node"]`/`lib: ["ESNext"]` plus the same four flags are the asserted values. Deleting
  `types: []` from `base.json` reds the base and browser cases; adding `"strict": false` or
  `"noUnusedLocals": false` to `browser-app.json` reds the browser case; adding `"noEmit": false` to
  `node-tooling.json` reds the node case.
- **`tools/` is a third workspace tier for root machinery (2026-12-06).** `pnpm-workspace.yaml`
  lists `tools/*`; `tools/build` (`@repo/tool-build`), `tools/gate` (`@repo/tool-gate`),
  `tools/scaffold` (`@repo/tool-scaffold`) and `tools/board` (`@repo/tool-board`) are private
  `0.0.0` CLI packages with **no `exports` and no `main`** — a tool is not an importable library and
  no app or package may import one. Each has the repo's guards (`tsconfig.json` extending
  `node-tooling.json`, `tsconfig.node.json` and an `eslint.config.js` with `tsconfigNode: true`); a
  tool with a test tier also carries a `vitest.config.ts` using
  `defineUnitTestConfig({ setupFiles: [] })`. `pnpm build:tools` builds the three bundling tools and
  `pnpm -r build` also builds them; `tools/board` is **build-free and source-run**
  (`"board": "node tools/board/src/cli.ts"`), so `build:tools` skips it, its relative imports carry
  `.ts`, and its `tsconfig.json` sets `allowImportingTsExtensions`. A built tool's CLI entry is a
  `pnpm` script (`pnpm run build:tools && node tools/<tool>/dist/<entry>.js`). `tools/board`'s
  `src/model/` owns the frontmatter/order/closing-policy model, `src/board/read.ts` is its one read
  path, `src/board/{lock,write}.ts` hold the per-board writer lock and the shared write helpers
  (`readAll`/`find`/`commit`), `src/commands/write/` holds `move`/`new`/`place`/`merge`/`normalize`,
  and `src/command.ts` + `src/registry.ts` are the command extension point the `src/cli.ts`
  dispatcher resolves `pnpm board <command>` through. A built entry is named as documentation in
  `ARCHITECTURE.md` §2/§5 (the inventory) and README (the manual commands), and build.md is where
  the exceptions live - the gate's in-run tasks and `createServeCommand()`'s `webServer`; a caller
  still uses the `pnpm` script. `tools/build` carries the site build family's CLI entries
  (`assemble-site`, `serve`, `verify-build`, `audit-css`), `tools/gate` the gate family's, and
  `tools/scaffold` the scaffolder (`create-builder`) beside its `template-builder/` runtime asset.
- **`tools/build` has no unit tier (2026-12-10).** `RISK-tool-build-03` is `low_risk` and the seven
  cases in `serve-arguments.test.ts` and `serve-scripts.test.ts` were deleted, so `tools/build`
  carries no `test` script, no `vitest.config.ts` or `tests/tsconfig.json`, and its `typecheck` is
  `typecheck:src && typecheck:config`. `pnpm -r test` skips it; `pnpm -r typecheck`/`lint` still
  cover it. `parseServeArguments` and its `ServeArguments` interface stay module-private: the
  function's only caller is `startServer` and the type appears only as its return, so no export is
  offered for a tier that no longer exists.
- **A primitive two tools share lives in `packages/`, never in one of them (2026-12-08).** A tool
  has no `exports`/`main` and no tool may import another (`no-tool-to-tool`), so a git/working-tree
  primitive both `tools/gate` and `tools/board` need cannot live in either tool. It is
  `@repo/workspace-state`, an importable JIT package under `packages/` beside the other tooling
  packages (`build-config`, `test-config`, `e2e-support`). "Package" here means importable, not
  browser-runtime: the tier chooses the graph position, and the runtime/tooling split is a second
  axis. This is why `tree-state.ts` is not under `tools/`.
- **Boundaries (`pnpm boundaries`):** the cruise scope is `apps packages tools`; no app imports
  another app or a tool, no package imports an app or a tool, no tool imports an app or another
  tool, no deep imports into packages (one entry = each `exports["."]`; both rules spell that entry
  as the literal `src/(index|theme|fonts|tsdown).ts` filename set plus the `chrome/sheets`
  self-contained subpath, so a new entry name is a `.dependency-cruiser.mjs` edit in both rules), no
  cycles. Rules only see _resolvable_ imports, and capture groups resolve per rule — a sibling-app
  exemption needs a negative lookahead. The deep-import boundary is two rules on purpose:
  `no-deep-imports-into-packages` is scoped to `packages/` importers and keys its same-package
  exemption on `$1` (the importer's own package name), while `no-deep-imports-from-app-or-tool`
  covers `apps/` and `tools/` with no importer-name exemption. A single `from` capture cannot carry
  both: `$2` is the bare second path segment, so a `tools/build-config` or `apps/build-config` would
  be exempt from `packages/build-config` internals. The `exclude` is nested-anchored
  (`(^|/)(dist|node_modules|\.baseline)/`), so a derived bundle under `tools/*/dist` or
  `packages/fonts/scripts/dist` is not cruised. **A rule whose `from` pattern matches a package's
  own `src/` also forbids that package's internal imports.** `no-circular` is not type-aware:
  `.dependency-cruiser.mjs` leaves `tsPreCompilationDeps` off, so an `import type` edge is not
  followed. Two modules may therefore reference each other through types only while the value edge
  runs one way — the shape that lets a split keep its shared types in the original module (measured
  on `color.ts`, 2026-11-25).
- **`createServeCommand()` in `@repo/test-config` is the one owner of the serve command
  (2026-12-06).** Both GUI factories (`defineBrowserTestConfig()` / `defineComponentTestConfig()`)
  and the root `playwright.config.ts` call it, and it builds
  `"<build> && node \"<abs>/tools/build/dist/serve.js\" <root> <port>"` with the built entry
  resolved once from `import.meta.url` and forward-slashed so Windows and POSIX get one string.
  `dependency-cruiser` reads imports, not command strings: the helper is a string, not an import
  edge, and renaming `tools/build/dist/serve.js` breaks six suites at runtime while
  `pnpm boundaries` stays green, so change the one helper. The three app `serve:web` scripts and
  `tools/scaffold/template-builder/package.json.tmpl` spell the same built path for the manual dev
  command, so a rename moves them too.
- **`@repo/ui` reaches `@repo/builder` for the `Builder<TModel>` type only.** The manifest is
  generic over it (`builder-manifest.ts` uses `import type`), and nothing in the shell imports the
  payload or guard runtime — so the edge is erased at build time and `no-circular` (not type-aware)
  never sees it. A runtime import from `@repo/ui` into `@repo/builder` would be a new dependency
  edge, not a detail of this one.
- **A new hook in a shared runtime package is opt-in and app-neutral (2026-11-23).** When `@repo/ui`
  (or `@repo/svg`/`@repo/styles`) grows an option that acts on the caller's DOM, an omitted option
  must leave the caller's own markup untouched — never a shared default that applies a rule no app
  opted into — and any copy the package writes names no app's model; the change that adds the hook
  carries its own proving test, because a hook added in one change and made safe in the next has
  already reached a builder that did not ask for it. An app-specific rule belongs in the app's
  manifest, reaching the shell through the extension point.
- **`src/app-meta.ts` is the app's identity (2026-11-08).** Plain constants only (`id`, `title`,
  `pageTitle`, `canvasId`, `canvasLabel`, `toolbarId`, `toolbarLabel`, `fileBase`), **no imports**,
  so `tsdown.config.ts` can load it in Node. `id === fileBase === directory`, enforced by
  `packages/typescript-config/tests/unit/app-meta.test.ts`. Consequence: a config importing it must
  write `./src/app-meta.ts` (extension included; `allowImportingTsExtensions` is set in every
  `tsconfig.node.json`) — extensionless fails in tsdown. The duplicate-declaration half is its own
  case: `%s declares APP_META exactly once` walks the app's `src/` for `.ts` files matching
  `export const|let|var APP_META` instead of reading the expected file, so a second declaring file
  reds the suite.
- **App entry points are wiring only.** `index.ts` imports the manifest and calls
  `createBuilderEntry(manifest)` (`@repo/ui`). The manifest (`src/builder.ts`) is the app's whole
  wiring surface — `defineBuilder` descriptor, `defineBuilderManifest` with `meta`, `builder`,
  `styleState`, `isValidStyleId`, `editor` (factory + optional `defineKeymap` bindings),
  `exportSheet` (subject/render/measure/options/legendAvailable), `invalidHashMessage` and
  `validateStyles`. The entry derives hash state, exporter, export panels, `createBuilderApp`, the
  shortcuts (undo/redo + Escape, with `isModalOpen`), the `?validate-styles` hook and `start()`.
  Their options are **function properties** (not method signatures) for the same unbound-method
  reason. `createBuilderStyleState({ styles, defaultId, resolve, isValidId, paletteOf })` is the
  shared style-state factory (key: `STYLE_STORAGE_KEY`). **Deliberate deviation:** every app keeps a
  thin `src/style-state.ts` that calls the factory with its own `STYLES`/`paletteOf` and re-exports
  `builderStyles` + `getActiveStyle`; the manifest hands that handle to the shell, so the module
  stays even though the machinery is shared. (The decision is `model-builders.md`'s "delivered
  shape"; this bullet is the wiring inventory a reader needs to add a manifest member.)
- **One composer, two shared shapes, one set of workspace gates.** `createToolbarComposer` —
  segments, groups, buttons, checks and registered `sync` closures, with visibility driven by data —
  is the segmented toolbar; `createToolbar` is the flat leading row (the shared
  `createHistoryControls`, the preset picker and an append point) for a toolbar that does not
  segment. The mindsets use the flat one; the pyramid puts one ahead of its composer; the graph uses
  the composer plus `createHistoryControls`. Both are shared, so no app hand-builds undo/redo or a
  preset picker. The `tests/workspace` project (`pnpm verify:workspace`, inside `pnpm verify`) reads
  the tree and asserts the shape every app shares; its inventory and its bounds are `tests.md`.
- **Scaffolding:** `pnpm run create builder <name>` (the script is `create`). **Not
  `pnpm create builder`** — that resolves the npm package `create-builder` and downloads it. The
  template emits the delivered anatomy (import-free `app-meta.ts`, a `builder.ts` manifest that
  `index.ts` boots, `vocabulary.ts`, one `classic` style seed, `model.ts` with the `#p=` codec). Its
  acceptance gates and the placeholder exception live in `build.md`. It ships one style and no
  visual spec, so it owes no baselines; `packages/typescript-config/tests/unit/app-template.test.ts`
  scans the templates so they cannot drift from the preset.
