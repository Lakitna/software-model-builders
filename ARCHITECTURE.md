# Architecture

How the `model-builders` workspace is put together: the package graph, the builder contract every
app implements, the runtime flow from a drag to a share link, the build that turns three apps into
one static site, and the test tiers that guard them.

This is a map, not a manual. Behavioural requirements live in [`REQUIREMENTS.md`](./REQUIREMENTS.md)
and each app's `tests/REQUIREMENTS.md`; standing rules, deliberate exceptions and settled decisions
live in [`agent_memory/`](./agent_memory/); commands and the deploy checklist live in the
[`README`](./README.md).

## 1. What the system is

A pnpm monorepo that ships one static website containing three WYSIWYG model builders — the **Test
Pyramid**, the **Shift-Left-Right** graph and **Test Automation Mindsets**. There is no backend, no
runtime dependency fetch and no per-request rendering: each builder is a browser page whose entire
model travels in the URL hash, so a share link is also a save file.

The deliverable is `dist/`: a landing page, a 404 page, one folder per builder and one shared font
folder. Each builder folder is exactly `index.html`, `styles.css` and one JS bundle.

## 2. Document map

| Question                                     | Where it is answered                                                                     |
| -------------------------------------------- | ---------------------------------------------------------------------------------------- |
| What the site is, quick start, deploying     | [`README.md`](./README.md)                                                               |
| Shell behaviour, `REQ-01`…`REQ-09`           | [`REQUIREMENTS.md`](./REQUIREMENTS.md)                                                   |
| What each builder does differently           | `apps/<app>/tests/REQUIREMENTS.md`                                                       |
| Package-level contracts                      | `packages/<pkg>/README.md`, `packages/<pkg>/tests/REQUIREMENTS.md`                       |
| Working rules, exceptions, settled decisions | [`agent_memory/model-builders.md`](./agent_memory/model-builders.md) and its topic files |
| Structure, flows, tiers                      | this file                                                                                |

## 3. Workspace shape

A pnpm workspace over `apps/*` and `packages/*`, with no Turborepo: root scripts delegate to
`pnpm -r`. Third-party versions live once in the `catalog:` block of
[`pnpm-workspace.yaml`](./pnpm-workspace.yaml); `packageManager` pins pnpm and `engines` pins Node ≥
22.18. TypeScript is held at `^6.0.3` because `typescript-eslint` caps below 6.1.

Two properties shape everything else:

- **Packages are JIT.** Every `packages/*` `exports` entry points at a `.ts` file (`./src/index.ts`,
  or `theme.ts` / `fonts.ts` / `tsdown.ts` where a native config loader needs those names). There is
  no package build step and no `dist/` inside a package; tsdown, Vitest, Playwright and ESLint
  compile the sources themselves. Node's native type stripping is what lets ESLint load
  `@repo/eslint-config` from a `.js` config.
- **A `@repo/*` package used by an app's `src/` is a `devDependency`, never a `dependency`.** tsdown
  externalizes `dependencies`, which would ship a bare `@repo/…` specifier the browser cannot
  resolve. The import is real; the manifest entry is what keeps it bundled.

### Package inventory

| Package                   | Role                                                                                                                                                             | Entry           |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| `@repo/builder`           | `Builder<TModel>` contract, `#p=` payload envelope, JSON guards, shape-fill wire codec                                                                           | `src/index.ts`  |
| `@repo/ui`                | App shell and chrome: boot sequence, history, URL sync, style state, theme toggle, share menu, controls, gestures, inline editing, colour picker, export dialogs | `src/index.ts`  |
| `@repo/styles`            | Domain-agnostic style vocabulary, generic registry, fills/gradients/patterns, WCAG contrast maths, style validation, chrome tokens                               | `src/index.ts`  |
| `@repo/svg`               | Domain-free SVG primitives: element builders, serialization, text metrics/wrap, noise, hatch patterns, sheet chrome                                              | `src/index.ts`  |
| `@repo/theme`             | Light/dark chrome theme, site-wide stored preference, pre-paint application                                                                                      | `src/theme.ts`  |
| `@repo/fonts`             | Bundled `@fontsource` woff2 pipeline: lazy `@font-face` injection, export data-URI embedding                                                                     | `src/fonts.ts`  |
| `@repo/build-config`      | tsdown factory for the apps: shell templating, chrome-sheet concatenation, HTML/CSS minification                                                                 | `src/tsdown.ts` |
| `@repo/test-config`       | Vitest and Playwright config factories, plus the canvas stub                                                                                                     | `src/index.ts`  |
| `@repo/eslint-config`     | The one strict, type-aware flat-config factory                                                                                                                   | `src/index.ts`  |
| `@repo/typescript-config` | Shared `compilerOptions` bases (`base`, `browser-app`, `node-tooling`)                                                                                           | `*.json`        |
| `@repo/e2e-support`       | Playwright helpers for the GUI suites: boot, hash settling, clipboard, pointer, the one baseline capture, engine comparison                                      | `src/index.ts`  |

