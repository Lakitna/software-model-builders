# Tests

Index and rules: `model-builders.md`.

- **Four tiers.** `packages/*/tests/unit` + `apps/*/tests/unit` are the component tier (vitest,
  `node`, `include: ['tests/unit/**/*.test.ts']`); `apps/*/tests/e2e` +
  `packages/{ui,svg}/tests/e2e` are the GUI tier (Playwright); `tests/site` is the assembled-site
  tier; `tests/workspace` is the workspace conformance tier. Every package and app carries
  `tests/REQUIREMENTS.md`, so "no test tier" is a recorded decision rather than a gap.
- **Both package GUI suites are in the aggregate run (2026-11-16).** Root `pnpm test` calls
  `pnpm test:packages`, which runs `@repo/ui`'s then `@repo/svg`'s `test:e2e` serially — one browser
  suite at a time — and each serves itself (`build:e2e` → `dist/e2e` in its own `webServer`), so the
  root chain prepares nothing. `pnpm --filter @repo/svg test:e2e` still runs only the svg package's
  own GUI specs (markup and label). `verify` stays browser-free: no e2e step belongs there. Both
  package GUI suites run `playwright test --shuffle` like the app and site tiers, and every package
  spec is order-independent for a stated reason, not "by construction": the ui specs reset in
  `beforeEach`, and `chrome.spec.ts` relies on the `#events` log and drains its leaked flash timer
  (see `#reset` resets the DOM, not time); `color-picker.spec.ts` / `inline-editor.spec.ts` carry
  their own `beforeEach`, and `markup.spec.ts` and `label.spec.ts` only read the one page they open
  in `beforeAll`.
- **One requirements file per app/package: `tests/REQUIREMENTS.md`.** No second copy at the app root
  — the gate reads only the `tests/` file, so a root copy silently drifts. Since 2026-11-08
  `scripts/verify-requirements.mjs` **fails on a stray `<member>/REQUIREMENTS.md`** rather than
  ignoring it. (Requirements proven outside a package's own tests belong in the script's
  `PROVEN_ELSEWHERE`; do not add a test tier to a package whose ids are only proven by the apps.)
- **A requirement lives once, and ids are stable.** A package-owned behaviour is _cited_ by the
  app's doc on one line (`REQ-pkg-ui-10`); a `REQUIREMENTS.md` holds requirements only. The mapping
  is grep over every `.ts` under a member's `tests/`: a full id in the module docblock or in a
  `describe`/`it` name is cited, while a shorthand (`REQ-app-<name>-02 / -03`) cites only the id
  before the slash. Scheme: `REQ-NN` (root file only), `REQ-app-<name>-NN`, `REQ-pkg-<name>-NN`
  (`<name>` = the tag in the doc's H1, dashes allowed — a scaffolded app is named after its
  directory), numbered without gaps; retiring an id deletes its entry and its tests.
  `pnpm verify:requirements` checks both directions — a cited id exists, a declared id is cited —
  but **not that the cited id is the one the file proves**: a valid id from another tier, or the
  wrong id in the same member, passes the gate. So a test file's header and `describe` naming its
  own member's ids is a review obligation, not a gate, and a citation is not proof: read the named
  spec. A bare `REQ-NN` always means the root file's requirement wherever it is written - a member's
  own ids are spelled out - so a package header writing `REQ-04` for its own `REQ-pkg-<name>-04`
  cites Keyboard by mistake.
- **App-shell requirements live at the repo root** (`REQ-01 … REQ-09`: theme, style menu,
  toolbar/history, keyboard, sharing, export dialogs, chrome accessibility, canvas sizing,
  baselines) because every app inherits them from `app-shell.html`; a spec proving the shell uses
  the plain id.
