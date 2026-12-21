# Architecture: model-builders

**Status.** This is the architecture map. Code and gates settle what exists. This file settles the
shape. Rules, traps, design, licensing, and process live in `agent_memory/`. Claims live in the root
`REQUIREMENTS.md` and each member's `tests/REQUIREMENTS.md`.

## 1. Product and deployable

A static site, no backend: a landing page and three WYSIWYG SVG builders (pyramid, shift-left/right
graph, test automation mindsets). Each exports PNG and SVG and keeps its model in the URL. The site
is one origin. Each builder is a subpath, and a share link is the save file.

`dist/` has `index.html`, `404.html`, and one `fonts/`. Each `dist/<app>/` has `index.html`,
`styles.css`, and one JS bundle. No subdirectories, no font copy. All URLs are relative.

## 2. Packages and boundaries

`apps/*`, `harness/*`, `packages/*`, and `tools/*`. No Turborepo, changesets, or publishing.
Versions in `pnpm-workspace.yaml` as `catalog:`.

Runtime, TS source, no build: `theme` (theme, preference, `tokens.css`), `fonts` (woff2, manifest,
faces, export data-URIs), `styles` (`STYLE_MENU`, factory, registry, contrast, fills,
`STYLE_COLORS`, `CHROME_BASE`, chrome sheets), `svg` (SVG primitives), `builder` (`Builder<TModel>`,
`#p=`, guards, fill wire), and `ui` (shell, controls, picker, inline editor, canvas pointer, export
dialogs. No domain rendering).

`styles` imports no `@repo/*`. `svg` and `builder` import `styles`. `ui` imports `builder` (type
only), `styles`, `svg`, `theme`, and `fonts`. The graph is acyclic.

Harness tier: `harness/typescript-config` (`@repo/harness-typescript-config`, the shared compiler
presets), `harness/oxlint-config` (`@repo/harness-oxlint-config`, the portable strict oxlint
factory), `harness/node-tool-build` (`@repo/harness-node-tool-build`, the generic Node CLI bundling
factory and `HARNESS_OUT_DIR`), `harness/test-config` (`@repo/harness-test-config`, the generic unit
and component test factories and `createServeCommand`), `harness/workspace-state`
(`@repo/harness-workspace-state`, the git and working-tree primitives), `harness/serve`
(`@repo/harness-serve`, the zero-dependency static server built to `harness/dist/serve.js`) and
`harness/board` (`@repo/harness-board`, the board CLI built to `harness/dist/cli.js`). Product-side
tooling: `build-config` (web build, shell, minify, and temporarily the product build entries: site
assembly, output-contract verification and dead-CSS audit), `test-config` (the app-shaped GUI
factory, canvas stub and baseline tolerance), and `e2e-support` (tests only).

The tool surface is two private CLI packages under `tools/` - `@repo/tool-gate` and
`@repo/tool-scaffold` - workspace-tier machinery, not product members. The bundling configs use
`defineNodeToolBuild()` (`@repo/harness-node-tool-build`) with non-destructive `clean: false`: the
tool packages emit their entries into one shared `tools/dist/` folder (each config passes its own
`'../../tools/dist'` literal), flat unique-named `<entry>.js` files: the gate entries (`gate`,
`wait-for-gate`, `gate-tree`, `verify`, `verify-encoding`, `verify-baseline-drift`, `verify-risks`,
`verify-references`, `check-result` and `scaffold-result`) and `create-builder`. `harness/board` and
`harness/serve` pass `HARNESS_OUT_DIR` (`../../harness/dist`) and emit `harness/dist/cli.js` and
`harness/dist/serve.js`; `packages/build-config` builds its three product entries (`assemble-site`,
`verify-build`, `audit-css`) to its own `dist/`. `@repo/harness-board` has no bare `build` script,
so `pnpm build:harness` skips it; `pnpm board` runs its scoped `build:cli` and then
`node harness/dist/cli.js`, never `.ts` source. A root script builds the tier it runs
(`build:harness`, `build:tools`; `build` and `test` run both, `serve` runs `build:harness` and
`verify` runs `build:tools`), so a caller's entry point is the `pnpm` script, never a
`node tools/dist/*.js` or `node harness/dist/*.js` path; `pnpm gate:wait` (its compiled waiter
beside a live gate, no build), the gate's own tasks, the app `serve:web` scripts and
`createServeCommand()`'s Playwright `webServer` are the exceptions (build.md).
`tools/scaffold/template-builder/` is the scaffolder's runtime asset beside `src/`, never copied
into `tools/dist/`. `harness/workspace-state/src/tree-state.ts` is the one owner of the git and
working-tree primitives, exported through `@repo/harness-workspace-state`; `tools/gate` and
`harness/board` import that package entry directly (the board's audit imports `treePathDrift` from
`@repo/harness-workspace-state`, never `tools/gate`), while `harness/workspace-state/tests/unit`
imports it by path. Each bundling package is transpiled by `defineNodeToolBuild()` and typechecked
separately by its `typecheck` chain - `tsc --noEmit` over `src/`, the `tsconfig.node.json` project
over its `*.config.ts`, and the `tests` project where it has one - then linted and format-checked;
the package boundary rules cruise `apps/`, `harness/`, `packages/` and `tools/`. `tools/gate` and
`harness/board` each carry a `tests/unit` tier that `pnpm -r test` runs, `harness/serve` has no test
tier, and the scaffolder's template and create-builder tests live in `tests/workspace/contract/`.
Every app, harness member, package and tool carries `tests/REQUIREMENTS.md` and `tests/RISKS.md`; a
missing one fails `verify:risks`.

