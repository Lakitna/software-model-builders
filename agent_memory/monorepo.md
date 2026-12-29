# Monorepo facts

Index: `index.md`; rules: `process.md`, `model-builders.md`. Site-wide.

- **Layout:** a pnpm workspace (`apps/*`, `harness/*`, `packages/*`, `tools/*`) with no Turborepo.
  Root scripts delegate to `pnpm -r`; root `test` runs the non-app workspace members at
  `--workspace-concurrency=4`, then `apps/*` at `--workspace-concurrency=1`; `apps/*` and the
  `test:packages` / `test:site` suites stay serial because two browser suites at once CPU-starve
  each other. Ports: pyramid 8081, graph 8082, mindsets 8100, `@repo/ui` 8083, `@repo/svg` 8084,
  `@repo/e2e-support` 8085, site suite 8090.
- **Catalog:** third-party versions live once in `pnpm-workspace.yaml` as `catalog:`. `tsrs` is the
  workspace typecheck CLI, exact-pinned and run in default mode (no `--fast`); `typescript` stays at
  the root for the VS Code tsdk and every member that invokes a typecheck script declares `tsrs` in
  `devDependencies` instead of `typescript`.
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
  types natively, which is how oxlint loads `@repo/harness-oxlint-config` from the root
  `oxlint.config.ts`. A package entry that a Node config loader imports must be one self-contained
  module, because Node's ESM resolver cannot follow an extensionless relative import in a JIT
  barrel; that is why `@repo/web-build`, `@repo/harness-node-tool-build`, `@repo/app-test-config`,
  `@repo/harness-test-config` and `@repo/harness-oxlint-config` are single-file entries. An explicit
  `./sibling.ts` specifier resolves once the package project and consumers set
  `allowImportingTsExtensions`, as `tsrs` and `tsdown` need: `@repo/harness-workspace-state`'s
  `src/index.ts` imports `./tree-state.ts`, and `tsdown` inlines it into the compiled
  `harness/dist/cli.js`, `harness/dist/gate.js` and `tools/dist/verify-baseline-drift.js`. A JIT
  package can expose a self-contained subpath for a Node loader: `@repo/styles/chrome-sheets`
  resolves to `src/chrome/sheets.ts`, which imports nothing, so a `tsdown.config.ts` can read
  `CHROME_SHEETS` while the barrel stays consumer-only.
- **CRITICAL: a `@repo/*` package imported from an app's `src/` is a devDependency, never a
  dependency.** tsdown auto-externalizes `dependencies`, which ships a bare `@repo/…` specifier the
  browser cannot resolve, and the app dies at boot.
- **The portable oxlint factory's `strictConfig` takes caller `ignores`, `rules`, `overrides` and
  linter `options`,** with the root `oxlint.config.ts` supplying this repo's settings (including
  `typeAware` and `reportUnusedDisableDirectives`). `@repo/harness-typescript-config`'s `base.json`
  is self-contained (an `extends` escaping the package breaks under symlink resolution) and carries
  no `include`.
- **Packages:** `theme`, `fonts` (owns the woff2 files), `styles` (primitives, registry, contrast,
  recipes, validation; style data stays per app), `ui` (DOM, controls, history, settings, gestures,
  export plumbing, dialog kit), `svg` (element builders, `serializeSvg`, text metrics, noise),
  `builder` (the `Builder<TModel>` contract and the shape-fill wire codec). Generic config tooling
  lives in `harness/`; product tooling lives in `tools/` (`builder-scaffold`, `baseline-drift` and
  `e2e-support` included). `packages/` holds only the six runtime packages: `builder`, `fonts`,
  `styles`, `svg`, `theme` and `ui`.
- **`@repo/e2e-support` owns no storage-key literal.** `tools/e2e-support/src/keys.ts`'s
  `STORAGE_KEYS` re-exports the constants from `@repo/theme` and `@repo/ui`, so a typo in an owner
  constant reaches every suite. Its consumers read `STORAGE_KEYS.theme`, `style`, `colorModel`,
  `pngExport` and `svgExport`.
- **`@repo/harness-typescript-config` owns the compiler options; apps only extend it.** Every
  `apps/*/tsconfig.json` extends `@repo/harness-typescript-config/browser-app.json` plus
  `include: ["src"]` and the node reference; each `tests/tsconfig.json` extends the same preset with
  `types: ["node"]`. `tests/workspace/contract/app-tsconfig.test.ts` fails if an app re-inlines
  `compilerOptions`. The package carries no `@repo/*` devDependency because every other harness
  member dev-depends on it, so any such dependency would close a workspace dependency cycle; its
  vitest config is self-contained. Do not add a wrapper or dependency on the other harness members
  without breaking that cycle first.
