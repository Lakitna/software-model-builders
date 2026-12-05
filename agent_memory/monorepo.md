# Monorepo facts

Index and rules: `model-builders.md`. Site-wide.

- **Layout:** pnpm workspace (`apps/*`, `packages/*`), no Turborepo. Root scripts delegate to
  `pnpm -r`; root `test` pins `--workspace-concurrency=1` because two browser suites at once
  CPU-starve each other. Ports: pyramid 8081, graph 8082, mindsets 8100, `@repo/ui` 8083,
  `@repo/svg` 8084, `@repo/e2e-support` 8085, site suite 8090.
- **Catalog:** third-party versions live once in `pnpm-workspace.yaml` as `catalog:`.
- **No versioning/publishing tooling:** every package is `private` at `0.0.0`. Changesets were
  REMOVED on purpose (owner, 2026-10-31) — do not reintroduce `.changeset/`, a `changeset` script,
  `version-packages` or the catalog entry.
- **JIT packages:** `packages/*` export `./src/*.ts` — bundlers and linters compile them at build
  time; no package compiles its exports and none publishes a `dist` — the only package outputs are
  the gitignored `dist/e2e` harness bundles in `ui` and `svg`, plus the generated font files in
  `@repo/fonts`. Node strips the types natively, which is how ESLint loads `@repo/eslint-config`
  from a `.js` config.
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
- **Boundaries (`pnpm boundaries`):** no app imports another app, no package imports an app, no deep
  imports into packages (one entry = each `exports["."]`), no cycles. Rules only see _resolvable_
  imports, and capture groups resolve per rule — a sibling-app exemption needs a negative lookahead.
  **A rule whose `from` pattern matches a package's own `src/` also forbids that package's internal
  imports.** `no-circular` is not type-aware: `.dependency-cruiser.mjs` leaves
  `tsPreCompilationDeps` off, so an `import type` edge is not followed. Two modules may therefore
  reference each other through types only while the value edge runs one way — the shape that lets a
  split keep its shared types in the original module (measured on `color.ts`, 2026-11-25).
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
