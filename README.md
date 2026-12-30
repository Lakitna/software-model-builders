# model-builders

One home for a family of WYSIWYG model builders — the **Test Pyramid Builder**, the
**Shift-Left-Right Builder** and the **Test Automation Mindsets** builder, with more models added as
data — served as one website from one pnpm monorepo. Each builder ships as exactly three files
(`index.html`, `styles.css`, one JS bundle), and the bundled font set ships once for the whole site
as `fonts/` at the site root (the pages ask for `../fonts/`); shared code is bundled at build time,
never fetched at runtime. Durable working facts for agents live in
[`agent_memory/`](./agent_memory/) — read the index first.

## Status

**Ready to deploy; deploying is a manual owner step.** The deployable site is `dist/` (landing page,
`404.html`, `licenses.html`, every builder), served at the domain root of
`https://tools.lakitna.nl`. Every builder's "View source" links point at this monorepo.

## Quick start

```powershell
pnpm install          # Node >= 22.18, pnpm 12 (packageManager pinned)
pnpm build            # per-app bundles + assembles the deployable site into dist/
pnpm serve            # serves dist/ on http://localhost:8080 (zero-dependency script)
pnpm build:tools      # builds the product tool CLI entries into tools/dist/
pnpm test             # unit + per-app e2e (chromium + firefox) + package GUI suites + the site-level e2e
pnpm test:site        # just the site-level e2e (assembles dist/ first)
pnpm typecheck        # strict typecheck everywhere: src, configs, tests, and the root tooling
pnpm lint             # the one root strict oxlint pass (no per-package lint scripts)
pnpm boundaries       # module-boundary guardrails (oxcruise)
pnpm verify:dist      # deployable-output contract check on dist/
pnpm verify:workspace # the root workspace conformance gates (style ids, suites, baselines, size budget)
pnpm verify           # the whole gate: format, typecheck, lint, deadcode, secrets, deadcss,
                      # requirements, boundaries, workspace tests, build, dist — parallel where it can be
pnpm run create builder <name>  # scaffold a new builder from tools/builder-scaffold/template-builder
pnpm dev              # typecheck once, then tsdown watch for every app
```

`pnpm serve` exposes the landing page at `/` and the builders at `/test-pyramid/`,
`/shift-left-right/` and `/test-automation-mindsets/`. To view a single builder on its own port
during e2e-style work, use its `serve:web` script (`pnpm --filter @repo/app-test-pyramid serve:web`
→ `dist/web` on 8080); the shared server (`pnpm serve [rootDir] [port]`, the built
`harness/dist/serve.js`) resolves `rootDir` relative to the CWD.

## Deploying

The artifact is `dist/` — publish its **contents** (never the repository) at the web root of
`https://tools.lakitna.nl`. `pnpm verify` gates it; copy it however you like (`rsync`, SFTP, a
panel).

Two things the host must get right:

1. **Trailing slash.** The pages load their assets relatively, so `/test-pyramid` must redirect to
   `/test-pyramid/` — at the slashless URL every asset resolves one level too high. Hosts do this
   automatically for real directories; verify it once.
2. **Cache split.** `fonts/*.woff2` — one shared folder at the site root — carry a content hash in
   their names → `Cache-Control: public, max-age= 31536000, immutable`. Bundle/stylesheet/HTML names
   are stable across deploys → they must revalidate, or a redeploy is invisible to returning
   visitors.

`/404.html` ships for hosts that can be pointed at an error page; ignoring it is harmless.
`/licenses.html` names the MIT, CC BY 4.0 and OFL 1.1 licences, links the OFL and lists the
bundled-font copyright notices; it is linked as `License acknowledgements` from every footer
(landing page and each builder). The old builders' URLs are handled in those repositories (a static
host cannot redirect them).

## Layout

- `apps/test-pyramid/`, `apps/shift-left-right/`, `apps/test-automation-mindsets/` — the builders
  (tests, visual baselines and all). Inside each app, the three big concerns are directory modules
  with a barrel, so `./model`, `./render` and `./editor` are imported unchanged: `model/` (wire
  format, parsing, operations), `render/` (geometry + SVG assembly) and `editor/` (toolbar, pointer
  gestures, inline editing). The wiring is one `builder.ts` manifest (descriptor, style handle,
  editor factory and keymap, sheet exporter, `?validate-styles` audit); `index.ts` is the two
  imports and the call. `vocabulary.ts` states the app's visual language and `styles/<id>.ts` are
  its seeds. **Size budget, enforced by the workspace gate:** no `src/**/*.ts` file over **400**
  lines, `editor.ts` within **120** where an app ships one (a fresh scaffold has only the inline
  view).
- `harness/serve/` - the zero-dependency static server (`@repo/harness-serve`).
- `harness/scaffold/` - the generic template renderer and its `scaffold` entry
  (`@repo/harness-scaffold`, built to `harness/dist/scaffold.js`).
- `harness/board/` - the kanban board CLI (`@repo/harness-board`).
- `harness/gate/` - the `verify`/`test` gate, the encoding/risk checks and the ticket-result helpers
  (`@repo/harness-gate`).
- `harness/workspace-state/` - shared git and working-tree primitives
  (`@repo/harness-workspace-state`).