Boundaries:

- No app imports another app or a tool (`no-app-to-app`, `no-app-to-tool`). No package imports an
  app or a tool (`no-package-to-app`, `no-package-to-tool`).
- No tool imports an app or another tool (`no-tool-to-app`, `no-tool-to-tool`).
- One entry point per package. Import `@repo/<name>`, never a file inside it (the
  `@repo/harness-typescript-config` JSON presets are `package.json` subpath exports read by
  `extends`, not source entries; `@repo/styles`' `chrome-sheets` subpath is the one extra source
  subpath, so a `tsdown.config.ts` can load `CHROME_SHEETS` under Node's native ESM loader —
  `monorepo.md`).
- No app or package outside `e2e-support` imports it from `src/`.
- No cycles. Dependency-cruiser is not type-aware.
- A `@repo/*` in app `src/` is a devDependency. A dependency ships a bare specifier the browser
  cannot resolve.

Details: `agent_memory/monorepo.md`.

## 3. Builder contract

A builder is data plus its own model, renderer, and editor. Two descriptors, one boot function, no
fork of the shell.

1. `Builder<TModel>` in `builder`: `id`, `title`, `createDefaultModel`, `cloneModel`, `parseModel`,
   `encodeModel`, `decodeModel`.
2. `BuilderManifest<TModel, TEditor>` in `ui`: `meta`, `builder`, `styleState`, `isValidStyleId`,
   `editor.create` with optional `keys`, `exportSheet`, `invalidHashMessage`, and optional
   `validateStyles`.
3. `createBuilderEntry(manifest)` is the boot: hash, exporter, panels, shell, shortcuts,
   `?validate-styles`, `start()`. An app's `index.ts` is four lines.

`exportSheet` supplies `subject`, `render`, optional `measure` and `legendAvailable`, and `options`.
`createSheetExporter` turns a request into a file. `createAppExportPanels` builds both dialogs.
`export-options.ts` is import-free data read by the build and the manifest.

`createBuilderApp` owns the shell: theme, style, share, and export controls, plus shortcuts.
`ui/src/app-shell.html` is the one markup every app renders.

URL state: `createHashState` owns the `#p=`/`#s=` envelope (parameter names, style validation, the
`replaceState` write); `pickStyleId`, behind the shell's `resolveStyle`, owns
link-beats-stored-beats-default. `createUrlSync` debounces that write and reports pending through
`onPendingChange`; the shell mirrors it to `data-url-state` on `<html>`. No code polls
`location.hash`.

New builder: an `apps/<name>` package with both descriptors and its own model, renderer, and editor.
`pnpm run create builder <name>` emits it.

Two shapes: a shipped builder has `styles/index.ts` (seven-id registry) and `editor.ts`. A scaffold
has one `classic` seed in `style.ts` and paints through its inline view in `builder.ts`, which calls
the scaffold's own `renderSheet`. Every app dispatches canvas presses from `src/editor/pointer.ts`
through the shared canvas-pointer kit; the scaffold emits that module wired with an empty candidate
list and stays paint-only. Gates understand both.

Public ids do not move: style ids, `#s=`, `#p=`, `model-builders:*` keys, bundle names, `data-*`,
and classes tests select. List: `agent_memory/model-builders.md`.

