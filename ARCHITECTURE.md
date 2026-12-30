# Architecture: model-builders

**Status.** This is the architecture map. Code and gates settle what exists. This file settles the
shape. Rules, traps, design, licensing, and process live in `agent_memory/`. Claims live in the root
`REQUIREMENTS.md` and each member's `tests/REQUIREMENTS.md`.

## 1. Product and deployable

A static site, no backend: a landing page and three WYSIWYG SVG builders (pyramid, shift-left/right
graph, test automation mindsets). Each exports PNG and SVG and keeps its model in the URL. The site
is one origin. Each builder is a subpath, and a share link is the save file.

`dist/` has `index.html`, `404.html`, `licenses.html`, and one `fonts/`. Each `dist/<app>/` has
`index.html`, `styles.css`, and one JS bundle. No subdirectories, no font copy. All URLs are
relative.

## 2. Packages and boundaries

`apps/*`, `harness/*`, `packages/*`, and `tools/*`. No Turborepo, changesets, or publishing.
Versions in `pnpm-workspace.yaml` as `catalog:`.

`apps/*` holds the three builders: `test-pyramid`, `shift-left-right`, and
`test-automation-mindsets`.

`packages/*` holds the six product runtime packages only: `theme` (theme, preference, `tokens.css`),
`fonts` (woff2, manifest, faces, export data-URIs), `styles` (`STYLE_MENU`, factory, registry,
contrast, fills, `STYLE_COLORS`, `CHROME_BASE`, chrome sheets), `svg` (SVG primitives), `builder`
(`Builder<TModel>`, `#p=`, guards, fill wire), and `ui` (shell, controls, picker, inline editor,
canvas pointer, export dialogs. No domain rendering). They are TS source with no build; bundlers
compile them at build time. `styles` imports no `@repo/*`. `svg` and `builder` import `styles`. `ui`
imports `builder` (type only), `styles`, `svg`, `theme`, and `fonts`. The graph is acyclic.

`harness/*` is the product-free engine tier: the generic CLI members and generic tooling packages,
one concern per member. Tooling: `harness/typescript-config` (`@repo/harness-typescript-config`, the
shared compiler presets), `harness/oxlint-config` (`@repo/harness-oxlint-config`, the portable
strict oxlint factory), `harness/node-tool-build` (`@repo/harness-node-tool-build`, the generic Node
CLI bundling factory and `HARNESS_OUT_DIR`), `harness/test-config` (`@repo/harness-test-config`, the
generic unit and component test factories and `createServeCommand`), `harness/workspace-state`
(`@repo/harness-workspace-state`, the git and working-tree primitives), and `harness/conformance`
(`@repo/harness-conformance`, the repo-wide checks of harness conventions run from
`verify:workspace`). CLI members: `harness/scaffold` (`@repo/harness-scaffold`, the generic template
renderer exported from `src/index.ts` with its CLI entry built to `harness/dist/scaffold.js`),
`harness/serve` (`@repo/harness-serve`, the zero-dependency static server built to
`harness/dist/serve.js`), `harness/board` (`@repo/harness-board`, the board CLI built to
`harness/dist/cli.js`), and `harness/gate` (`@repo/harness-gate`, the gate CLI and library built to
`harness/dist/`).

`tools/*` is the product layer, a tier of workspace package members, one concern per member, seven
in all: `tools/web-build` (`@repo/web-build`, the shared web-build factory: `defineWebBuild`, the
shell contract, chrome-sheet join and font copy), `tools/app-test-config` (`@repo/app-test-config`,
the app-shaped GUI factory, canvas stub and baseline tolerance), `tools/site-build`
(`@repo/site-build`, site assembly and the `verify:dist` output contract), `tools/css-audit`
(`@repo/css-audit`, the dead-CSS audit and its declarations), `tools/baseline-drift`
(`@repo/baseline-drift`, the baseline-drift check), `tools/builder-scaffold`
(`@repo/builder-scaffold`, the product scaffolder and its `template-builder/` asset), and
`tools/e2e-support` (`@repo/e2e-support`, the tests-only shared e2e kit). `tools/web-build` and
`tools/app-test-config` are source-exported JIT libraries with no tsdown build; `tools/e2e-support`
is tests-only; `tools/site-build`, `tools/css-audit`, `tools/baseline-drift` and
`tools/builder-scaffold` are CLI packages.

