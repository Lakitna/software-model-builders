# Monorepo facts

Index and rules: `model-builders.md`. Site-wide.

- **Layout:** a pnpm workspace (`apps/*`, `packages/*`, `tools/*`) with no Turborepo. Root scripts
  delegate to `pnpm -r`; root `test` pins `--workspace-concurrency=1` because two browser suites at
  once CPU-starve each other. Ports: pyramid 8081, graph 8082, mindsets 8100, `@repo/ui` 8083,
  `@repo/svg` 8084, `@repo/e2e-support` 8085, site suite 8090.
- **Catalog:** third-party versions live once in `pnpm-workspace.yaml` as `catalog:`.
- **No `minimumReleaseAgeExclude` in `pnpm-workspace.yaml`:** exempting packages from pnpm's
  release-age check is a security control bypass (owner rule). A pinned version waits to mature
  rather than being excluded or downgraded.
- **No versioning or publishing tooling:** every package is `private` at `0.0.0`. Changesets were
  removed on purpose (owner rule); do not reintroduce `.changeset/`, a `changeset` script,
  `version-packages` or the catalog entry.
- **JIT packages:** `packages/*` export `./src/*.ts`; bundlers and linters compile them at build
  time; no package compiles its exports and none publishes a `dist`. The only package outputs are
  the gitignored `dist/e2e` harness bundles in `ui` and `svg`, the generated font files in
  `@repo/fonts`, and the built font generator under `packages/fonts/scripts/dist/`. Node strips the
  types natively, which is how oxlint loads `@repo/oxlint-config` from the root `oxlint.config.ts`.
  A package entry that a Node config loader imports must be one self-contained module: Node's ESM
  resolver cannot follow an extensionless relative import in a JIT barrel, which is why
  `@repo/build-config`, `@repo/test-config` and `@repo/oxlint-config` are single-file entries. The
  exception is an explicit `./sibling.ts` specifier, which resolves once the package project and its
  consumers set `allowImportingTsExtensions`, as `tsc` and `tsdown` need: `@repo/workspace-state`'s
  `src/index.ts` imports `./tree-state.ts`, and `tsdown` inlines
  `packages/workspace-state/src/tree-state.ts` into the compiled `tools/dist/cli.js` and
  `tools/dist/gate.js` that `tools/board` and `tools/gate` run. Neither tool runs `.ts` source under
  Node's type stripping at runtime. A JIT package can expose a self-contained subpath for that
  loader instead of making its barrel loadable: `@repo/styles/chrome-sheets` resolves to
  `src/chrome/sheets.ts`, which imports nothing, so a `tsdown.config.ts` can read `CHROME_SHEETS`
  from it while the barrel stays consumer-only.
- **CRITICAL: a `@repo/*` package imported from an app's `src/` is a devDependency, never a
  dependency.** tsdown auto-externalizes `dependencies`, which ships a bare `@repo/…` specifier the
  browser cannot resolve, and the app dies at boot.
- **The portable oxlint factory's `strictConfig` takes caller `ignores`, `rules`, `overrides` and
  linter `options`,** with the root `oxlint.config.ts` supplying this repo's settings (including
  `typeAware` and `reportUnusedDisableDirectives`). `@repo/typescript-config`'s `base.json` is
  self-contained (an `extends` escaping the package breaks under symlink resolution) and carries no
  `include`.
- **Packages:** `theme`, `fonts` (owns the woff2 files), `styles` (primitives, registry, contrast,
  recipes, validation; style data stays per app), `ui` (DOM, controls, history, settings, gestures,
  export plumbing, dialog kit), `svg` (element builders, `serializeSvg`, text metrics, noise),
  `builder` (the `Builder<TModel>` contract and the shape-fill wire codec), plus the tooling ones.
- **`@repo/e2e-support` owns no storage-key literal.** `packages/e2e-support/src/keys.ts`'s
  `STORAGE_KEYS` re-exports `DEFAULT_THEME_STORAGE_KEY` from `@repo/theme` and `STYLE_STORAGE_KEY`,
  `MODEL_STORAGE_KEY`, `PNG_SETTINGS_KEY` and `SVG_SETTINGS_KEY` from `@repo/ui`, which is why the
  package dev-depends on both, so a typo in an owner constant reaches every suite. Its consumers
  read `STORAGE_KEYS.theme`, `style`, `colorModel`, `pngExport` and `svgExport`.