- `harness/typescript-config/` - shared tsconfig bases (`@repo/harness-typescript-config`).
- `harness/node-tool-build/` - the generic Node CLI bundling factory: one self-contained ESM tsdown
  config per entry (`@repo/harness-node-tool-build`).
- `harness/test-config/` - the generic test-config factories: the unit-tier Vitest config, the
  component-tier Playwright config and the serve command (`@repo/harness-test-config`).
- `harness/conformance/` - the repo-wide checks of harness conventions, run against the checkout
  root from `verify:workspace` (`@repo/harness-conformance`).
- `harness/oxlint-config/` — the one portable strict oxlint config factory
  (`@repo/harness-oxlint-config`).
- `tools/web-build/` - the shared web-build factory (`@repo/web-build`), a JIT library:
  `defineWebBuild`, the shell contract, the chrome-sheet join and the font copy.
- `tools/app-test-config/` - the app-shaped test config (`@repo/app-test-config`), a JIT library:
  the GUI-tier Playwright factory and the unit-tier canvas stub.
- `tools/site-build/` - the product site assembly and output-contract CLI entries
  (`@repo/site-build`): `assemble-site` and `verify-build`, built to `tools/dist/`.
- `tools/css-audit/` - the dead-CSS audit CLI and its declarations (`@repo/css-audit`), built to
  `tools/dist/`.
- `tools/baseline-drift/` - the baseline-drift check (`@repo/baseline-drift`), built to
  `tools/dist/verify-baseline-drift.js`.
- `tools/e2e-support/` - the shared Playwright helpers (`@repo/e2e-support`), a tests-only kit with
  its own page-only GUI suite.
- `tools/builder-scaffold/` - the product scaffolder (`@repo/builder-scaffold`) and its
  `template-builder/` runtime asset, built to `tools/dist/builder-scaffold.js`.
- `packages/theme/`, `packages/fonts/`, `packages/styles/`, `packages/ui/`, `packages/svg/`,
  `packages/builder/` — the runtime shared packages: chrome theme with site-wide keys, the woff2
  pipeline, style primitives/registry/contrast/recipes, DOM/dialog/settings/gesture utilities, the
  domain-free SVG primitives, and the `Builder<TModel>` contract. Style data, layout math and label
  rendering stay per app. Each package explains itself in its own `README.md`.
- `tools/builder-scaffold/template-builder/` - the `pnpm run create builder` template (`.tmpl` files
  with placeholders).
- `site/` — the landing page (`index.html`), the license page (`licenses.html`) and the 404 page,
  self-contained.
- `tools/` - the product-layer workspace tier (`builder-scaffold`, `web-build`, `app-test-config`,
  `site-build`, `css-audit`, `baseline-drift`, `e2e-support`): its four CLI members (`site-build`,
  `css-audit`, `baseline-drift`, `builder-scaffold`) build to `tools/dist/`, while `web-build` and
  `app-test-config` are JIT libraries and `e2e-support` is tests-only (`ARCHITECTURE.md` §2 and §5).
- `tests/site/` — the site-level Playwright suite (root config on port 8090).
- `oxcruise.config.ts` — the module-boundary rules behind `pnpm boundaries`.

## Testing

Four tiers, and a rule about which one a test belongs in: **if the assertion is pure logic, it is a
unit test** — a browser is only used for what a browser uniquely proves (paint, pointer input, real
storage, real blobs).

- **Component tier** (`apps/*/tests/unit`, `harness/*/tests/unit`, `packages/*/tests/unit`,
  `tools/*/tests/unit`, Vitest, `node` environment): model operations, URL encode/decode, style
  registry and contrast maths, renderer geometry, export maths, settings validation, the style state
  machine and the debounced URL writer. The one DOM call the renderer makes (canvas text metrics) is
  stubbed by `apps/*/tests/unit/setup.ts`, which is what keeps the layout numbers exact.
- **GUI tier** (`apps/*/tests/e2e`, `packages/{ui,svg}/tests/e2e`, `tools/e2e-support/tests/e2e`,
  Playwright, Chromium; Firefox runs only `crossEngineSpecs`, the default `visual.spec.ts` plus
  per-app opt-ins): interaction, painting, the export dialogs and the visual baselines. Package and
  site suites are Chromium-only.
- **Site tier** (`tests/site`): the assembled deployable site — landing page, every builder,
  relative URLs.
- **Workspace tier** (`tests/workspace`, `harness/conformance/tests`, root Vitest, `node`): the
  conformance gates that read the tree — style ids and registry order, suite registration, the
  baseline matrix, the source size budget. `tests/workspace` holds the product-shape checks and
  `harness/conformance/tests` the harness-convention checks; both run by `pnpm verify:workspace` as
  part of `pnpm verify`, not by `pnpm test`.

## TODO(owner)

- **Remaining on cutover**: deploy `dist/` to `https://tools.lakitna.nl`, then archive the two
  source repos (keep their Pages serving a redirect, added from those repos) and confirm the site by
  hand.
- **OD3**: confirm the final repository URL — the builders' "View source" links assume
  `github.com/Lakitna/Model-Builders`.
- **OD5**: `LICENSE` is MIT (pyramid's licence, per the plan's recommendation) — confirm.
- **OD2**: Turborepo intentionally skipped for now; root scripts use `pnpm -r`. Add `turbo.json` any
  time without restructuring.