### Dependency direction

```mermaid
flowchart BT
    subgraph apps["apps/* — the three builders"]
        P["test-pyramid"]
        G["shift-left-right"]
        T["test-automation-mindsets"]
    end

    subgraph runtime["Runtime packages — compiled into each bundle"]
        UI["@repo/ui"]
        RB["@repo/builder"]
        RS["@repo/styles"]
        SV["@repo/svg"]
        RF["@repo/fonts"]
        RT["@repo/theme"]
    end

    subgraph tooling["Tooling packages — used by tools, never bundled"]
        BC["@repo/build-config"]
        TC["@repo/test-config"]
        EC["@repo/eslint-config"]
        TS["@repo/typescript-config"]
        ES["@repo/e2e-support"]
    end

    apps --> runtime
    apps --> tooling

    UI --> RS
    UI --> SV
    UI --> RF
    UI --> RT
    SV --> RS
    RB --> RS
```

The runtime edges are the ones that exist today: `@repo/ui` is the only package that consumes fonts
and the theme, `@repo/svg` and `@repo/builder` speak the `@repo/styles` vocabulary, and there is no
cycle. One edge is a type and not a runtime import: `@repo/ui` names `Builder<TModel>` in its
manifest, and the bundler erases it — the shell passes the descriptor object around, it never calls
the payload codec. `@repo/e2e-support` is reached only from `tests/`, and a dependency-cruiser rule
(`.dependency-cruiser.mjs`) fails the build on an import from any `src/`.

## 4. The builder contract

`packages/builder/src/index.ts` holds the model half of the builder contract. One descriptor:

| Member                                        | Purpose                                                             |
| --------------------------------------------- | ------------------------------------------------------------------- |
| `id`                                          | URL path segment (`/<id>/`) and the site's identity for the builder |
| `title`                                       | Landing card and document title                                     |
| `createDefaultModel()`, `cloneModel(model)`   | Boot state and copy-on-write                                        |
| `parseModel(raw)`                             | Narrow `unknown` into the model, or `undefined`                     |
| `encodeModel(model)` / `decodeModel(encoded)` | The `#p=` payload, async because compression streams are            |
| `render(model, { isDark })`                   | A standalone SVG sheet plus its dimensions                          |

`defineBuilder<T>()` only pins the type. Editor internals, presets and export dialogs sit _around_
the descriptor rather than inside it, because they differ sharply per builder.

The wiring half is the manifest, typed by `@repo/ui`'s `BuilderManifest<TModel, TEditor>` (§5): the
descriptor, the site's identity, the style handle, the editor factory and keymap, the export sheet
and the audit. The direction is one-way — the manifest is generic over the descriptor, and
`@repo/builder` never imports the shell. The descriptor's `render` is what the scaffold's inline
view calls; a shipped builder paints and exports through its editor and its `exportSheet`.

Next to the interface the package exports the shared `#p=` codec (URL-safe base64 of DEFLATE'd JSON,
with a fallback to the pre-compression form), the JSON guard vocabulary every parser narrows with,
and the shape-fill wire helper.

### App identity: `src/app-meta.ts`

Each app's `src/app-meta.ts` is a plain constants object with **no imports**, so `tsdown.config.ts`
can load it in Node. `id === fileBase === directory`; a workspace test
(`packages/typescript-config/tests/unit/app-meta.test.ts`) enforces it and checks that the page, the
builder and the download names all read from these constants.

### The three builders

| App                        | Model                                                                                                                      | Renderer                                                           | Editor                                                                     | GUI port |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------- | -------- |
| `test-pyramid`             | Layers plus an `N+1` array of edge widths; in-memory model is the wire form                                                | Trapezoid stack, one wobble per side                               | `editor/` — pointer, selection, toolbar, inline editing, width fields      | 8081     |
| `shift-left-right`         | Curves, evenly spaced phases, free-positioned events; a **compact** wire form is serialized separately                     | Catmull-Rom curves, densified then jittered, on a plot with legend | `editor/` — pointer, selection, toolbar, plus `domain/` drags and painting | 8082     |
| `test-automation-mindsets` | Regions, avoid zones and markers in model units (`x` = scope %, `y` = people, logarithmic); axes live in `render/geometry` | Plane, regions, markers, icons, title                              | `editor/` — pointer, selection, toolbar, marker domain                     | 8100     |

