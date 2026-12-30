# model-builders: agent memory

Index: `index.md`; rules: `process.md`, `model-builders.md`.

Standing rules, deliberate exceptions and durable facts for this repo: a family of WYSIWYG model
builders (test pyramid, shift-left-right graph, test automation mindsets, more added as data)
shipped as one static site from one pnpm workspace. Each builder is its own `apps/` package (model,
render, editor, styles) built from the shared packages; shared code is bundled at build time.

## Deliberate exceptions (not bugs; do not "fix")

- **Classic exports carry no embedded fonts.** It uses the OS stack (`typography.fonts: []`).
- **No legacy `localStorage` migration:** unknown keys and old payload versions fall back to the
  default style/model by design.
- **Upper-case text: the rule is `design-constraints.md`'s (`NO all-caps anywhere`).** A test
  asserts it; do not "improve" it.
- **`?validate-styles` writes only to the console:** a developer affordance, not a UI feature.
- **The footer says CC BY 4.0 while the code is MIT:** dual licensing, see `licensing.md`.

## Settled by the shared-package refactor — do not reopen without asking

- **The three renderers, editors and models stay separate.** Pyramid geometry (trapezoids, one
  wobble per side), graph geometry (Catmull-Rom, densify-then-jitter) and the mindsets' plane/region
  renderer share an idea, not a computation; only the _vocabulary_ (`@repo/styles`) and the shared
  controls (`@repo/ui`) are shared.
- **The shell editor contract lives once in `@repo/ui`.** Each app's editor interface extends
  `EditableApp` (`apps/<app>/src/editor/host.ts`) and its editor modules type the host as
  `EditorHandlers<Model>`; no app declares a local `EditorHost`.
- **`PALETTE` is not shared** — the arrays are seeded differently on purpose.
- **Public identifiers never change:** style ids, `#s=`, `#p=`, `model-builders:*` storage keys,
  bundle names, `data-*` editor attributes and class names a test selects.
- **The e2e worker count, timeouts, retries and `maxDiffPixels` are not refactoring levers**, and a
  **visual baseline is only reseeded for an intentional visual change**, in its own change — and
  **the developer does that reseed** when the ticket calls for it (owner, 2026-11-14: the owner
  reviews the pixels in Git, so leaving the suite red for a later hand-off is not deferred work).
  The `verify:baselines` task reports baseline drift in
  `tmp/gate/<id>/verify-parallel/verify-baselines.log`, and an intentional reseed is signalled only
  by `GATE_BASELINE_RESEED=1` on the gate run, after which the drift task lists the moved paths and
  passes. A moved baseline another live ticket claims by exact repo-relative path in its `## Work`
  or `### Changed` is logged as ignored and excluded from the drift decision (`splitSiblingDrift` in
  `tools/baseline-drift/src/verify-baseline-drift.ts`), so an uncommitted sibling reseed does not
  block unrelated tickets; an unclaimed moved baseline still fails closed without
  `GATE_BASELINE_RESEED=1`.
- **The `classic` light/dark visual baselines are the control pair for a reseed:** a `classic` pair
  that did not move usually proves the reseed is only what the ticket claims.
- `packages/builder/src/payload.ts` (not `hash.ts`) is the `#p=` envelope; the FNV-1a seed hash in
  `@repo/svg` is the other one.
- **The payoff of plumbing work is one implementation, not fewer lines.**
- **The delivered shape (chunks 1-7, 2026-11-10; do not reopen):** one style pipeline per app
  (`vocabulary.ts` + `defineStyle` seeds + `defineStyleRegistry`), one manifest per app
  (`src/builder.ts` via `defineBuilderManifest`, booted by a four-line `index.ts`), one toolbar
  composer (`createToolbarComposer`), one key dispatcher (`defineKeymap`/`bindKeymap`), and
  `STYLE_MENU` as the only style-id list. The size budget — **400** lines per source file, app
  (`apps/*/src/**/*.ts`), package (`packages/*/src/**/*.ts`), harness member
  (`harness/*/src/**/*.ts`) or tool (`tools/*/src/**/*.ts`), with no exceptions, and **120** for the
  `editor.ts` entry where an app ships one (a scaffold weighs only its 400s) — is a gate
  (`harness/conformance/tests/file-size.test.ts`), not a guideline. Its `lineCount()` is
  `read().split('\n').length`, so a file at the `<=400` budget holds 399 content lines plus the
  trailing newline and has no headroom.
- The `_`-prefix for an unused parameter is enforced by `noUnusedParameters`; no audit is needed.