- **`@repo/typescript-config` owns the compiler options; apps only extend it.** Every
  `apps/*/tsconfig.json` is `extends: "@repo/typescript-config/browser-app.json"` plus
  `include: ["src"]` and the node reference; each `tests/tsconfig.json` extends the same preset with
  `types: ["node"]`. `packages/typescript-config/tests/unit/app-tsconfig.test.ts` fails if an app
  re-inlines `compilerOptions`. That test tier forced one compromise: this package carries no `lint`
  script (no member does), and because `@repo/oxlint-config` and `@repo/test-config` both dev-depend
  on it, a reverse devDependency would close a workspace task cycle and `pnpm -r typecheck` refuses
  to run. Its vitest config is therefore self-contained. Do not add a wrapper without breaking that
  cycle first.
- **A preset is proven by its resolved chain, not its file-local keys.**
  `packages/typescript-config/tests/unit/app-tsconfig.test.ts`'s `resolveConfig` resolves every
  preset through `tests/unit/tsconfig-reader.ts`, a local JSONC reader that merges the `extends`
  chain because `typescript@7` dropped the classic compiler API from its root export, so the
  asserted values are the inherited ones: `base.json`'s `types: []` and the four base flags
  (`strict`, `noUnusedLocals`, `verbatimModuleSyntax`, `noEmit`), `browser-app.json`'s inherited DOM
  libs, and `node-tooling.json`'s `types: ["node"]` and `lib: ["ESNext"]`. Deleting `types: []` from
  `base.json` reds the base and browser cases.
- **`tools/` is a third workspace tier for root machinery.** `pnpm-workspace.yaml` lists `tools/*`.
  `tools/build` (`@repo/tool-build`), `tools/gate` (`@repo/tool-gate`), `tools/scaffold`
  (`@repo/tool-scaffold`) and `tools/board` (`@repo/tool-board`) are private `0.0.0` CLI packages
  with no `exports` and no `main`: a tool is not an importable library and no app or package may
  import one. Each has the repo's guards (`tsconfig.json` extending `node-tooling.json`,
  `tsconfig.node.json`); a tool with a test tier also carries a `vitest.config.ts` using
  `defineUnitTestConfig({ setupFiles: [] })`. `pnpm build:tools` builds the three tools with a bare
  `build` script (`build`, `gate`, `scaffold`) into the shared, non-destructive `tools/dist/` folder
  (`TOOLS_OUT_DIR`, `clean: false` on every config), and `pnpm -r build` also builds them.
  `tools/board` is a fourth tsdown bundling tool (`tools/board/tsdown.config.ts`) whose script is
  `build:cli`, not a bare `build`, so `build:tools` skips it. The root `board` script runs its
  scoped `build:cli` (tsdown) to build the board's one `cli` entry into `tools/dist/cli.js` and then
  runs that compiled entry, so `pnpm board` needs no prior `build:tools` and never runs `.ts`
  source. Its relative imports carry `.ts`, and its `tsconfig.json` sets
  `allowImportingTsExtensions`, because tsdown and `tsc --noEmit` both resolve them. A built tool's
  CLI entry is a `pnpm` script, and a caller uses that script, never a `node tools/dist/*.js` path.
  `tools/board`'s `src/model/` owns the frontmatter, order and closing-policy model,
  `src/board/read.ts` is its one read path, `src/board/{lock,write}.ts` hold the per-board writer
  lock and the shared write helpers, `src/commands/write/` holds `move`, `new`, `place` and `merge`,
  and `src/command.ts` with `src/registry.ts` form the command extension point that the `src/cli.ts`
  dispatcher resolves `pnpm board <command>` through.
- **`tools/build` has no unit tier.** `RISK-tool-build-03` is `low_risk` and its seven cases were
  deleted, so `tools/build` carries no `test` script, no `vitest.config.ts` or
  `tests/tsconfig.json`, and its `typecheck` is `typecheck:src && typecheck:config`. `pnpm -r test`
  skips it; `pnpm -r typecheck` and `lint` still cover it. `parseServeArguments` and its
  `ServeArguments` interface stay module-private: the function's only caller is `startServer`, so no
  export is offered for a tier that no longer exists.
- **A primitive two tools share lives in `packages/`, never in one of them.** A tool has no
  `exports` or `main`, and no tool may import another (`no-tool-to-tool`), so a git or working-tree
  primitive that both `tools/gate` and `tools/board` need cannot live in either. It is
  `@repo/workspace-state`, an importable JIT package under `packages/`. "Package" here means
  importable, not browser-runtime: the tier chooses the graph position, and the runtime versus
  tooling split is a second axis. This is why `tree-state.ts` is not under `tools/`.