Each shipped app's `src/` holds the same concerns in the same places: `model/` (`wire.ts` carries
the URL codec), `render/`, the editor skeleton — `editor.ts` plus
`editor/{pointer,selection,editing,toolbar,state}.ts` and `editor/domain/` — `vocabulary.ts` with
`styles/` (the style data), and the wiring files `app-meta.ts`, `builder.ts` (the manifest),
`index.ts`, `style-state.ts` and `export-options.ts` (the dialogs' extra checkboxes).

**Size budget, enforced by `tests/workspace/file-size.test.ts`:** no `apps/*/src/**/*.ts` or
`packages/*/src/**/*.ts` file may exceed **400** lines — one rule, no exceptions — and the
`src/editor.ts` of every app whose manifest imports `from './editor'` must stay within **120** — the
entry is wiring only, and an 834-line monolith cannot quietly return. The gate derives that set from
the manifests (`ENTRY_APPS`), requires it to equal the registry apps (`SHIPPED_APPS`, those shipping
`src/styles/index.ts`), and requires every member to actually ship `src/editor.ts`, so a directory
entry (`editor/index.ts`) is a red test, not a silent skip. A scaffold imports no entry (it paints
through the inline view in `builder.ts`) and ships no registry, so it is held only to the 400-line
rule until it grows an entry module.

## 5. Runtime: how a page boots and flows

`apps/<app>/src/index.ts` is four lines: it imports the app's manifest and boots it. The manifest
(`src/builder.ts`) is that app's whole wiring surface — its `Builder<TModel>` descriptor, its style
handle, its editor factory and keymap, its sheet exporter and its `?validate-styles` audit — and
`createBuilderEntry(manifest)` (`packages/ui/src/builder-entry.ts`) derives the rest in the one
order that works: hash state → exporter → export panels → shell → shortcuts → validation hook →
`start()`. Building the shell is where the page plumbing lands, before any paint: `createBuilderApp`
calls `initTheme()`, installs the URL sync and the `hashchange` listener, and wires the menus.
`start()` itself then:

1. The viewer's stored style is applied and its `@font-face` rules are injected.
2. The URL is read; a `#s=` there wins for this page load without being persisted.
3. That style's fonts finish loading.
4. The first render happens — text measurement uses canvas metrics, so painting earlier would draw
   the wrong layout.

The entry binds the shortcuts before `start()`, so the key handler is live for the first paint.

Undo/redo and `Escape` belong to the shell; an app declares only its own keys, as a `defineKeymap`
binding list in its manifest. One dispatcher owns the typing and open-dialog guards, "stop at the
first match", and "`preventDefault` only when the binding actually did something".

```mermaid
flowchart TB
    subgraph app["apps/<builder>/src — what only this builder knows"]
        MANIFEST["builder.ts<br/>the manifest"]
        MODEL["model/<br/>types, guards, presets, wire"]
        EDITOR["editor<br/>gestures, toolbar, inline text"]
        RENDER["render/<br/>geometry, labels, SVG sheet"]
        STYLES["styles/<br/>vocabulary, seeds, registry"]
    end

    subgraph shell["@repo/ui — the shell every builder shares"]
        ENTRY["createBuilderEntry(manifest)<br/>boot order"]
        APP["createBuilderApp<br/>state, history, URL sync"]
        CHROME["theme toggle, style menu,<br/>share menu, export dialogs"]
        KEYS["bindKeymap<br/>the app's keys, as data"]
    end

    subgraph kits["Shared kits"]
        K1["@repo/styles"]
        K2["@repo/svg"]
        K3["@repo/fonts"]
        K4["@repo/theme"]
        K5["@repo/builder"]
    end

    MANIFEST --> ENTRY
    MANIFEST --> MODEL
    MANIFEST --> EDITOR
    MANIFEST --> RENDER
    MANIFEST --> STYLES
    ENTRY --> APP
    ENTRY --> CHROME
    ENTRY --> KEYS
    KEYS --> EDITOR
    APP --> EDITOR
    EDITOR --> APP
    APP --> MODEL
    MODEL --> RENDER
    EDITOR --> STYLES
    STYLES --> RENDER
    RENDER --> K2
    RENDER --> K1
    APP --> K3
    APP --> K4
    MODEL --> K5
```

### Responsibility split

| Concern                                                                                       | Owner                                                             |
| --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| The wiring surface itself (descriptor, style handle, editor factory, keymap, exporter, audit) | app `src/builder.ts` — the manifest                               |
| State container, undo/redo history, debounced URL write                                       | `createBuilderApp` (`@repo/ui`)                                   |
| Theme, style menu, share menu, export dialogs, warning banner, shortcuts, boot order          | `createBuilderEntry` (`@repo/ui`)                                 |
| The app's own keys                                                                            | `defineKeymap` + `bindKeymap` (`@repo/ui`), declared by the app   |
| Style state machine and the registry the shell reads                                          | `createBuilderStyleState` + `src/style-state.ts` per app          |
| Model shape, validation, presets and default model                                            | app `model/`                                                      |
| Geometry, layout, label treatment, jitter                                                     | app `render/` (building on `@repo/svg` primitives)                |
| Style data (vocabulary, seeds, registry)                                                      | app `vocabulary.ts` + `styles/`                                   |
| Wire encoding                                                                                 | app `model/wire.ts` over `@repo/builder` + `createHashState`      |
| Export rendering and file plumbing                                                            | the manifest's `exportSheet` + `createSheetExporter` (`@repo/ui`) |

## 6. Model, URL and storage

The URL is the save file.

- `#p=` carries the model, URL-safe base64 of DEFLATE'd JSON (`@repo/builder`). The pyramid and
  mindsets models are encoded verbatim; the graph has a compact wire form (phases as strings, points
  as tuples, defaults omitted) that only `model/wire.ts` knows about.
- `#s=` carries the style id, omitted for the default style. An unknown `#s=` is ignored and
  removing it restores the stored style.
- Writes use `history.replaceState`, so edits never add history entries. The shell mirrors URL
  currency onto `<html data-url-state>` (`pending` → `current`), which the GUI suites wait on.
- An invalid or incompatible `#p=` falls back to the default model and shows the shell's banner with
  the app's `invalidHashMessage`.

Storage keys are site-wide and prefixed `model-builders:`: `model-builders:theme` for the theme and
`model-builders:style` (`STYLE_STORAGE_KEY`) for the style, which is why a preference follows a
visitor between builders. Unknown keys and old payload versions fall through to defaults by design —
there is no legacy migration path.

The theme is chrome, not model data: it never enters `#p=` or `#s=`.

## 7. Styling and rendering

**One vocabulary, per-app renderers.** `@repo/styles` owns the style contract primitives, the shared
pipeline (`STYLE_MENU`, `defineStyleVocabulary`, `createStyleFactory`, and the vocabulary-bound
`createStyleValidator` / `requireStyleValidator`), the registry (`defineStyleRegistry`), fills,
gradients, hatch patterns, colour maths, WCAG contrast checks and the external audit
(`createValidator`, `defineStyleValidator`, `hasUnoutlinedSolidFills`, `standardTextPairs`).

Each shipped app states its visual language once in `src/vocabulary.ts` — base layout, the classic
treatment, the default roles and stroke, `paletteOf`, `fillList` / `textPairList` and its canvas
shape — and writes each of the seven looks as a **seed** in `src/styles/<id>.ts`:
`defineStyle({ id, name, canvas, stroke, roles, extra })`. A seed may read its own colours from a
sibling module beside it: `apps/test-automation-mindsets/src/styles/classic-palette.ts` holds that
app's classic palette, because `@repo/styles` carries no app-shaped colour table.
`src/styles/index.ts` maps the shared `STYLE_MENU` over a `Record<StyleId, Style>`, so the order is
shared, the data is local and a missing style is a type error; the same module binds the contrast
audit with `requireStyleValidator(vocabulary, STYLES)`, which throws instead of silently validating
nothing. Adding a visual language is one file and one table entry; style ids are `#s=` and storage
values. Each canvas token has one job, and the pairs that must stay readable are separate tokens: in
the mindsets vocabulary `ink` paints the region icon and, by default, a boxed label's edge;
`chipText` paints the words on that chip and `chipStroke` paints the edge itself (both default to
`ink`). A style whose `ink` must stay light on a dark plane names its own `chipText` and/or
`chipStroke` seed, and a `plate` label's edge is fed `chipStroke` rather than the plane ink
(`drawLabel` strokes a non-`chip` box with `colors.ink`). Style tests assert 4.5:1 of `chipText` on
`chip` (`REQ-app-tam-22`) and 3:1 of `chipStroke` on `chip` for the `chip` and `plate` treatments in
both themes (`REQ-app-tam-23`).

**The domain boundary.** `@repo/styles` keeps only `CanvasTokens` plus the `groundOf` / `inkOf`
accessors; each app extends it with the tokens its geometry paints (`PyramidCanvas`, `PlotCanvas`,
`MindsetsCanvas`). No app-shaped canvas type is left in the package.

**Chrome tokens and stylesheets.** `packages/theme/src/tokens.css` and the three sheets in
`packages/styles/src/chrome/` (`base.css`, `color-picker.css`, `inline-editor.css`) are concatenated
ahead of an app's own `src/styles.css` at build time, so an app rule of equal specificity still
wins. A theme flip rewrites the theme-dependent custom properties rather than reloading a sheet.

The canvas column is sized by one shared property, `--canvas-column-width` (default 1240 px), which
every shipped app sets in its own sheet to its drawing's width plus the card's 26 px of chrome (12
px padding + 1 px border each side); the drawing width itself lives in the app's `vocabulary.ts` as
`SHEET_WIDTH`, and a unit test per app pins the two together. `.layout` is the horizontal scroll
owner — `justify-content: safe center` plus `overflow-x: auto` — so a window narrower than the
column scrolls the canvas frame rather than the document, and a sheet is never downscaled to fit.
Each app's `tests/e2e/layout.spec.ts` proves that never-downscaled half at a 600 px viewport
(`REQ-08`); no baseline can, because a downscaled sheet shows up as a reseed, not as a red.

**Fonts.** `@repo/fonts` owns the woff2 files and a generated manifest of content-hashed names.
`@font-face` rules are injected per style on demand — browsers fetch every `src` in a document, so
only the faces in use download — and `ensureFontFaces` must run before `document.fonts.load` or
canvas measurement silently falls back. Exports fetch the same files and inline them as data URIs,
so an exported sheet keeps its real typefaces offline. All URLs use the `../fonts/` prefix, which
resolves to the single site-root font folder from a builder page and clamps harmlessly at an origin
root.

**SVG.** `@repo/svg` is domain-free: element construction, `serializeSvg`, `textWidth`/`wrapToWidth`
(canvas metrics), seeded noise, a FNV-1a hash for deterministic jitter, frame and sparkle chrome.
Layout maths stays in each app's `render/`; `styleFontSpec` / `styleFontStack` resolve a role name
against a style's own role map and fallback stack, so a renderer names a role instead of carrying
the font plumbing.

**One element, two uses.** On-page display and export both render the model into an SVG element with
all styling baked into attributes. Export re-renders fresh from the model, never from the editing
surface, so selection chrome cannot leak into a file; PNG is rasterised from that same SVG at a
clamped width.

## 8. Build and deploy

`pnpm build` = `pnpm -r build` then `node scripts/assemble-site.mjs`.

```mermaid
flowchart LR
    SRC["apps/<app>/src<br/>index.ts · styles.css"] --> TSD["tsdown<br/>via @repo/build-config"]
    CHROME["packages/theme/src/tokens.css<br/>packages/styles/src/chrome/*.css"] --> TSD
    SHELL["packages/ui/src/app-shell.html"] --> TSD
    META["apps/<app>/src/app-meta.ts"] --> TSD

    TSD --> WEB["apps/<app>/dist/web<br/>index.html · styles.css<br/>one JS bundle · fonts/"]

    WEB --> ASM["scripts/assemble-site.mjs"]
    FONTS["packages/fonts/src/fonts"] --> ASM
    LAND["site/index.html · site/404.html"] --> ASM

    ASM --> DIST["dist/"]
    DIST --> V["scripts/verify-build.mjs<br/>(pnpm verify:dist)"]
    DIST -->|manual deploy| HOST["https://tools.lakitna.nl"]
```

Per app, tsdown emits one ES-module bundle named `model-<id>.js`, writes `styles.css` from the
shared sheets plus the app's own, and renders `dist/web/index.html` from the shared template with
`{{TOKEN}}` values supplied by the app's `tsdown.config.ts` (`createShellOptions` type-checks every
token, and extra export checkboxes are data rather than markup). A `build:done` hook then minifies
HTML and CSS.