## 4. Extension points

Add the case to the existing point. A second mechanism is the repo's most common mistake. A shared
control takes only the part every adopting app agrees on; domain rules stay in the app.

- Style: `vocabulary.ts` + `styles/<id>.ts` seed + `styles/index.ts`. `STYLE_MENU` is the id list.
- Shape: `SHAPES` + `SHAPE_LABELS` + `shapeProfile`.
- Preset, toolbar, key, field: `createPresetPicker`, `createToolbarComposer` or `createToolbar`,
  `defineKeymap` and `bindKeymap`, `createInlineTextEditor`.
- Canvas press: `createCanvasPointer` with the app's ordered `{ match, consume }` candidates; hit
  rules and drag math stay in the app.
- Fill: `ShapeFill` + one fill rule. Picker in `ui`.
- Export option: import-free `export-options.ts`.
- Shell token: `app-shell.html` + `SHELL_VALUE_KEYS` + each app's `values`.
- Builder: `pnpm run create builder`.

Styles: one vocabulary per app, pure seeds, one registry. `STYLE_COLORS` is the one colour source.
Canvas types stay in apps. Fonts in `svg`. Each app owns its renderer and layout. No shared
renderer. Rules: `styles.md`, `model-and-shapes.md`, `rendering.md`, `layout-and-export.md`.

One owner per fact: a shared token, style, or list has one home. Two copies that must agree are
drift even while they agree. The style is chrome, not model data. It lives in `data-style` and root
custom properties, never in the payload.

## 5. Build and CSS

- `pnpm build` runs `build:harness`, then `pnpm -r build` (each app's `typecheck` and `tsdown`, plus
  the `tsdown` bundle builds of `packages/build-config`, the tools and `harness/serve`), then the
  built `packages/build-config/dist/assemble-site.js`. `defineWebBuild` owns the ESM build, minify,
  and `build:done` (compose `styles.css`, copy fonts, render shell, minify). `createShellOptions`
  owns template and bundle name.
- `styles.css` and `fonts/` have one owner: the hook. Never use tsdown `copy`.
- The only shared-package outputs are the gitignored `ui` and `svg` `dist/e2e` harness bundles, the
  generated font files and manifest, the built font generator under `packages/fonts/scripts/dist/`,
  the built product build entries under `packages/build-config/dist/`, the bundling `tools/*` CLIs
  emitting their entries into the one shared `tools/dist/` folder (`clean: false`), and the harness
  CLI entries (`harness/dist/serve.js` and `harness/dist/cli.js`).
- `app-meta.ts` and `export-options.ts` have no imports, so `tsdown.config.ts` loads them in Node
  with `.ts`; the app and `ui` configs read `CHROME_SHEETS` from the self-contained
  `@repo/styles/chrome-sheets` subpath because the styles barrel's extensionless re-exports are not
  native-loadable. `app-meta.id`, `fileBase`, and the directory are equal.
- `build:fonts` builds `packages/fonts/scripts/build-font.ts` with `defineNodeToolBuild()` to
  `packages/fonts/scripts/dist/`, then runs the built script. `@repo/fonts` is not a tool.
- `harness-test-config` cannot live in `harness-node-tool-build`. `harness-typescript-config` has no
  lint wrapper. Both prevent cycles.
- `packages/build-config/src/assemble-site.ts` discovers `apps/*`, copies each `dist/web`, and ships
  `site/index.html`, `site/404.html`, and one `fonts/`. Bundles request `../fonts/`. `verify-build`
  enforces the file set and the single font folder.
- `pnpm verify` is the gate. No CI. `pnpm test` is the test suite (unit, GUI, and site);
  `verify:workspace` runs inside `verify`. Details: `agent_memory/build.md`.

CSS: `theme/tokens.css` (neutral palette), `styles/chrome/{base,color-picker,inline-editor}.css`
(shell frame, picker, editor; the list is `CHROME_SHEETS` in `styles/src/chrome/sheets.ts`), and
`apps/<app>/src/styles.css` (canvas rules and identity). Load order: tokens, chrome, app. A shared
frame selector rule is drift (`shell-drift.test.ts`).

## 6. Tests and public contract