- **Boundary rule (owner's, standing):** pure logic is a **unit** test, and an e2e test that can be
  expressed as one is converted and deleted. A browser is only for what a browser uniquely proves:
  painting, pointer input, real storage, real blobs. Hooks in `src/` are `data-*` attributes.
- **A static source gate asserts a module specifier, never the file text (2026-11-16).** To prove a
  file reads a shared table, strip comments and read its `import … from '<spec>'` specifiers —
  AST-free, the `tests/workspace/helpers.ts` way — so a comment naming the table cannot satisfy it.
  Inline-literal bans stay separate scans over the stripped text; a provenance gate and a no-literal
  gate are two cases, never one textual `toMatch`.
- **A component gets a package-level browser tier** (the colour picker, the inline editor):
  `packages/ui` owns the contract — node tests for the pure rules, ONE page plus ONE bundle entry
  per component under `tests/e2e/`. App specs keep wiring only.
- **A package e2e spec opens ONE page for the whole file:** the harness's `#reset` control rebuilds
  the fixture in `beforeEach` (its log line is the completion signal). Traps: a module-level
  `let page` trips `unicorn/no-top-level-assignment-in-function` (use a `shared` holder +
  `harness()`), a worker-scoped fixture may not depend on `baseURL`, and the picker commits one task
  after the dismissing press, so its reset runs on the task after that.
- **`inline-editor.spec.ts`'s `openEditor` waits for `toBeFocused()`, not just the count.**
  `createInlineTextEditor`'s `open()` in `packages/ui/src/inline-text.ts` appends the input
  synchronously but defers focus and the initial selection to a `setTimeout(0)` (the opening
  mousedown is still dispatching). Playwright's `fill()` selects and then inserts in a second step,
  so a selection reset that lands between them appends instead of replacing; the helper waits for
  the deferred focus so that reset has already run. An app-tier spec's single `editor.fill()` is not
  exposed by that race: Playwright focuses before it inserts, and no app spec follows the fill with
  a second typing step, so a deferred select landing after it only moves a caret.
- **E2E BUDGET (owner rule): ≤ 2 minutes per app for the whole GUI tier.** Save time by deleting
  redundant specs, cutting startup (one boot per page state), pushing assertions down to unit and
  merging similar specs. Raising the worker count is not a lever — the decision is
  `model-builders.md`'s "Settled by the shared-package refactor". Never park an inventory or a
  measured timing here. In force: Firefox runs only `crossEngineSpecs` (default: the visual suite),
  and only for a reason about the _engine_. Do **not** merge `fills`' remaining tests.
- **TEST COST DISCIPLINE (owner rule).** A test is a cost; "it passes here" is not a reason to keep
  it. Preference order **unit → package component e2e → app e2e**; run tests only when code changed,
  only the affected project while working, and ONE full regression per feature or plan — never gate
  twice.
- **A throwaway proof is `*.probe.ts` (2026-11-16).** Both runners collect by suffix — `*.spec.ts`
  for Playwright (pinned as `testMatch` in `@repo/test-config`'s two factories and the root
  `playwright.config.ts`, so it no longer rests on a Playwright default) — and
  `tests/unit/**/*.test.ts` for Vitest — so a probe file is never collected: a forgotten probe is
  inert rather than a red suite. To run one, rename it to `*.spec.ts` for the run and rename it back
  in the same pass. A probe owes no committed baselines, so it may compare at `maxDiffPixels: 0`. It
  is a naming rule, not a clean-tree gate — nothing here reads `git status`.
- **Headless Chromium reserves a `scrollbar-gutter` even with a zero-width scrollbar; Firefox does
  not (2026-11-29).** Both report `innerWidth === documentElement.clientWidth` headless, yet
  `html { scrollbar-gutter: stable both-edges }` still insets Chromium's initial containing block 15
  px per side — `body` starts at 15, a `position: fixed` box at style `left: 100` renders at 115,
  and `elementFromPoint(5, 5)` is `HTML` over a fixed backdrop (probe, 2026-11-29) — while Firefox
  moves nothing, so a gutter case cannot fail there without a space-taking scrollbar. Chromium's
  zero-width scrollbar therefore hides only the _asymmetry_: with `clientWidth === innerWidth` the
  both-edges inset is symmetric, so a card-gap comparison against `innerWidth` cannot tell a
  reserved gutter from none, though a header-edge or corner-press case sees one either way.
  `apps/shift-left-right/tests/e2e/layout.spec.ts` sets a **file-level**
  `test.use({ launchOptions: { args: […, '--blink-settings=hideScrollbars=false'] } })`, which
  restores the 15 px classic scrollbar (`clientWidth` 1325 at a 1340 px window) so the
  `REQ-pkg-styles-02` header case measures the desktop frame with the header's right edge on the
  scrollbar's own; because the options differ from the project's, the file gets its own worker, the
  project's 1x raster pin is repeated, and Playwright refuses `test.use({ launchOptions })` inside a
  `describe` ("it forces a new worker"). `documentElement.clientWidth` ignores the reserved gutter,
  so under the classic scrollbar the right-edge assertion is gutter-blind and the left edge is the
  pin.
- **The component GUI tier has no scrollbar override (2026-11-28).** `defineComponentTestConfig`
  (`packages/test-config/src/index.ts:230`) passes only `devices['Desktop Chrome']` and
  `headless: true`, so `@repo/ui`'s suites run with Playwright's default `--hide-scrollbars` and no
  `launchOptions`. With no gutter reserved, a `position: fixed` popover's box and its `left`/`top`
  style values share an origin, so `placement.ts` needs no compensation between the two.
- **A red suite is re-run before drawing a conclusion from it**, and a real reflow/timing defect is
  the assumption until proven otherwise: the one "contention flake" story was a dialog that grew
  under the pointer.
- **`packages/ui` has a chrome harness** (`tests/e2e/chrome.html` + `harness-kit.ts` + `dom.ts`'s
  `required()`), with a stubbed clipboard so a copy rejection is reproducible without permissions.
  Traps: a menu must be `position: absolute` (in flow, dismissing one shifts the page and the
  retried click reads as "the menu never opened"), the reset control must clear **every** input, and
  a `@repo/svg` harness page must be named `index.html`.
- **`#reset` resets the DOM, not time (2026-11-15).** The page is shared for the whole file, and
  `flashButton` (`packages/ui/src/ui.ts`) restores the copy button on a 1200 ms `setTimeout` that
  the reset handler cannot cancel, so the two chrome tests that end on `Copied!` / `Copy failed`
  each leave a timer that fires during the _next_ test. **`chrome.spec.ts`'s `test.afterEach` now
  drains it** (`packages/ui/tests/e2e/chrome.spec.ts`): it polls `toHaveText('Copy link')` and
  `toBeEnabled()` on the copy button while the last test's flash is still live, so the poll cannot
  pass until the 1200 ms restore has fired, whereas a poll after the `#reset` click would drain
  nothing — the handler writes `Copy link` and re-enables in the same task while the old timer is
  still pending. Because the reset still writes `Copy link` and clears `#events`, a spec may never
  wait on a state that is designed to expire: `chrome-harness.ts` reports `label:<message>` into
  `#events` through a `MutationObserver` filtered to the two flash messages (reading each record's
  own text, so a later clobber cannot erase the report, and keeping `Copy link` out so the reset
  assertion still ends empty), the specs assert the flash from that log, and the restored label and
  enabled state are asserted live.
- **Every render-class and boot wait uses `RENDER_TIMEOUT_MS` (15 s).** A `toBeVisible()` →
  "element(s) not found" inside `gotoApp`/`waitForGraph` is a **boot** failure, not a mised click;
  `trace: 'retain-on-failure'` is on, so decide from the artefact. A boot wait that expires through
  `createGotoApp` (`packages/e2e-support/src/boot.ts`, `bootFailure`) appends a `boot:` line, and
  that line is the discriminator: compare the test's whole duration with the budget first — a 0.5–2
  s test that expires at 15 s was not slow. `boot: unreachable` means the renderer never answered
  the 1 s probe; `frames` near zero with a plausible `readyState` means it serviced no animation
  frame in the 250 ms window. Both are a load-induced stall: the lever is the worker count and
  overlapping runs, never the budget. `frames` ~15 with `fonts` still `loading` or `urlState` still
  `pending` means the boot is genuinely late, so the app's first-paint path is the subject. A stall
  that ends shortly after the deadline can be sampled after it resumes (measured 2026-11-27: a 17 s
  stall reported `frames: 16`, a 60 s one reported `unreachable`), so `frames` alone does not prove
  the page was live at the moment of the failure. The value a wait accepts is the value it must
  return: a helper that polls a predicate and then re-reads has protected only the first read.
- **A "preview blob was not revoked" red is usually a wait:** give both preview waits
  `RENDER_TIMEOUT_MS` and poll the spy, because `close` is dispatched a task _after_ the dialog
  hides. `packages/ui/tests/e2e/export.spec.ts`'s
  `a shown preview is released when the dialog closes` therefore polls `preview.getAttribute('src')`
  rather than sampling it once after `toBeHidden()`; the removed attribute is the one
  `releasePreview` in `packages/ui/src/export-dialog.ts` clears from the dialog's `close` listener.
- **The Shift graph is driven with `mouseClick`/`dragElement`** (trusted input, no actionability
  re-checks): every control survives a real click except `[data-curve-add]`, whose handler replaces
  the SVG inside its own pointerdown. Header buttons take ordinary clicks (`openHeaderMenu`).
- **A native-selection assertion needs a drag that starts on real SVG text (2026-11-16).** Chromium
  anchors a selection only when the mousedown target is the `<text>` itself, so a press on a
  `pointer-events: none` plate (a marker's words) selects nothing and that half of a test cannot go
  red. A re-render on the same press does _not_ stop it: pressing an axis tick label runs
  `select({})` → `render()`, replaces the node, and the selection still paints (measured
  2026-11-16). Sweep along a tick row from an axis tick label — that is what paints the whole
  sheet's words without the rule. **In the Shift graph the sweep must run downward and needs a
  viewport tall enough for both labels** (measured 2026-11-16): pressing the `100` tick and sweeping
  down to the `0` tick selects `0 | 25 | 50 | 75 | 10`, while the same drag upward collapses to a
  caret even with `user-select: auto` (a placebo), and at the default 720 px viewport the `0` tick
  sits below the fold — `elementFromPoint` returns `null` there, the pointer never reaches the page,
  and nothing can go red. `inline-edit.spec.ts` therefore sets `1400×1200` before `gotoApp`.
- **Shared helpers live in `@repo/e2e-support`, one module per concern** behind its single entry
  (`boot` / `hash` / `picker` / `pointer` / `engines` / `keys`): `createGotoApp` with the storage
  seeding and the clipboard spy, the URL handshake, the picker contract (`openColorPicker`,
  `openSelectedColorPicker`, `choosePickerFill`, `pickColor`, `pickAlpha`), the raw-pointer helpers,
  and `expectEnginesAgree` (both engines' committed PNGs compared in one page). App helpers
  re-export what their specs use — do not fork them (`test-automation-mindsets` has no re-export
  block; its specs import this package directly — that app's convention, not a fork). It is the only
  package with `"types": ["node"]`, because it reads files. Since 2026-11-08 it also owns
  `applyPreset` / `presetPicker` (by the picker's accessible name) and
  `describeShellFrame({ gotoApp })` — the one shell suite every builder registers;
  `@repo/typescript-config` has a gate that fails if an app is missing that call.
- **`tests/unit/setup.ts` must stay** in each app (never per-test), but it is three lines:
  `installCanvasStub()` from `@repo/test-config`. `@repo/svg`'s `textWidth` needs the null-context
  stub to take its `length * 8` branch, keeping geometry assertions exact; the stub throws for any
  other element, so a module needing real DOM belongs in the GUI tier. `packages/ui` and
  `packages/theme` stub their own globals per test (`theme` is the template).
- **Playwright plumbing:** each app is served by
  `npm run build && node ../../scripts/serve.mjs dist/web <port>`; `gotoApp` gates the first paint
  on `document.fonts.status === 'loaded'` plus painted paths; DPI is pinned to 1, so it stays in
  step with the 1x baselines; both suites `reuseContext` (per-test Firefox teardown is what reds a
  run on Windows), which is why seeding happens after boot + reload and page spies install once.
- **`--shuffle` is a command-line flag, not a config key.** Playwright's `TestConfig` has no
  `shuffle` property, so shuffled order lives in each `test:e2e` script; `@repo/test-config`'s
  factories can pin `testMatch` but cannot switch shuffling on.
- **Export specs assert the exported blob, not `download`** (Firefox drops the event while the app
  is correct): `captureDownloads` + `downloadTriggered` live in `@repo/e2e-support`, install before
  the first navigation, and read the bytes back from the object URL — which
  `packages/ui/src/export.ts` keeps alive for 60 s, so do not shorten it. The wrapper must read
  `click` off `HTMLElement.prototype`: on `HTMLAnchorElement.prototype` it is `undefined` and the
  wrapper then threw on every export while the app reported "export failed". **The export triggers
  live inside the share disclosure** (`#share-menu`, rendered `hidden`), so a spec clicks
  `#btn-share` first — otherwise Playwright waits on an invisible button until the test times out.
  **All three apps now read the bytes**; the pyramid's `downloads.spec.ts` was the last holdout and
  is in its `crossEngineSpecs` since 2026-11-08, because a spec that no longer waits on the event is
  engine-safe. The pyramid's `export.spec.ts` now reads the blob too, through the shared
  `parseSizeHint`/`pngSize` (`packages/e2e-support/src/png.ts`), so a PNG dialog's rendered size
  hint is checked against the file's `IHDR` width **and height** — every app's "exactly the size …
  promised" case asserts both, not the width alone. `test-automation-mindsets`'s
  `export-details.spec.ts` uses the same pair for its PNG export.
- **The URL is a debounce plus an async encode, so "the hash changed" is a window, not a fact.** The
  shell mirrors `createUrlSync` onto `<html data-url-state>`; `gotoApp` waits for `current` and the
  hash helpers gate on it. Never reintroduce a bare `location.hash` poll.
- **A failed copy must look failed.** `createShareMenu` awaits the app's `prepare()` inside the same
  `try` as the clipboard write; outside it, a rejected URL write abandoned the handler and the
  button kept saying "Copy link". Pinned by a `boot-url` test that stubs `replaceState` to throw.
- **`describeStyleBaselines` is the one visual-baseline body (2026-11-08; ids only since
  2026-11-14).** `@repo/e2e-support` exports it; an app calls it with `{ gotoApp, canvas, styles }`
  where `styles` is its own registry (`STYLES` from `../../src/styles`, i.e. `STYLE_MENU` order) and
  the helper derives the title `style <id> in light and dark`. Snapshot names are
  `style-<id>-<theme>.png`; that file name is passed explicitly, so a title change moves no
  baseline. No spec may hand-type a style id list. `assertShellFrame(page)` is the shared
  computed-style check: body reset, sticky/flex header, bold title, flex controls/layout/toolbar,
  `#btn-share` radius **8px** (from chrome's `button` rule), hidden warning banner, dialog radius.
- **A baseline is only taken from a settled canvas (2026-11-10).** `waitForSettled(page, selector)`
  (REQ-pkg-e2e-09) awaits `document.fonts.ready`, then the box holding still for three frames _and_
  `document.fonts.status === 'loaded'` on each. It is never called on its own: the capture is
  `expectSettledScreenshot` (next bullet), which owns the pair. A canvas whose height follows its
  content is **not** a fixed box: a style supplies the chrome font as `--font-ui`, the shell writes
  it onto the root _before_ painting, so the page frame above the canvas reflows when that face
  lands. Without the wait that race is charged to Playwright's element-stability budget and reported
  as "waiting for element to be stable", which names neither the cause nor the app.
- **A baseline is captured, not re-settled (2026-11-16, REQ-pkg-e2e-10).**
  `expectSettledScreenshot(page, canvas, name)` (`@repo/e2e-support`) is the one capture:
  `waitForSettled`, then a plain page screenshot clipped to the element's document box (`fullPage`,
  animations off), compared through `toMatchSnapshot` against the same committed file and path.
  `toHaveScreenshot` is **not** used for a baseline: it re-proves element stability inside its own 5
  s budget, a second and weaker copy of the wait that just succeeded. The tolerance is
  `expect.toMatchSnapshot.maxDiffPixels`, which `@repo/test-config` sets from the single
  `BASELINE_PIXEL_TOLERANCE` constant.
- **The change that moves pixels reseeds them (owner, 2026-11-14).** The decision is
  `model-builders.md`'s "Settled by the shared-package refactor"; this bullet is the procedure. A
  ticket that intentionally alters rendering runs `npm run test:e2e:update` (or the app's
  `test:e2e:update`) in the same change, inspects the PNGs, and lists them in the ticket's Result;
  the owner reviews the pixels in Git. The old hand-off — developer stops, a separate owner-approved
  ticket reseeds — left `pnpm test` red and the change incomplete, which is indistinguishable from a
  regression to the next agent. A reseed is still never how an _unintended_ pixel change disappears:
  if a PNG the ticket did not name moves, stop and file that instead.
- **The baseline-drift check ends in a file segment (2026-11-24).** The one invocation is
  `git status --short -- "apps/*/tests/e2e/__screenshots__/**"`; the agent definitions point here
  rather than pasting it a third time. A **wildcarded** pathspec is not expanded into a directory,
  so it must end in `/*` or `/**`: `"apps/*/tests/e2e/__screenshots__"` matches no tracked file
  (measured on this tree, `git ls-files` returns 0 lines for it and 114 for both `…/**` and `…/*`),
  while a literal directory path does match its files
  (`git ls-files apps/test-pyramid/tests/e2e/__screenshots__` → 28, `git status` → 24). `git status`
  exits 0 either way and a broken pathspec prints nothing, so only a listed path proves a baseline
  moved; empty output proves nothing on its own unless the pathspec reaches the files. The same
  applies to a reproduction clause that asks for a clean `git status` after a file is moved back: on
  a tree carrying another ticket's uncommitted edits the output is never empty, so the falsifier is
  the delta against the pre-reproduction list (the moved path absent), not an empty output
  (2026-11-25).
- **A low-contrast recolour is invisible to the snapshot matcher (2026-11-16).** `toMatchSnapshot`
  compares through `maxDiffPixels` (150, `@repo/test-config`) **and** a per-pixel colour `threshold`
  (Playwright's default 0.2), so a small shift in hue can change thousands of pixels and still score
  zero diffs: the bartosz dark label-chip edge `#c9b3f5` → `#9f7bea` changed 3905 px exactly (1277
  of them the solid edge colour) and produced **0** diffs past the threshold, so `test:e2e:update`
  silently does **not** rewrite the baseline and the suite stays green, though the render did
  change. Measure before believing a bare `test:e2e:update`; when a change is that small, reseed by
  deleting the baseline file so the harness writes its own actual (`--update-snapshots` writes a
  missing snapshot), confirm the new file, and say so in the Result — never trust a bare
  `test:e2e:update` to have captured it. The threshold bites a geometric change too, not just a
  recolour: doubling the TAM marker leader (ink `stroke-width` 1.5 → 3, head base 9 → 18) changed
  511 px (chromium) / 504 px (firefox) exactly, yet a bare `test:e2e:update` rewrote neither file
  (2026-11-28) and only the delete-then-update path produced the new actuals. (Separately, a running
  `tsdown -w` dev watcher races the test's own build and can serve a stale `dist`, masking the
  change entirely; stop it before reseeding.)
- **The mismatch ratio is rounded up to two decimals of a percent, so read it against the image
  (2026-11-28).** `playwright-core@1.64.1` computes
  `ratio = Math.ceil(count / (expected.width * expected.height) * 100) / 100` before printing
  `N pixels (ratio X of all image pixels) are different` (`lib/coreBundle.js`), so the ratio is a
  bucket, not a measurement: 984 differing pixels on an 1100×543 capture print `ratio 0.01`, and so
  does anything up to 5973 on that image (6171 on the 1100×561 draftsman capture). The count is the
  evidence; a quoted ratio that cannot be reproduced from the capture's dimensions is a claim about
  a different image.
- **"Element is not stable" in Firefox is usually the page, not the layout (2026-11-10).** The
  `toon` visual flake needed ~2× the default worker count to reproduce and every failure was a stall
  (5 s stability/locator waits, 30 s reload/click/evaluate timeouts). Sampling proved the canvas box
  was byte-identical (`80,155,1240,913`) for ~980 frames with no pixel delta, and a 30 s screenshot
  budget moved the failure to _earlier_ waits. Before "fixing" a stability timeout, measure the box.
  If it is constant the page stopped servicing frames, and the lever is the capture mechanism — the
  2026-11-16 `expectSettledScreenshot` bullet above — not the worker count or a longer budget.
- **The visual helper names `data-theme`/`data-style`.** `describeStyleBaselines` asserts
  `toHaveAttribute('data-theme', …)` / `('data-style', …)`, so PurgeCSS now sees those attributes
  and keeps every `:root[data-theme='dark']` / `:root[data-style='contrast']` rule. A selector
  declared while it is still matched fails the audit.
- **A fourth tier: the workspace conformance gates** (`tests/workspace`, since 2026-11-10). Root
  `vitest.config.ts`, run by `pnpm verify:workspace`, which sits in `verify` beside `boundaries`,
  before `build`. The root is not a workspace package, so `pnpm -r test` never reaches it. The gates
  read the tree and assert only what is already true: the style ids and their house order — the full
  seven in house order for a registry app, the declared subset in house order for a scaffold (see
  the two-shapes bullet) — and how every app's suites and baselines are wired. **The baseline matrix
  is owned by `baselines.test.ts` and derived, not literal (2026-11-14):** the apps it must cover
  are the ones that own a `tests/e2e/visual.spec.ts` (that equality is asserted, so a spec cannot
  sit outside the matrix), and each listed app's required ids are its own `BY_ID` registry, parsed
  by `registryIds(app)` in `helpers.ts` (the same slice `style-menu.test.ts` reads; the style-menu
  gate is what keeps a shipped app's registry at the full seven). The three shipped builders
  therefore stay seven styles × light/dark × both engines, and no `style-*.png` may fall outside it.
  A scaffold ships one style and no visual spec, so it owes no baselines until it adds one.
  `suites.test.ts` asserts every app calls `describeShellFrame(` and that any app with a
  `visual.spec.ts` calls `describeStyleBaselines(`; since 2026-11-16 it also reads **every** call
  site's `styles:` argument (`visualStyleIds` in `helpers.ts`: comments are blanked out first and
  only the argument object's own top-level property is read, then the value must be the bare
  `STYLES` identifier or a literal `{ id }` list — anything else fails closed) and requires each
  registration to cover exactly the app's `declaredStyleIds`; an app that ships a visual spec with
  an empty registry fails rather than passing vacuously, so **`suites.test.ts` owns the spec ↔
  registry tie and `baselines.test.ts` owns the registry ↔ PNG tie** — a spec that screenshots one
  style can no longer hide behind the PNGs a full registry left on disk. A failing gate here means
  the gate is wrong until a chunk deliberately changes the shape. The gates never import **app**
  code — a builder's `src/` reaches the DOM and a manifest cannot be imported under Node, so the
  tree is read instead. **The reader is a scanner, not a parser — these are its bounds, discovered
  not defects (2026-11-16):** a string or template literal containing the text
  `describeStyleBaselines(` is read as a call site (over-strict, fails closed); an unbalanced
  `{`/`}`/`)` inside a string literal can truncate `balanced` (fails closed); a duplicate `styles:`
  key resolves to the first (fails open, but TS1117 forbids the shape); a spread beside literal
  entries resolves to the literals alone (`[{ id: 'classic' }, ...BASE_STYLES]` → `classic`), which
  the coverage assertion then reds. The empty-list rule is part of the same bound: a bracketed
  `styles:` body that names no `id:` entry (`[...BASE_STYLES]`) is unreadable (`undefined`, "cannot
  read the styles argument…"), while only a blank body (`[]`) registers nothing (`[]`). Leave the
  behaviour alone unless one becomes reachable in a real spec.
- **The workspace tier's repository-building behavioural test builds its own repository
  (2026-11-25).** `tests/workspace/gate-fingerprint.test.ts` pins `treeFingerprint()` from
  `scripts/gate.mjs` (the gate record's `tree` field): self-consistency, a content edit inside an
  already-dirty tracked file and its revert, an untracked file's content and deletion, a git-quoted
  `café.txt`, and the staged/unstaged split. It needs a tree it may dirty, so it `mkdtemp`s a git
  repository, `chdir`s into it (the function reads `process.cwd()`), sets `core.autocrlf false` /
  `core.quotePath true` locally, and restores the cwd in `afterAll` — a `chdir` is process-global,
  so this file relies on Vitest giving every test file its own process; do not move the root project
  to a shared-thread pool. The root `tsconfig.json` carries `allowJs` (root project only, `checkJs`
  off) so the spec can import the `.mjs`; the script stays ESLint's. Every other gate in the tier
  still only reads the tree. **The describe carries its own `{ timeout: 20_000 }`** (2026-11-26),
  sized past the heaviest case's sixteen git spawns, because `verify:workspace` runs beside
  `typecheck`/`lint`/`deadcode`/`deadcss` and a 5 s default reddened it under that load; a red in
  this file is a real fingerprint failure only after that budget, because subprocess cost under
  `checks` is not a fingerprint result. The budget is per-file, never the tier default.
- **Another behavioural test is the scanner's fixture contract.** `tests/workspace/helpers.test.ts`
  runs no gate: it pins `visualStyleIds`' read-or-refuse shapes against four committed fixtures
  (`tests/workspace/fixtures/styles-{spread,empty,literal,call}.txt`) — a spread or a call is
  unreadable (`undefined`), a blank list registers nothing (`[]`), a literal `{ id }` list resolves
  to its ids — and `nonEmpty`'s naming throw. The fixture is the scanner's own contract, not a
  gate's input: the gates still read the real tree.
- **The `test` gate's lock has its own behavioural test (2026-11-26).**
  `tests/workspace/gate-lock.test.ts` pins `acquireGateLock`, `readGateLock` and `releaseGateLock`
  from `scripts/gate.mjs` against a throwaway lock path under the OS temp directory: acquire and
  release, refuse a live holder without stealing it, refuse an empty lock, replace a dead-pid lock
  and report the recovery, replace a non-empty unreadable lock, and never delete another pid's lock.
  Liveness is injected, so no gate is spawned and the real `tmp/gate/test.lock` is never touched.
  The behaviour it pins is `build.md`, "One gate at a time per checkout".
- **The board writer's stray-file skip has a fixture test (2026-11-26).**
  `tests/workspace/kanban-write.test.ts` spawns `kanban-write.mjs` against a throwaway `mkdtemp`
  board directory and pins the skip: `new` and `move` succeed beside a frontmatter-less `.md` and
  leave it untouched, a frontmatter file without an `id` is still skipped (`normalize` reports
  `Clean: 1 id(s)`), and a frontmatter-less file at a ticket's canonical path still refuses `new`
  with `already exists`, not the old frontmatter abort. It is the only suite that spawns the writer;
  the rule it pins lives in `references/data-model.md` §File Storage.
- **The board audit's gate-record check has a fixture test (2026-11-26).**
  `tests/workspace/kanban-audit.test.ts` spawns `kanban-query.mjs --audit` against a throwaway
  `mkdtemp` root holding a board directory and the `tmp/gate/` tree its body cites, and pins the
  citation half of the audit: an own record that exists passes, a citation of another board id is
  `foreign ticket` naming both ids whether the directory is foreign or the ticket's own record's
  `ticket` field names the other id (both on a `done/` fixture, so foreign keeps its reach), an
  absent or malformed (`[]`, `{}`) own record is `missing` for an `owner-review` fixture and passes
  for a `done/` one whose directory the owner pruned, a non-zero own record is
  `exit <n> not discussed` unless the body carries `exit <n>`, and an elided or probe path is prose
  (`note:` for an elided-only mention). Every fixture ticket carries a real `## Dev lead review`
  heading, so only the citation check is under test. The rule it pins lives in
  `agent_memory/model-builders.md`, "A closing column needs the body heading that records who
  checked it".
- **A gate over `apps/*` must know the two app shapes (2026-11-14).** A shipped builder carries the
  full registry (`src/styles/index.ts`, every `STYLE_MENU` id) and an entry module
  (`src/editor.ts`); the scaffold carries one `classic` seed in `src/style.ts` and paints through
  the inline view inside `builder.ts`. A workspace gate therefore asserts the **full** shape only
  for the registry apps and the **subset** shape (the ids it does ship, in house order) for a
  scaffold — never the reverse. Obliging the scaffold to grow a registry or an editor module reopens
  the settled chunk-7 shape, and skipping the check for an app that lost its registry is prevented
  by `baselines.test.ts`, which derives its matrix from that registry. `declaredStyleIds(app)`
  (`tests/workspace/helpers.ts`) is the one reader that speaks both shapes: `registryIds` when
  `src/styles/index.ts` exists, else the `BY_ID` keys of `src/style.ts`, sliced from the object body
  exactly as `registryIdentifiers` slices a registry. `style-menu.test.ts` therefore runs its two
  "every id" assertions over `REGISTRY_APPS` and one "declares only menu styles, in house order"
  equality over every app — that equality is what still fails a shipped app on a reorder or an extra
  id. The size budget splits the same way: `file-size.test.ts` weighs the 120-line entry only for
  `ENTRY_APPS` (derived from each manifest's `from './editor'` import — see the entry-set bullet),
  while the 400-line rule still covers every source file a scaffold does ship.
- **An app is an `apps/` directory carrying `package.json` (2026-11-27).** `appNames()` in
  `tests/workspace/helpers.ts` keeps only directories with `apps/<name>/package.json`, so a stray
  directory (a deleted scaffold's empty leftover, invisible to `git status`) is not an app, and it
  throws `the workspace tier found apps with no src/: <names>` when a member has lost `src/` — the
  tier's one home for the classification, so every gate in it reddens with the app named instead of
  a bare `ENOENT` from `listFiles`. Its `root` is injectable: `helpers.test.ts` pins the membership
  filter, the named throw and the empty-set floor against `mkdtemp` roots, never the real `apps/`.
  `packageNames()` stays directory-based with its callers' `hasPath` guard, because a package may be
  config-only (`packages/typescript-config`). The config-contract tier keeps its own classifier in
  `packages/typescript-config/tests/unit/apps.ts` (`appNames()`/`appFile()`), with the same
  membership rule and the named `src/`-throw (`the config-contract tier found apps with no src/`),
  because `tests/workspace/helpers.ts` is the workspace tier's home and imports `@repo/styles`; each
  package unit tier keeps its reader local (`packages/styles/tests/unit/style-colors.test.ts`). Its
  `mkdtemp` fixture test (`apps.test.ts`) pins the membership filter, a stray-only root's `[]` and
  the named throw. The three gates read every app file through `appFile()`, which names the app and
  the missing path instead of letting a reader `ENOENT`.
- **The 400-line rule covers package sources too (2026-11-26).** The budget and the decision are
  `model-builders.md`'s "delivered shape"; this bullet is the gate's mechanics.
  `tests/workspace/file-size.test.ts` builds `SOURCE_FILES` from `appNames()` and `packageNames()`
  (`tests/workspace/helpers.ts`), each `listFiles('<app|package>/src')` filtered to `.ts`, so
  `packages/*/src/**/*.ts` sits under the same budget as `apps/*/src/**/*.ts` with no per-file
  allow-list. `packageNames()` is the mirror of `appNames()`, but `packages/typescript-config` ships
  no `src/`, so the gate walks a package only when `hasPath('packages/<name>/src')` — a tree guard,
  not an exception list. The 120-line entry rule stays app-only (`ENTRY_APPS`).
- **The entry budget's app set is derived from the manifest, and equated to the registry apps
  (2026-11-17).** `file-size.test.ts` picks `ENTRY_APPS` by `hasEntryImport` (a manifest
  `apps/<app>/src/builder.ts` whose text includes the `ENTRY_IMPORT` constant `"from './editor'"`),
  not by `hasPath('…/src/editor.ts')`, and the
  `the entry budget measures every shipped builder, and nothing else` case asserts `ENTRY_APPS`
  equals `SHIPPED_APPS` (the apps with `src/styles/index.ts`) and that `SHIPPED_APPS` is non-empty.
  A builder that moves its entry to `src/editor/index.ts` keeps compiling and **stays** in
  `ENTRY_APPS` (its manifest still imports `./editor`), so the
  `%s/src/editor.ts is within the 120-line entry budget` case opens with an
  `expect(hasPath(file), …)` guard that reds and names the app, and a failed `expect` ends the body
  before `lineCount(file)`/`read()`, so the run shows one named failure rather than a second raw
  `ENOENT`; what the set equality catches is the other direction — an app whose manifest stops
  importing its entry drops out of `ENTRY_APPS` and reds the equality instead of passing with a
  smaller set. Both paths are loud; neither skips the budget. The manifest is the discriminator
  because it is the only place an app states it ships an entry; the `ENTRY_IMPORT` string match is
  not widened to a directory entry (a red test is the cheaper signal than a second filename policy).
- **A gate that iterates a discovered collection asserts it non-empty (2026-11-16).** A workspace
  gate's subject is discovered from the tree, so it iterates through `nonEmpty(collection, what)`
  from `tests/workspace/helpers.ts`, never the collection bare: the helper returns the items
  unchanged or throws `the workspace tier found no <what>`, naming the collection so
  `verify:workspace` reports a red file with the cause in the message. Without it a gate whose
  discovery came back empty passed green — demonstrated on 2026-11-16 by `ENTRY_APPS` and by a
  registry that parsed to nothing — and the count of apps is what will grow.
- **No repository command deletes a tracked source file (2026-11-16).** Every destructive call site
  is scoped to an output directory: `scripts/assemble-site.mjs:34` removes `dist`, `build-font.mjs`
  removes the package's `out`, and tsdown's default `clean` empties `dist/web` (`defineWebBuild()`
  in `packages/build-config/src/tsdown.ts:290`). Nothing in the workspace runs `git checkout`,
  `git restore` or `git clean`, the single `child_process` use is a read-only `git` query, and the
  only test that deletes anything does so inside an `mkdtemp` directory
  (`packages/build-config/tests/unit/shell-contract.test.ts:122`). A tracked file that disappears
  from the working tree is therefore external to the repo — the owner's shell has received injected
  keystrokes — so do not hunt for a script that removed it.
- **A manual checklist item is either a test or a judgement (2026-11-22).** It names the spec/case
  that asserts it, or it is tagged `subjective` under the definition in
  `agent_memory/model-builders.md` §"A `subjective` item is a falsifiable claim, not an excuse"; an
  item that is neither is a **Blocking** finding that keeps the ticket in `review` until it names
  its test or meets the definition, not a pass to `owner-review`. The rule lives in
  `.opencode/agents/analyzer.md` (step 7) and `.opencode/agents/code-reviewer.md` (step 10).