Assembly then builds the site: `dist/index.html` from `site/`, `dist/404.html` when present,
`dist/fonts/` copied **once** from `packages/fonts/src/fonts`, and every app discovered under
`apps/` copied to `dist/<app>/` with its own font copy filtered out. Both scripts discover apps
rather than listing them, so a scaffolded builder deploys without edits.

`verify-build.mjs` enforces the output contract: landing page and 404 present, landing links every
builder, each builder folder holds only `index.html`, `styles.css` and exactly one `.js`, no nested
folders, the bundle references `../fonts/`, no two font files share a SHA-256, no bare `@repo/*`
specifier survives, assets are referenced by relative URL, no compiled rule forces all-caps text,
and no scaffold placeholder copy reaches the landing page.

The deploy contract has two host-side consequences: a builder URL without a trailing slash has to
redirect to the slash form (assets resolve relatively), and only `fonts/*.woff2` can be cached
immutably — bundle, stylesheet and HTML names are stable across deploys and revalidate.

## 9. Test architecture

Four tiers, and one rule decides membership: **if the assertion is pure logic it is a component
test**; a browser is used only for what a browser uniquely proves — paint, pointer input, real
storage, real blobs. The fourth tier is different in kind: it asserts the _workspace's shape_ by
reading the tree instead of executing the apps.