- **Boundaries (`pnpm boundaries`):** `oxcruise apps packages tools` with `oxcruise.config.ts`
  (pinned exactly `0.8.0`, pre-1.0) cruises `apps`, `packages` and `tools`: no app imports another
  app or a tool, no package imports an app or a tool, no tool imports an app or another tool, no
  package `src/` imports `@repo/e2e-support`, no deep imports into packages, no runtime cycles and
  no path into `node_modules`. The `forbid` rules map the old dependency-cruiser set:
  `no-app-to-app` (`from: "apps/{c1}/**"`, `to.path: ["apps/**", "!apps/{c1}/**"]`), the four tier
  crossings, `no-tool-to-tool` (`tools/{c1}/**` to `tools/**` minus `tools/{c1}/**`),
  `no-src-into-e2e-support` (`{apps,packages}/*/src/**` minus `packages/e2e-support/src/**` to
  `packages/e2e-support/**`), the two deep-import rules (`no-deep-imports-into-packages` with the
  importer's own package exempt and `no-deep-imports-from-app-or-tool` with no exemption, both
  allowing the public entries `src/index.ts`, `src/theme.ts`, `src/fonts.ts`, `src/tsdown.ts`,
  `src/chrome/sheets.ts` — the TS entries actually in `packages/*/package.json` `exports`) and
  `no-path-into-node-modules` (`to.path` `**/node_modules/**` minus `**/node_modules/.pnpm/**`, no
  plugin needed). Every `forbid` rule sets `to.typeOnly: false`, because dependency-cruiser erased
  `import type` edges before evaluating rules and oxcruise would otherwise match them. Of the six
  `correctness` rules, only `circular-dependencies` stays `error`; `undeclared-packages`,
  `dev-dependencies-in-production`, `dependencies-on-tests`, `cross-package-relative-dependencies`
  and `unresolved-dependencies` are `off` for parity (the old config ran none of them).
  `circular-dependencies` is runtime-only: oxcruise keeps `import type` edges as `type-only` kinds
  and the rule ignores them by default, so two modules may reference each other through types only.
  `categories: { suspicious: "off" }` because Knip remains the dead-code gate. `ignorePatterns`
  covers `**/dist/**`, `**/node_modules/.pnpm/**` and `**/.baseline/**` rather than all of
  `node_modules`: pnpm package dependencies resolve under `.pnpm` and are left out of the graph,
  while a literal path into `node_modules` outside `.pnpm` stays visible to the
  `no-path-into-node-modules` forbid rule (the old `pathNot` semantics); `doNotFollow` covers
  `**/node_modules/**`. Oxcruise always extracts `new URL(..., import.meta.url)`; with
  `unresolved-dependencies` off, those fixture-root directory specifiers (`../..`,
  `../../../../tmp`) do not report. Rules see only resolvable imports. A new package entry name is
  an `oxcruise.config.ts` deep-import `forbid` edit. `pnpm boundaries` warns that
  `no-path-into-node-modules` matched no module on a clean tree because no non-`.pnpm`
  `node_modules` module exists until one is seeded. A derived bundle under `tools/dist/` or
  `packages/fonts/scripts/dist` is not cruised because `ignorePatterns` covers `**/dist/**`.
- **Package size is not itself a boundary defect (owner rule).** A large package is fine while its
  scope is clear and its internal modules have clear boundaries; a new package needs a distinct
  scope and dependency direction, not a line count. `@repo/ui`'s internal modules follow the folder
  plus `index.ts` boundary pattern (`src/color-picker/`).
- **The canvas-pointer kit belongs in `@repo/ui` (owner rule).** It is a shared control primitive
  beside `gesture.ts` and the inline editor, with no domain; do not create `@repo/editor` for it
  unless editor-specific machinery becomes a distinct scope above the controls.
- **`createServeCommand()` in `@repo/test-config` is the one owner of the serve command.** Both GUI
  factories and the root `playwright.config.ts` call it, and it builds
  `"<build> && node \"<abs>/tools/dist/serve.js\" <root> <port>"` with the built entry resolved from
  `import.meta.url` and forward-slashed so Windows and POSIX get one string. Oxcruise reads imports,
  not command strings, so renaming `tools/dist/serve.js` breaks six suites at runtime while
  `pnpm boundaries` stays green; change the one helper. The three app `serve:web` scripts and
  `tools/scaffold/template-builder/package.json.tmpl` spell the same built path, so a rename moves
  them too.