- **A preset is proven by its resolved chain, not its file-local keys.**
  `harness/typescript-config/tests/unit/app-tsconfig.test.ts`'s `resolveConfig` resolves every
  preset through `tests/unit/tsconfig-reader.ts`, a local JSONC reader that merges the `extends`
  chain because `typescript@7` dropped the classic compiler API from its root export, so the
  asserted values are the inherited ones. Deleting `types: []` from `base.json` reds the base and
  browser cases.
- **`harness/` is the product-free tier for generic tooling.** `pnpm-workspace.yaml` lists
  `harness/*`; `harness/typescript-config` (`@repo/harness-typescript-config`),
  `harness/oxlint-config` (`@repo/harness-oxlint-config`), `harness/node-tool-build`
  (`@repo/harness-node-tool-build`, the generic Node CLI bundling factory and `HARNESS_OUT_DIR`),
  `harness/test-config` (`@repo/harness-test-config`, the generic unit/component test factories and
  `createServeCommand`), `harness/workspace-state` (`@repo/harness-workspace-state`, the git and
  working-tree primitives), `harness/serve` (`@repo/harness-serve`, the zero-dependency static
  server built to `harness/dist/serve.js`), `harness/scaffold` (`@repo/harness-scaffold`, the
  generic template renderer exported from `src/index.ts` with its CLI entry built to
  `harness/dist/scaffold.js`), `harness/board` (`@repo/harness-board`, the board CLI built to
  `harness/dist/cli.js`), `harness/gate` (`@repo/harness-gate`, the gate CLI and library built to
  `harness/dist/`) and `harness/conformance` (`@repo/harness-conformance`, the repo-wide checks of
  harness conventions run from `verify:workspace`) live there, with the `REQ-harness-<tag>-NN` /
  `RISK-harness-<tag>-NN` namespace and the `harness` ledger group in
  `harness/gate/src/verify-risks-ledger.ts` `GROUPS` (id grammar: `harness/gate/src/ids.ts`
  `MARKER`). Product-shape config-contract tests live product-side in `tests/workspace/contract/`.
- **`harness/board` is a tsdown bundling package whose script is `build:cli`, not a bare `build`.**
  `build:harness` skips it; the root `board` script runs its scoped `build:cli` to build one `cli`
  entry into `harness/dist/cli.js` and runs that compiled file, so `pnpm board` needs no prior
  `build:harness` and never runs `.ts` source. Its relative imports carry `.ts`, and its
  `tsconfig.json` sets `allowImportingTsExtensions`. `harness/board`'s `src/model/` owns the
  frontmatter, order and closing-policy model, `src/board/read.ts` is its one read path,
  `src/board/{lock,write}.ts` hold the writer lock and write helpers, `src/commands/write/` holds
  `move`, `new`, `place` and `merge`, and `src/command.ts` with `src/registry.ts` form the command
  extension point the `src/cli.ts` dispatcher resolves `pnpm board <command>` through.
- **`tools/` is the product-layer workspace tier.** `pnpm-workspace.yaml` lists `tools/*`. Its
  source-exported JIT libraries are `tools/web-build` (`@repo/web-build`, exporting
  `./src/tsdown.ts`: `defineWebBuild`, the shell contract, the chrome-sheet join and font copy) and
  `tools/app-test-config` (`@repo/app-test-config`, exporting `./src/index.ts`:
  `defineBrowserTestConfig`, `installCanvasStub` and the baseline tolerance); its CLI members
  `tools/site-build` (`@repo/site-build`, `assemble-site` and `verify-build`), `tools/css-audit`
  (`@repo/css-audit`, `audit-css` and its `audit-css-declarations.json`), `tools/baseline-drift`
  (`@repo/baseline-drift`, `verify-baseline-drift`) and `tools/builder-scaffold`
  (`@repo/builder-scaffold`, `builder-scaffold` with its `template-builder/` runtime asset) build
  into `tools/dist/` through `defineNodeToolBuild()` with `clean: false`, and `pnpm build:tools`
  builds the tier's CLI members. `tools/e2e-support` (`@repo/e2e-support`) is the tests-only product
  tool: shared Playwright helpers consumed only from `tests/`, with a page-only `test:e2e` suite, a
  `browser-app.json` tsconfig that opts into Node types, and its own ledgers. Product-layer tools
  are private `0.0.0` members of one of three shapes: a CLI package built by `defineNodeToolBuild()`
  into the tier's output folder with `clean: false` (its guards extend `node-tooling.json` and add
  `tsconfig.node.json`), a source-exported JIT library exporting its public entry like a
  `packages/*` runtime library, or a tests-only kit with a `tests/REQUIREMENTS.md`/`tests/RISKS.md`
  and no runtime entry. Every tool carries its own `typecheck`, lint/format, ledger and file-size
  obligations; a tool with a unit tier also carries a `vitest.config.ts` using
  `defineUnitTestConfig({ setupFiles: [] })`. Product tools are not imported by product runtime
  packages, a harness member never imports a product member, and `no-tool-to-tool` keeps tools
  independent; apps may import a product tool library's public entries. The seven product members
  are `builder-scaffold`, `web-build`, `site-build`, `css-audit`, `app-test-config`,
  `baseline-drift` and `e2e-support`; the product scaffolder's `builder-scaffold` entry builds into
  `tools/dist/` and the root `create` script runs that compiled entry.
