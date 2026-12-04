# Architecture: model-builders

**Status.** This is the architecture map. Code and gates settle what exists. This file settles the
shape. Rules, traps, design, licensing, and process live in `agent_memory/`. Claims live in
`tests/REQUIREMENTS.md`.

## 1. Product and deployable

A static site, no backend: a landing page and three WYSIWYG SVG builders (pyramid, shift-left/right
graph, test automation mindsets). Each exports PNG and SVG and keeps its model in the URL. The site
is one origin. Each builder is a subpath, and a share link is the save file.

`dist/` has `index.html`, `404.html`, and one `fonts/`. Each `dist/<app>/` has `index.html`,
`styles.css`, and one JS bundle. No subdirectories, no font copy. All URLs are relative.

## 2. Packages and boundaries

`apps/*` and `packages/*`. No Turborepo, changesets, or publishing. Versions in
`pnpm-workspace.yaml` as `catalog:`.

Runtime, TS source, no build: `theme` (theme, preference, `tokens.css`), `fonts` (woff2, manifest,
faces, export data-URIs), `styles` (`STYLE_MENU`, factory, registry, contrast, fills,
`STYLE_COLORS`, `CHROME_BASE`, chrome sheets), `svg` (SVG primitives), `builder` (`Builder<TModel>`,
`#p=`, guards, fill wire), and `ui` (shell, controls, picker, inline editor, export dialogs. No
domain rendering).

`styles` imports no `@repo/*`. `svg` and `builder` import `styles`. `ui` imports `builder` (type
only), `styles`, `svg`, `theme`, and `fonts`. The graph is acyclic.

Tooling: `build-config` (build, shell, minify; it does not host test config), `test-config`,
`eslint-config`, `typescript-config`, and `e2e-support` (tests only).

Boundaries:

- No app imports an app. No package imports an app.
- One entry point per package. Import `@repo/<name>`, never a file inside it.
- No `src/` imports `e2e-support`.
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

URL state: `createHashState` owns `#p=` and `#s=` precedence. `createUrlSync` writes with
`replaceState` and publishes `data-url-state` on `<html>`. No code polls `location.hash`.

New builder: an `apps/<name>` package with both descriptors and its own model, renderer, and editor.
`pnpm run create builder <name>` emits it.

Two shapes: a shipped builder has `styles/index.ts` (seven-id registry) and `editor.ts`. A scaffold
has one `classic` seed in `style.ts` and paints through its inline view in `builder.ts`, which calls
the scaffold's own `renderSheet`. Gates understand both.

Public ids do not move: style ids, `#s=`, `#p=`, `model-builders:*` keys, bundle names, `data-*`,
and classes tests select. List: `agent_memory/model-builders.md`.

## 4. Extension points

Add the case to the existing point. A second mechanism is the repo's most common mistake.

- Style: `vocabulary.ts` + `styles/<id>.ts` seed + `styles/index.ts`. `STYLE_MENU` is the id list.
- Shape: `SHAPES` + `SHAPE_LABELS` + `shapeProfile`.
- Preset, toolbar, key, field: `createPresetPicker`, `createToolbarComposer` or `createToolbar`,
  `defineKeymap` and `bindKeymap`, `createInlineTextEditor`.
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

- `pnpm build` runs `typecheck` and `tsdown` per app, then `assemble-site.mjs`. `defineWebBuild`
  owns the ESM build, minify, and `build:done` (compose `styles.css`, copy fonts, render shell,
  minify). `createShellOptions` owns template and bundle name.
- `styles.css` and `fonts/` have one owner: the hook. Never use tsdown `copy`.
- Only the `ui` and `svg` `dist/e2e` builds and fonts produce output.
- `app-meta.ts` and `export-options.ts` have no imports, so `tsdown.config.ts` loads them in Node
  with `.ts`. `app-meta.id`, `fileBase`, and the directory are equal.
- `test-config` cannot live in `build-config`. `typescript-config` has no lint wrapper. Both prevent
  cycles.
- `assemble-site.mjs` discovers `apps/*`, copies each `dist/web`, and ships `site/index.html`,
  `site/404.html`, and one `fonts/`. Bundles request `../fonts/`. `verify-build` enforces the file
  set and the single font folder.
- `pnpm verify` is the gate. No CI. `pnpm test` is the test suite (unit, GUI, and site);
  `verify:workspace` runs inside `verify`. Details: `agent_memory/build.md`.

CSS: `theme/tokens.css` (neutral palette), `styles/chrome/{base,color-picker,inline-editor}.css`
(shell frame, picker, editor), and `apps/<app>/src/styles.css` (canvas rules and identity). Load
order: tokens, chrome, app. A shared frame selector rule is drift (`shell-drift.test.ts`).

## 6. Tests and public contract

Four tiers: unit (`packages/*/tests/unit`, `apps/*/tests/unit`), GUI
(`packages/{ui,svg,e2e-support}/tests/e2e`, `apps/*/tests/e2e`), site (`tests/site`), and workspace
conformance (`tests/workspace`). `e2e-support` owns the shared suite: `createGotoApp`,
`describeShellFrame`, `describeStyleBaselines`, and `expectSettledScreenshot`; its own page-only
suite (`webServer: false`, one Chromium page at `about:blank`) proves the page-only config shape,
the comparator's fixed-fixture proof and the settle proof (`engines.spec.ts`, `settle.spec.ts`).
Only `tests/` may import it.

Ids: `REQ-NN` (shell), `REQ-app-<tag>-NN`, `REQ-pkg-<tag>-NN`, declared once in the root
`REQUIREMENTS.md` (shell) or a member's `tests/REQUIREMENTS.md`. The coverage reviewer writes a risk
whose `Requirements` row names it; the id scheme and the mapping are `agent_memory/tests.md`. A
member's spec cites the risk, never the requirement. `verify:risks` checks the chain: every declared
requirement is named by a risk, every `RISK` cited by a member's tests is declared, and a `REQ`
citation in a member's test is an error (the root `tests/` exemption is in `tests.md`). A claim with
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

`agent_memory/model-builders.md` "Settled, do not reopen" outranks this file.

Details, traps, selectors, timings, baselines, and APIs live in `agent_memory/` and
`tests/REQUIREMENTS.md`.