```mermaid
flowchart TB
    subgraph unit["Component tier — Vitest, node environment"]
        U1["apps/*/tests/unit<br/>model, URL codec, styles, geometry"]
        U2["packages/*/tests/unit<br/>registry, contrast, history, settings"]
    end

    subgraph gui["GUI tier — Playwright, Chromium + Firefox"]
        G1["apps/*/tests/e2e<br/>interaction, painting, dialogs, baselines"]
        G2["packages/ui/tests/e2e<br/>harness pages per concern"]
        G3["packages/svg/tests/e2e<br/>markup harness"]
    end

    subgraph site["Site tier — Playwright, Chromium"]
        S1["tests/site<br/>assembled dist/ on one origin"]
    end

    subgraph workspace["Workspace tier — Vitest, node, reads the tree"]
        W1["tests/workspace<br/>style ids and order (full registry / scaffold subset), suite registration, baseline matrix, source size budget, the gate's tree fingerprint (throwaway repo), the test gate's lock, the board scripts' fixture tests"]
    end
```

| Tier        | Runner                                        | Location                                          | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------- | --------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Component   | Vitest, `environment: 'node'`, shuffled order | `apps/*/tests/unit`, `packages/*/tests/unit`      | `tests/unit/setup.ts` installs `installCanvasStub` — a `document` that only supports `<canvas>` with a null 2D context, which keeps geometry assertions exact and font-independent                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| GUI         | Playwright, build-then-serve, 1x raster pin   | `apps/*/tests/e2e`                                | Both engines; `crossEngineSpecs` narrows Firefox to the engine-sensitive specs — the visual suite everywhere, plus downloads in the pyramid. Baselines are per spec **and** per engine                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Package GUI | Playwright against static harness pages       | `packages/ui/tests/e2e`, `packages/svg/tests/e2e` | Isolates chrome, gestures, inline editing, export and SVG markup from any app                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| Site        | Playwright, Chromium only                     | `tests/site`                                      | Guards the seams: landing links, subpath URLs, deep links, site-wide preference keys                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Workspace   | Vitest, root config, `environment: 'node'`    | `tests/workspace`                                 | Reads the app and package trees and never imports app code (an app manifest reaches browser code); its only package imports are `STYLE_MENU` from `@repo/styles` (Node-safe primitives, so the gates measure the apps against the constant the apps themselves read instead of repeating the list) and `scripts/gate.mjs`, which `gate-fingerprint.test.ts` and `gate-lock.test.ts` reach. Five files run code instead of reading the tree: `gate-fingerprint.test.ts`, which builds its own `mkdtemp` repository; `gate-lock.test.ts`, which takes, refuses, recovers and releases the `test` gate's lock on throwaway paths under the OS temp directory; `helpers.test.ts`, which pins the `styles:`-argument scanner against four committed fixtures under `tests/workspace/fixtures/`; `kanban-audit.test.ts`, which spawns `kanban-query.mjs --audit` against a throwaway board and gate-record tree; and `kanban-write.test.ts`, which spawns `kanban-write.mjs` against a throwaway board directory. Asserts the style ids and their menu order — the full seven in house order for a shipped registry app (`REGISTRY_APPS`), and, for a scaffold, only that the ids it does declare are menu ids in house order (`declaredStyleIds`, which reads `src/styles/index.ts` when present and otherwise the `BY_ID` keys of `src/style.ts`) — that every builder registers the shared suites (`describeShellFrame`, plus `describeStyleBaselines` wherever a visual spec exists, whose `styles:` argument in every registration must name that app's own registry and ship at least one style), the baseline matrix (every app that ships a visual spec is listed, and must own every id in its own registry × light/dark × both engines with no `style-*.png` outside it), and the source size budget (400 lines per file, 120 per `editor.ts` for the apps that ship one — `ENTRY_APPS`), and the gate record's `tree` field: a content edit in an already-dirty tracked file, an untracked file's content and deletion, a path git would quote, and the staged/unstaged split all move it, and the `test` gate's lock: acquire, refuse a live holder without stealing it, refuse an empty lock, replace a dead-pid lock and report the recovery, replace a non-empty unreadable lock, and never delete another pid's lock. Runs from `verify:workspace`, inside `verify`, because the root is not a workspace package and `pnpm -r test` cannot reach it |