- **`harness/serve` has no unit tier.** `RISK-harness-serve-01` is `low_risk`; `harness/serve`
  carries no `test` script, no `vitest.config.ts` or `tests/tsconfig.json`, and its `typecheck` is
  `typecheck:src && typecheck:config`. `pnpm -r test` skips it; `pnpm -r typecheck` and `lint` still
  cover it. `parseServeArguments` and its `ServeArguments` interface stay module-private: the
  function's only caller is `startServer`, so no export is offered for a tier that does not exist.
- **Product tool entries build into `tools/dist/`.** `assemble-site` and `verify-build` live in
  `tools/site-build`, `audit-css` with its `audit-css-declarations.json` in `tools/css-audit`,
  `verify-baseline-drift` in `tools/baseline-drift`, and `builder-scaffold` in
  `tools/builder-scaffold`, all built into `tools/dist/`. `builder-scaffold` owns the product
  template (`tools/builder-scaffold/template-builder/`) and post-steps, imports the generic renderer
  from `@repo/harness-scaffold` as a product→harness edge, and its compiled entry at
  `tools/dist/builder-scaffold.js` resolves the template beside its source.
- **A primitive two members share lives in `harness/`, never in one of them.** No product tool may
  import another (`no-tool-to-tool`), so git and working-tree primitives live in
  `@repo/harness-workspace-state`, an importable JIT package under `harness/`. This is why
  `tree-state.ts` is not under `tools/` or under `harness/board`.
- **Boundaries (`pnpm boundaries`):** `oxcruise apps harness packages tools` with
  `oxcruise.config.ts` (pinned exactly `0.8.0`, pre-1.0) cruises `apps`, `harness`, `packages` and
  `tools`. Product members (apps, packages, tools) may import `@repo/harness-*` public entries; no
  harness member imports an app, package or tool; no package imports an app or a tool; no app
  imports another app; no tool imports an app or another tool; no app, package or tool `src/`
  imports `@repo/e2e-support`; no deep imports into packages, harness packages or tools; no runtime
  cycles and no path into `node_modules`. The `forbid` rules are `no-app-to-app`,
  `no-package-to-app`, `no-tool-to-app`, `no-package-to-tool`, `no-tool-to-tool`,
  `no-harness-to-product`, `no-src-into-e2e-support`, the deep-import rules (allowing only the
  public entries `src/index.ts`, `src/theme.ts`, `src/fonts.ts`, `src/tsdown.ts`,
  `src/chrome/sheets.ts` for packages, the harness `src/index.ts` entries for `node-tool-build`,
  `oxlint-config`, `scaffold`, `test-config` and `workspace-state`, and the tool public entries
  `tools/web-build/src/tsdown.ts`, `tools/app-test-config/src/index.ts` and
  `tools/e2e-support/src/index.ts` — the TS entries actually in each `package.json` `exports`) and
  `no-path-into-node-modules`. Every `forbid` rule sets `to.typeOnly: false`, which matches only
  non-type-only dependencies, so an `import type` edge is not a boundary violation and does not
  count. Of the six `correctness` rules, only `circular-dependencies` stays `error`; the other five
  are `off` because only cycles and boundaries run and Knip owns unused code.
  `circular-dependencies` is runtime-only: oxcruise keeps `import type` edges as `type-only` kinds
  and the rule ignores them by default, so two modules may reference each other through types only.
  `categories: { suspicious: "off" }` because Knip stays the dead-code gate. `ignorePatterns` covers
  `**/dist/**`, `**/node_modules/.pnpm/**` and `**/.baseline/**` rather than all of `node_modules`,
  so a literal path into `node_modules` outside `.pnpm` stays visible to the forbid rule;
  `doNotFollow` covers `**/node_modules/**`. Oxcruise always extracts
  `new URL(..., import.meta.url)`, and with `unresolved-dependencies` off those fixture-root
  directory specifiers do not report; rules see only resolvable imports. A new package or harness
  source entry name is an `oxcruise.config.ts` deep-import `forbid` edit. `pnpm boundaries` warns
  that `no-path-into-node-modules` matched no module on a clean tree because no non-`.pnpm`
  `node_modules` module exists until one is seeded.