Four tiers: unit (`packages/*/tests/unit`, `apps/*/tests/unit`, `harness/*/tests/unit`,
`tools/gate/tests/unit`), GUI (`packages/{ui,svg,e2e-support}/tests/e2e`, `apps/*/tests/e2e`), site
(`tests/site`), and workspace conformance (`tests/workspace`). Member unit tests run through
`pnpm -r test` like any package. `e2e-support` owns the shared suite: `createGotoApp`,
`describeShellFrame`, `describeStyleBaselines`, `expectSettledScreenshot`, and `holdNextEncode`; its
own page-only suite (`webServer: false`, one Chromium page at `about:blank`) proves the page-only
config shape (`page-only.spec.ts`), the comparator's fixed-fixture proof (`engines.spec.ts`), the
settle proof (`settle.spec.ts`), the raw-pointer proof (`pointer.spec.ts`), the encode-hold proof
(`encode-hold.spec.ts`), the shell-frame assertion proof (`shell-frame.spec.ts`), and the
settled-capture comparison proof (`visual.spec.ts`). Only `tests/` may import it. The workspace
tier's `tests/workspace/canvas-pointer.test.ts` reds when an app declares a local editor-host
contract or drops the `@repo/ui` canvas-pointer kit import or call in `src/editor/pointer.ts`.

Ids: `REQ-NN` (shell), `REQ-app-<tag>-NN`, `REQ-harness-<tag>-NN`, `REQ-pkg-<tag>-NN`,
`REQ-tool-<tag>-NN`, declared once in the root `REQUIREMENTS.md` (shell) or a member's
`tests/REQUIREMENTS.md`. The coverage reviewer writes a risk whose `Requirements` row names it; the
id scheme and the mapping are `agent_memory/tests.md`. A member's spec cites the risk, never the
requirement. `verify:risks` checks the chain: every declared requirement is named by a risk, every
`RISK` cited by a test is declared, and a `REQ` citation in a test is an error. Its citation surface
includes `tools/*/tests` and `harness/*/tests` specs; every app, harness member, package and tool
carries its own `tests/REQUIREMENTS.md` and `tests/RISKS.md`, and a missing one fails. A claim with
no requirement, or a requirement with no risk, is debt. Rules: `agent_memory/tests.md`. The public
contract is:

- `#p=` is URL-safe base64 of DEFLATE JSON (`builder` payload, not `hash.ts`). `#s=` is a style id,
  omitted for classic. URL beats stored, stored beats default. Invalid hash: message plus default.
- Storage: `model-builders:{theme,style,color-model,png-export,svg-export}`.
- Style ids: classic, draftsman, contrast, toon, de-stijl, unicorn, bartosz. Same seven and order
  everywhere.
- Bundle: `model-<app-id>.js`. Download base: `<app-id>`.
- DOM: the `data-*` hooks and class names tests select are public. The suites are the inventory;
  `agent_memory/chrome-ui.md` holds the shell hooks and their invariants.

## 7. Portability guidance

The artifacts below are portable as-is: each can be reused outside this workspace without product
knowledge. The condition beside each says what keeps that true; a change that breaks it is
portability drift, not a local detail.

- `harness/typescript-config` — stays portable while its presets are compiler options only: no repo
  paths, no `include`, no product types. Adding a path, an app include, or a workspace layout
  assumption breaks it.
- `harness/oxlint-config` — stays portable while the factory takes the caller's ignores, rules,
  overrides and linter options and the shared preset encodes no repo path and no model-builders
  rule. A default naming this repo's directories, or a repo-only rule exemption inside the preset,
  breaks it.
- `harness/workspace-state` — stays portable while it remains root-parameterized git and
  working-tree primitives with no board, gate, or product knowledge. The `agent_memory/**` exclusion
  in `tree-state.ts` is this repo's one constant; adding another repo constant or dropping the root
  parameter breaks it, and that exclusion should become a caller option before another workspace
  adopts the package.
- `.agents/skills/technical-writing`, `.agents/skills/unslop`, `.agents/skills/writing-for-agents`,
  `.agents/skills/changelog-writing`, and `.agents/skills/kanban-markdown` — stay portable while
  they address the caller, name no agent role, product, or repo path (`agent_memory/skills.md`).
  Naming this repo's files, board ids, or model-builders rules breaks portability; put that in the
  repo's own skill copy or a project template.
- `opencode.jsonc` — stays portable while it is only the read-only git permission allowlist. Adding
  repo paths, project commands, or model-builders-specific rules breaks it.

`agent_memory/model-builders.md` "Settled, do not reopen" outranks this file.

Details, traps, selectors, timings, baselines, and APIs live in `agent_memory/` and
`tests/REQUIREMENTS.md`.