Ports: pyramid 8081, graph 8082, `@repo/ui` 8083, `@repo/svg` 8084, site 8090, mindsets 8100;
`pnpm serve` uses 8080. The root `test` script runs every workspace package's own `test` with
`--workspace-concurrency=1` (two browser suites at once starve each other) — each app's component
and GUI suites, each package's component suite — then the two package GUI suites one at a time
through `pnpm test:packages` (`@repo/ui`, then `@repo/svg`), then the site suite. Each package GUI
suite serves itself: `build:e2e` → `dist/e2e` inside its own `webServer`, so the root chain prepares
nothing for them. Only the workspace tier sits outside `pnpm test`: it has no port and no browser —
a root Vitest project run by `pnpm verify:workspace`, so it runs in `verify` instead. No browser
suite runs in `verify`; it is the build gate.

Requirements are ids, not prose: `REQ-NN` in the root `REQUIREMENTS.md`, `REQ-app-<name>-NN` and
`REQ-pkg-<name>-NN` elsewhere. A spec's `describe` carries the id it proves, and
`pnpm verify:requirements` checks both directions — every cited id is declared once, every declared
id in a package with a test tier is cited.

`@repo/e2e-support` holds the shared GUI plumbing that is easy to get subtly wrong: the boot and
`data-url-state` handshake, hash settling, clipboard capture, raw pointer input, storage keys, the
shared suites (`describeStyleBaselines` — the caller passes style ids, the helper derives the title
and the `style-<id>-<theme>.png` names — and `describeShellFrame`), the one baseline capture every
baseline goes through (`expectSettledScreenshot`: settle, then compare a clipped page shot through
`toMatchSnapshot`), the cross-engine baseline comparison, the raw download capture
(`captureDownloads`, which reads the blob instead of Playwright's `download` event) and the PNG
arithmetic a spec asserts an export against (`parseSizeHint` for the dialog's rendered hint,
`pngSize` for the file's `IHDR`).

## 10. Verification pipeline

`pnpm verify` is the gate, and it is `scripts/verify.mjs`: one dependency graph with a single real
edge, run in three phases.

```
format:check                             serial — a formatting drift is cheap to see and cheap to fix

typecheck · lint:root · lint:packages    parallel, 4 at a time — src/ and the manifests only
deadcode · deadcss · verify:requirements
boundaries · verify:workspace

build ──► verify:dist                    serial — assemble-site.mjs wipes dist/ before repopulating it
```

A failed phase skips the phases after it, so a lint slip does not pay for a build (`--keep-going`
runs everything anyway, `--only=` runs one phase). Each task streams one prefixed line at a time and
keeps its full output in `tmp/gate/<ticket-id>/verify-parallel/<task>.log`; the summary prints
per-task time, the sum of task time, and wall clock, so overlapping is visible rather than assumed
(1m 09s against 1m 58s of task time when it landed). Three divisions are deliberate: `lint` is split
into `lint:root` and `lint:packages` because the root config ignores `apps/**` and `packages/**` and
each package lints only itself, and the packages run `--parallel` because lint needs no dependency
order; `typecheck` shares a phase with lint because every package exports `./src/*.ts`, so nothing
needs a built `dist/`; and `build` cannot overlap `typecheck`, because both write the same
`tsconfig.node.tsbuildinfo` per package.

- `typecheck` runs every package's `tsc --noEmit`, each config project and each test project, then
  the root tooling project.
- `lint` is one strict factory (`@repo/eslint-config`) with `@eslint/js` all, `typescript-eslint`
  all and unicorn recommended, applied per package with that package's `rootDir`. It is the floor of
  the gate: every package pays ~5s of ESLint startup and TypeScript program construction, and
  `--workspace-concurrency` 4, 8 and 12 all land near 50s.
- `deadcode` is knip; `deadcss` runs PurgeCSS over the shared and app sheets and fails on a selector
  no shipped code can name, with `scripts/audit-css-declarations.json` holding the tolerated
  exceptions.
- `boundaries` is dependency-cruiser: no app→app, no package→app, no deep imports into a package
  (one entry per package), no `src/` into `@repo/e2e-support`, no cycles, no path imports into
  `node_modules`.
- `verify:workspace` is the root Vitest project: the conformance gates that keep the three builders
  in one shape and hold a scaffold to the subset it ships — style menu and registry order, suite
  registration, the baseline matrix, the source size budget (see §9) — plus the tier's five
  behavioural tests: `gate-fingerprint.test.ts`, which pins the gate record's `tree` field against a
  throwaway repository; `gate-lock.test.ts`, which exercises the `test` gate's lock (acquire, refuse
  a live holder, refuse an empty lock, recover a dead pid, replace a non-empty unreadable lock,
  release) on throwaway paths; `helpers.test.ts`, which pins the `styles:`-argument scanner's
  read-or-refuse shapes against committed fixtures; `kanban-audit.test.ts`, which spawns
  `kanban-query.mjs --audit` against a throwaway board and gate-record tree; and
  `kanban-write.test.ts`, which spawns `kanban-write.mjs` against a throwaway board directory.

## 11. Repository map

| Path                             | Contents                                                                                                                                                                           |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/<name>/src/`               | One builder: model, render, editor, styles, wiring                                                                                                                                 |
| `apps/<name>/tests/`             | Unit and GUI suites, `REQUIREMENTS.md`, tsconfig                                                                                                                                   |
| `packages/*/src/`                | Shared runtime or tooling package (JIT `.ts` exports)                                                                                                                              |
| `packages/*/tests/`              | Unit tier, plus `tests/e2e` harnesses in `ui` and `svg`                                                                                                                            |
| `packages/ui/src/app-shell.html` | The one page shell every builder is rendered into                                                                                                                                  |
| `scripts/`                       | `verify.mjs`, `gate.mjs`, `serve.mjs`, `assemble-site.mjs`, `verify-build.mjs`, `verify-requirements.mjs`, `audit-css.mjs`, `create-builder.mjs`                                   |
| `scripts/template-builder/`      | The scaffold template behind `pnpm run create builder <name>`                                                                                                                      |
| `site/`                          | Landing page and 404 page, copied to `dist/` as-is                                                                                                                                 |
| `tests/site/`                    | Site-tier Playwright suite                                                                                                                                                         |
| `tests/workspace/`               | Workspace conformance gates, the gate's fingerprint cross-check, the `test` gate's lock test and the board scripts' fixture tests (root Vitest project, run by `verify:workspace`) |
| `dist/`                          | Build output — the deployable artifact                                                                                                                                             |
| `agent_memory/`                  | Durable working knowledge: rules, exceptions, topic notes                                                                                                                          |

## 12. Adding a builder

The shape is already scripted: `pnpm run create builder <name>` copies `scripts/template-builder/`
into `apps/<name>/`, assigns the next free GUI port, registers the package name, and inserts a
landing card. The template ships the lint wrapper, the shared tsconfig chain, the tsdown build, unit
and GUI harnesses, a `tests/REQUIREMENTS.md` written before the tests, an `agent_memory/` topic file
and a placeholder card sentence that `verify-build` refuses to publish. It emits the delivered
anatomy — an import-free `app-meta.ts`, the manifest in `builder.ts` (`defineBuilder` +
`defineBuilderManifest`) that `index.ts` boots in four lines, a `vocabulary.ts`, one `classic` style
seed, and `model.ts` carrying its `#p=` codec — so a builder created tomorrow cannot start
off-shape. The scaffold ships one look and no visual spec, so it owes no baselines until it grows a
`tests/e2e/visual.spec.ts`. The remaining work is the model, the renderer and the editor — the
shell, URL handling, styles, exports and tests come from the shared packages.

For the reasoning behind any of the above, and for the decisions that are not to be reopened, read
[`agent_memory/model-builders.md`](./agent_memory/model-builders.md) first.