- **Package size is not itself a boundary defect (owner rule).** A large package is fine while its
  scope is clear and its internal modules have clear boundaries; a new package needs a distinct
  scope and dependency direction, not a line count. `@repo/ui`'s internal modules follow the folder
  plus `index.ts` boundary pattern (`src/color-picker/`).
- **The canvas-pointer kit belongs in `@repo/ui` (owner rule).** It is a shared control primitive
  beside `gesture.ts` and the inline editor, with no domain; do not create `@repo/editor` for it
  unless editor-specific machinery becomes a distinct scope above the controls.
- **`createServeCommand()` in `@repo/harness-test-config` is the one owner of the serve command.**
  Both GUI factories and the root `playwright.config.ts` call it; it builds
  `"<build> && node \"<abs>/harness/dist/serve.js\" <root> <port>"` with the entry resolved from
  `import.meta.url` and forward-slashed so Windows and POSIX get one string. Oxcruise reads imports,
  not command strings, so renaming `harness/dist/serve.js` breaks six suites at runtime while
  `pnpm boundaries` stays green; change the one helper. The three app `serve:web` scripts and
  `tools/builder-scaffold/template-builder/package.json.tmpl` spell the same built path.
- **`@repo/ui` reaches `@repo/builder` for the `Builder<TModel>` type only.** The manifest is
  generic over it (`builder-manifest.ts` uses `import type`), so the edge is erased at build time
  and `circular-dependencies` ignores type-only edges by default. A runtime import from `@repo/ui`
  into `@repo/builder` would be a new dependency edge.
- **A new hook in a shared runtime package is opt-in and app-neutral.** When `@repo/ui` (or
  `@repo/svg` or `@repo/styles`) grows an option that acts on the caller's DOM, an omitted option
  must leave the caller's own markup untouched, never a shared default that applies a rule no app
  opted into, and any copy the package writes names no app's model. The change that adds the hook
  carries its own proving test. An app-specific rule belongs in the app's manifest, reaching the
  shell through the extension point.
- **`src/app-meta.ts` is the app's identity.** It holds plain constants only (`id`, `title`,
  `pageTitle`, `canvasId`, `canvasLabel`, `toolbarId`, `toolbarLabel`, `fileBase`) with no imports,
  so `tsdown.config.ts` can load it in Node. `id === fileBase === directory`, enforced by
  `tests/workspace/contract/app-meta.test.ts`. A config importing it writes `./src/app-meta.ts` with
  the extension included, because `allowImportingTsExtensions` is set in every `tsconfig.node.json`
  and extensionless fails in tsdown. The duplicate-declaration half walks the app's `src/` for `.ts`
  files matching `export const|let|var APP_META`, so a second declaring file reds the suite.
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
  `tests/workspace` and `harness/conformance` suites (`pnpm verify:workspace`, inside `pnpm verify`)
  read the tree: `tests/workspace` asserts the product shape every app shares and
  `harness/conformance` the harness conventions; their inventory and bounds are `tests.md`.
- **Scaffolding:** `pnpm run create builder <name>` (the script is `create`, which builds
  `build:tools` and runs `tools/dist/builder-scaffold.js`). Do not use `pnpm create builder`, which
  resolves the npm package `create-builder` and downloads it. The template emits the delivered
  anatomy (import-free `app-meta.ts`, a `builder.ts` manifest that `index.ts` boots,
  `vocabulary.ts`, one `classic` style seed, and `model.ts` with the `#p=` codec). Its acceptance
  gates and the placeholder exception live in `build.md`. It ships one style and no visual spec, so
  it owes no baselines. `tools/builder-scaffold/tests/unit/app-template.test.ts` scans the templates
  so they cannot drift from the preset.