The bundling configs use `defineNodeToolBuild()` (`@repo/harness-node-tool-build`) with
non-destructive `clean: false`. The harness CLI members pass `HARNESS_OUT_DIR`
(`../../harness/dist`) and emit flat unique-named `<entry>.js` files there: the gate entries
(`gate`, `wait-for-gate`, `gate-tree`, `verify`, `verify-encoding`, `verify-risks`,
`verify-references`, `check-result` and `scaffold-result`), `harness/dist/cli.js`,
`harness/dist/serve.js` and `harness/dist/scaffold.js`. The product tool CLI members pass
`outDir: '../../tools/dist'` and emit `tools/dist/assemble-site.js`, `tools/dist/verify-build.js`,
`tools/dist/audit-css.js`, `tools/dist/verify-baseline-drift.js` and
`tools/dist/builder-scaffold.js` there. `@repo/harness-board` has no bare `build` script, so
`pnpm build:harness` skips it; `pnpm board` runs its scoped `build:cli` and then
`node harness/dist/cli.js`, never `.ts` source. A root script builds what it runs: `build:harness`
builds the harness entries into `harness/dist/`, `build:tools` builds the product entries into
`tools/dist/`; `build` and `test` run both plus the product package builds, `serve` runs
`build:harness`, `deadcss` and `verify:dist` run `build:tools`, and `verify` and `gate` run
`build:harness` and `build:tools`. So a caller's entry point is the `pnpm` script, never a
`node harness/dist/*.js` or `node tools/dist/*.js` path; `pnpm gate:wait` (its compiled waiter
beside a live gate, no build), the gate's own tasks, the app `serve:web` scripts and
`createServeCommand()`'s Playwright `webServer` are the exceptions (build.md).
`tools/builder-scaffold/template-builder/` is the scaffolder's runtime asset beside `src/`, never
copied into a build output folder. `harness/workspace-state/src/tree-state.ts` is the one owner of
the git and working-tree primitives, exported through `@repo/harness-workspace-state`;
`harness/gate`, `harness/board` and `tools/baseline-drift` import that package entry directly (the
board's audit imports `treePathDrift` from `@repo/harness-workspace-state`, never `harness/gate`),
while `harness/workspace-state/tests/unit` imports it by path. Each bundling package is transpiled
by `defineNodeToolBuild()` and typechecked separately by its `typecheck` chain - `tsrs --noEmit`
over `src/`, the `tsconfig.node.json` project over its `*.config.ts`, and the `tests` project where
it has one - then linted and format-checked; the package boundary rules cruise `apps/`, `harness/`,
`packages/` and `tools/`. Harness members carry `tests/unit` where they have a unit tier
(`harness/conformance` owns its suite at `harness/conformance/tests`, run by the root Vitest
project, and `harness/serve` has no test tier); `tools/baseline-drift`, `tools/builder-scaffold`,
`tools/web-build` and `tools/app-test-config` carry `tests/unit`, `tools/e2e-support` owns its GUI
suite at `tools/e2e-support/tests/e2e`, and `tools/site-build` and `tools/css-audit` carry ledgers
only. Every app, harness member, package and tool carries `tests/REQUIREMENTS.md` and
`tests/RISKS.md`; a missing one fails `verify:risks`.

Boundaries:

- No app imports another app (`no-app-to-app`). No package imports an app or a tool
  (`no-package-to-app`, `no-package-to-tool`). No harness member imports an app, package or tool
  (`no-harness-to-product`). Product members (apps, packages, tools) may import `@repo/harness-*`
  public entries, and apps may import a product tool library's public entry.
- No tool imports an app or another tool (`no-tool-to-app`, `no-tool-to-tool`).
- One entry point per package. Import `@repo/<name>`, never a file inside it (the
  `@repo/harness-typescript-config` JSON presets are `package.json` subpath exports read by
  `extends`, not source entries; `@repo/styles`' `chrome-sheets` subpath is the one extra source
  subpath, so a `tsdown.config.ts` can load `CHROME_SHEETS` under Node's native ESM loader —
  `monorepo.md`). No deep imports into packages, harness members or tools.
- No app, package or tool `src/` imports `@repo/e2e-support` (`no-src-into-e2e-support`). Only
  `tests/` may import it.
- Acyclic runtime imports (`circular-dependencies` via `oxcruise`); boundary rules set
  `typeOnly: false`, which matches only non-type-only dependencies, so an `import type` edge is not
  a boundary violation. No path into `node_modules`.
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
   `?validate-styles`, `start()`. An app's `index.ts` is the two imports and that one call.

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

- `pnpm build` runs `build:harness`, then `build:tools`, then `pnpm -r build` (each app's
  `typecheck:config`, `typecheck:src` and `tsdown`, plus every tier member's `build` script — the
  CLI entries; `harness/board` has no `build` script and is skipped), then the built
  `tools/dist/assemble-site.js`. `defineWebBuild` in `tools/web-build` owns the ESM build, minify,
  and `build:done` (compose `styles.css`, copy fonts, render shell, minify). `createShellOptions`
  owns template and bundle name.
- `tsrs` is the typecheck CLI in the root and every tier, invoked with each project's tsconfig in
  default mode (no `--fast`). `typescript` stays installed at the root for the editor tsdk, and
  `harness/conformance/tests/typecheck-cli.test.ts` holds its pin equal to `tsrs.typescriptVersion`
  (`REQ-harness-conformance-04`).
- Root scripts name the tier they build: `build:harness` builds the harness entries into
  `harness/dist/` (`serve.js`, `scaffold.js` and the gate entries; the board CLI builds there
  through its scoped `build:cli`), and `build:tools` builds the product CLI entries
  (`assemble-site`, `verify-build`, `audit-css`, `verify-baseline-drift` and `builder-scaffold`)
  into `tools/dist/`. A root script still builds what it runs (`build.md`).
- `styles.css` and `fonts/` have one owner: the hook. Never use tsdown `copy`.
- The only shared-package outputs are the gitignored `ui` and `svg` `dist/e2e` harness bundles, the
  generated font files and manifest, the built font generator under `packages/fonts/scripts/dist/`,
  the built product tool entries under `tools/dist/`, and the harness CLI entries under
  `harness/dist/`. `tools/web-build` and `tools/app-test-config` are JIT source libraries and emit
  no build output.
- `defineNodeToolBuild` and `HARNESS_OUT_DIR` live in `harness/node-tool-build`;
  `createServeCommand` lives in `harness/test-config`.
- `app-meta.ts` and `export-options.ts` have no imports, so `tsdown.config.ts` loads them in Node
  with `.ts`; the app and `ui` configs read `CHROME_SHEETS` from the self-contained
  `@repo/styles/chrome-sheets` subpath because the styles barrel's extensionless re-exports are not
  native-loadable. `app-meta.id`, `fileBase`, and the directory are equal.
- `build:fonts` builds `packages/fonts/scripts/build-font.ts` with `defineNodeToolBuild()` to
  `packages/fonts/scripts/dist/`, then runs the built script. `@repo/fonts` is not a tool.
- `harness-test-config` cannot live in `harness-node-tool-build` (a tsdown config graph cannot pull
  `vitest/config`). `harness-typescript-config` carries no `@repo/*` dependency; every other harness
  member dev-depends on it. Both prevent cycles.
- `tools/site-build/src/assemble-site.ts` discovers `apps/*`, copies each `dist/web`, and ships
  `site/index.html`, `site/404.html`, `site/licenses.html`, and one `fonts/`. Bundles request
  `../fonts/`. `tools/site-build/src/verify-build.ts` enforces the file set and the single font
  folder; `tools/css-audit/src/audit-css.ts` audits the chrome and app sheets against its
  package-root declaration list; `tools/baseline-drift/src/verify-baseline-drift.ts` runs the
  `verify:baselines` baseline-drift check (`agent_memory/tests.md`).
- `pnpm verify` is the gate. No CI. `pnpm test` is the test suite (unit, GUI, and site);
  `verify:workspace` runs inside `verify`. Details: `agent_memory/build.md`.

CSS: `theme/tokens.css` (neutral palette), `styles/chrome/{base,color-picker,inline-editor}.css`
(shell frame, picker, editor; the list is `CHROME_SHEETS` in `styles/src/chrome/sheets.ts`), and
`apps/<app>/src/styles.css` (canvas rules and identity). Load order: tokens, chrome, app. A shared
frame selector rule is drift (`shell-drift.test.ts`).

## 6. Tests and public contract

Four tiers: unit (`apps/*/tests/unit`, `harness/*/tests/unit`, `packages/*/tests/unit`,
`tools/*/tests/unit`), GUI (`apps/*/tests/e2e`, `packages/{ui,svg}/tests/e2e`,
`tools/e2e-support/tests/e2e`), site (`tests/site`), and workspace conformance: `tests/workspace`
owns the product-shape checks and `harness/conformance` owns the harness-convention checks, both run
from the root Vitest project through `verify:workspace`. Member unit tests run through
`pnpm -r test` like any package. `tools/e2e-support` owns the shared suite: `createGotoApp`,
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
`tests/REQUIREMENTS.md`; the conformance member uses `REQ-harness-conformance-NN` and
`RISK-harness-conformance-NN`. The coverage reviewer writes a risk whose `Requirements` row names
it; the id scheme and the mapping are `agent_memory/tests.md`. A member's spec cites the risk, never
the requirement. `verify:risks` checks the chain: every declared requirement is named by a risk,
every `RISK` cited by a test is declared, and a `REQ` citation in a test is an error. Its citation
surface includes `tools/*/tests` and `harness/*/tests` specs; the ledger groups (`apps`, `harness`,
`packages` and `tools`) require every app, harness member, package and tool to carry its own
`tests/REQUIREMENTS.md` and `tests/RISKS.md`, and a missing one fails. A claim with no requirement,
or a requirement with no risk, is debt. Rules: `agent_memory/tests.md`. The public contract is:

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
portability drift, not a local detail. `agent_memory/` is this product's memory and not a portable
artifact: the harness carries the memory conventions while the product owns the content, so a
product-specific fact in a topic — the closed tier inventory in `agent_memory/process.md`, for
example — is intentional rather than portability drift.

- `harness/*` — the engine tier stays portable while its code is product-free: no harness member
  imports an app, package or tool (`oxcruise.config.ts` `no-harness-to-product`), and no engine
  default, template or source owns product content or an identifier (the product name, builders,
  style ids, `model-builders:*` keys, bundle names, shell, token, font or template content, the
  `dist/` output shape or brand rules). Tier and member names, their paths and their ledger ids are
  harness convention, not product knowledge: the conformance suite and test ledgers cite the members
  they police, and `harness/typescript-config` names member packages in its presets. Its conventions
  — tier layout, board, gate, memory index and verify plan — are opinionated and fixed, with no
  config seam (`agent_memory/process.md` § "What belongs to the harness and what belongs to the
  product").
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
  parameter breaks it, and a second workspace needing a different exclusion would need a caller
  option.
- `.agents/skills/technical-writing`, `.agents/skills/unslop`, `.agents/skills/writing-for-agents`,
  `.agents/skills/changelog-writing`, `.agents/skills/kanban-markdown`,
  `.agents/skills/kanban-write-ticket`, `.agents/skills/judging-tests`,
  `.agents/skills/judging-risks`, and `.agents/skills/judging-dependencies` — stay portable while
  they address the caller, keep product knowledge out, and use only the harness conventions a
  portable skill may name: board commands, `.devtool/features/`, `harness/dist`,
  `agent_memory/index.md` and the tier layout (`agent_memory/skills.md`). Naming this repo's product
  files, builders, style ids, output shape or model-builders rules breaks portability; put that in
  product-side docs. The no-agent-role rule is `agent_memory/skills.md` § "Write for any caller"; a
  board role name in a skill's mechanics prose breaks portability.
- `.opencode/agents/*.md` — stays portable while a definition carries role mechanics and harness
  conventions only: no product name, product facts, builders, style ids, public identifiers, bundle
  names, product paths or product-tool scripts. It may name the harness conventions a portable skill
  may name plus `agent_memory/process.md`; product facts come from the product memory topic named in
  `agent_memory/index.md` (`agent_memory/skills.md` § "Agent definitions follow the same portability
  rule").
- `.opencode/commands/*.md` — stays portable under the same condition as `.opencode/agents/*.md`: a
  command carries role/dispatch mechanics and harness conventions only, with no product name,
  product facts, builders, style ids, public identifiers, bundle names, product paths, product-tool
  scripts or product memory section names. It may name the harness conventions a portable skill may
  name plus `agent_memory/process.md`; product facts come through `agent_memory/index.md`
  (`agent_memory/skills.md` § "Agent commands follow the same portability rule").
- `opencode.jsonc` — stays portable while it is only the read-only git permission allowlist. Adding
  repo paths, project commands, or model-builders-specific rules breaks it.

`agent_memory/model-builders.md` "Settled, do not reopen" outranks this file.

Details, traps, selectors, timings, baselines, and APIs live in `agent_memory/` and
`tests/REQUIREMENTS.md`.