- **`@repo/ui` reaches `@repo/builder` for the `Builder<TModel>` type only.** The manifest is
  generic over it (`builder-manifest.ts` uses `import type`), so the edge is erased at build time
  and `circular-dependencies` ignores type-only edges by default, never seeing it. A runtime import
  from `@repo/ui` into `@repo/builder` would be a new dependency edge, not a detail of this one.
- **A new hook in a shared runtime package is opt-in and app-neutral.** When `@repo/ui` (or
  `@repo/svg` or `@repo/styles`) grows an option that acts on the caller's DOM, an omitted option
  must leave the caller's own markup untouched, never a shared default that applies a rule no app
  opted into, and any copy the package writes names no app's model. The change that adds the hook
  carries its own proving test, because a hook added in one change and made safe in the next has
  already reached a builder that did not ask for it. An app-specific rule belongs in the app's
  manifest, reaching the shell through the extension point.
- **`src/app-meta.ts` is the app's identity.** It holds plain constants only (`id`, `title`,
  `pageTitle`, `canvasId`, `canvasLabel`, `toolbarId`, `toolbarLabel`, `fileBase`) with no imports,
  so `tsdown.config.ts` can load it in Node. `id === fileBase === directory`, enforced by
  `packages/typescript-config/tests/unit/app-meta.test.ts`. A config importing it writes
  `./src/app-meta.ts` with the extension included, because `allowImportingTsExtensions` is set in
  every `tsconfig.node.json` and extensionless fails in tsdown. The duplicate-declaration half walks
  the app's `src/` for `.ts` files matching `export const|let|var APP_META`, so a second declaring
  file reds the suite.
- **App entry points are wiring only.** `index.ts` imports the manifest and calls
  `createBuilderEntry(manifest)` (`@repo/ui`). The manifest (`src/builder.ts`) is the app's whole
  wiring surface: a `defineBuilder` descriptor; `defineBuilderManifest` with `meta`, `builder`,
  `styleState`, `isValidStyleId`, `editor` (factory plus optional `defineKeymap` bindings),
  `exportSheet` (subject, render, measure, options, legendAvailable), `invalidHashMessage` and
  `validateStyles`. The entry derives hash state, the exporter, export panels, `createBuilderApp`,
  the shortcuts (undo, redo and Escape, with `isModalOpen`), the `?validate-styles` hook and
  `start()`. Their options are function properties, not method signatures, for the same
  unbound-method reason.
  `createBuilderStyleState({ styles, defaultId, resolve, isValidId, paletteOf })` is the shared
  style-state factory (key `STYLE_STORAGE_KEY`). **Deliberate deviation:** every app keeps a thin
  `src/style-state.ts` that calls the factory with its own `STYLES` and `paletteOf` and re-exports
  `builderStyles` and `getActiveStyle`. The decision is `model-builders.md`'s "delivered shape";
  this bullet is the wiring inventory a reader needs to add a manifest member.
- **One composer, two shared shapes, one set of workspace gates.** `createToolbarComposer`
  (segments, groups, buttons, checks and registered `sync` closures, with visibility driven by data)
  is the segmented toolbar. `createToolbar` is the flat leading row (the shared
  `createHistoryControls`, the preset picker and an append point). The mindsets use the flat one;
  the pyramid puts one ahead of its composer; the graph uses the composer plus
  `createHistoryControls`. Both are shared, so no app hand-builds undo, redo or a preset picker. The
  `tests/workspace` project (`pnpm verify:workspace`, inside `pnpm verify`) reads the tree and
  asserts the shape every app shares; its inventory and bounds are `tests.md`.
- **Scaffolding:** `pnpm run create builder <name>` (the script is `create`). Do not use
  `pnpm create builder`, which resolves the npm package `create-builder` and downloads it. The
  template emits the delivered anatomy (import-free `app-meta.ts`, a `builder.ts` manifest that
  `index.ts` boots, `vocabulary.ts`, one `classic` style seed, and `model.ts` with the `#p=` codec).
  Its acceptance gates and the placeholder exception live in `build.md`. It ships one style and no
  visual spec, so it owes no baselines. `packages/typescript-config/tests/unit/app-template.test.ts`
  scans the templates so they cannot drift from the preset.
