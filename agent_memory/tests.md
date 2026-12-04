# Tests

Index and rules: `model-builders.md`.

- **Four tiers.** `packages/*/tests/unit` + `apps/*/tests/unit` are the component tier (vitest,
  `node`, `include: ['tests/unit/**/*.test.ts']`); `apps/*/tests/e2e` +
  `packages/{ui,svg,e2e-support}/tests/e2e` are the GUI tier (Playwright); `tests/site` is the
  assembled-site tier; `tests/workspace` is the workspace conformance tier. Every package and app
  carries `tests/REQUIREMENTS.md`, so "no test tier" is a recorded decision rather than a gap.
- **The three package GUI suites are in the aggregate run (2026-11-16; e2e-support added
  2026-12-02).** Root `pnpm test` calls `pnpm test:packages`, which runs `@repo/ui`'s, then
  `@repo/svg`'s, then `@repo/e2e-support`'s `test:e2e` serially — one browser suite at a time. Ui
  and svg each serve themselves (`build:e2e` → `dist/e2e` in their own `webServer`), so the root
  chain prepares nothing; `@repo/e2e-support` is the page-only shape (`webServer: false` in
  `packages/e2e-support/playwright.config.ts`), so it builds and serves nothing and runs on
  `about:blank`. `pnpm --filter @repo/svg test:e2e` still runs only the svg package's own GUI specs
  (markup and label). `verify` stays browser-free: no e2e step belongs there. All three package GUI
  suites run `playwright test --shuffle` like the app and site tiers, and every package spec is
  order-independent for a stated reason, not "by construction": the ui specs reset in `beforeEach`,
  and `chrome.spec.ts` relies on the `#events` log and drains its leaked flash timer (see `#reset`
  resets the DOM, not time); `color-picker.spec.ts` / `inline-editor.spec.ts` carry their own
  `beforeEach`, `markup.spec.ts` and `label.spec.ts` only read the one page they open in
  `beforeAll`, and `page-only.spec.ts` reads the resolved config and the default `about:blank` page
  with no fixture state to leak.
- **One requirements file per app/package: `tests/REQUIREMENTS.md`.** No second copy at the app root
  — the gate reads only the `tests/` file, so a root copy silently drifts;
  `scripts/verify-risks.mjs` **fails on a stray `<member>/REQUIREMENTS.md`** rather than ignoring
  it, and on a stray `<member>/RISKS.md` for the same reason. Do not add a test tier to a package
  whose ids are only proven by the apps.
- **A requirement lives once, and ids are stable.** A package-owned behaviour is _cited_ by the
  app's doc on one line (`REQ-pkg-ui-10`); a `REQUIREMENTS.md` holds requirements only. Requirements
  are declared once: the coverage reviewer derives a `RISK-…` from each, and the tests that prove it
  cite that risk — never the requirement. Scheme: `REQ-NN` (root file only), `REQ-app-<name>-NN`,
  `REQ-pkg-<name>-NN` (`<name>` = the tag in the doc's H1, dashes allowed — a scaffolded app is
  named after its directory), numbered without gaps; retiring an id deletes its entry and its tests.
  Risk ids mirror the shapes under `RISK` and are an independent sequence (`RISK-…` bullet below).
  `pnpm verify:risks` checks the chain — a cited `RISK` id exists, a declared `REQ` is named by a
  risk's `Requirements` row, and a `REQ` citation in a test is an error — but **not that the cited
  id is the one the file proves**: a valid id from another tier, or the wrong id in the same member,
  passes the gate. So a test file's header and `describe` naming its own member's risk is a review
  obligation, not a gate, and a citation is not proof: read the named spec. The citation mapping is
  a `MARKER` match over the whole text of every `.ts` below a member's `tests/`: any contiguous id
  anywhere in the file is cited — module docblock, `describe`/`it` name or a string alike, which is
  why a fixture that must name a `REQ` builds the token from parts — while a shorthand
  (`RISK-app-<name>-02 / -03`) cites only the id before the slash. A bare `REQ-NN` always means the
  root file's requirement wherever it is written; a member's own ids are spelled out, so a doc
  writing `REQ-04` for its own `REQ-pkg-<name>-04` cites Keyboard by mistake.
- **A risk id is an independent sequence, never a rename of a requirement id (2026-12-03).** The
  ledger's scheme is owned by `.opencode/agents/test-coverage-reviewer.md` §Risk ledger, and its
  `Requirements` row is the _only_ `REQ` → `RISK` mapping. Do not infer `RISK-pkg-buildcfg-04` from
  `REQ-pkg-buildcfg-04`: the committed ledger has `RISK-pkg-buildcfg-04` naming
  `REQ-pkg-buildcfg-07`, `RISK-pkg-e2e-05` naming `REQ-pkg-e2e-02`, and `RISK-pkg-e2e-10` naming
  `REQ-pkg-e2e-06`. Read the row; a ticket that assumes the suffixes align is stale on arrival.
- **A REQ→RISK migration maps each citing test through the risk whose `**Tests**` bullet names it,
  not through the `Requirements` row (2026-12-04).** The bullet quotes the runner's title, id token
  included; where the naming bullet is an app risk, a test that used a package `REQ` (e.g.
  `REQ-pkg-styles-02` for the canvas column) cites that app risk. A rename therefore leaves the
  bullet stale, so refreshing the ledger's quoted titles is a separate pass after the migration.
- **A ledger-title resolver must also read the shared suite generators (2026-12-04).** A scan of a
  spec's own `describe`/`it`/`test` literals reports correct bullets as misses when the case is
  generated: `describeStyleBaselines` (`packages/e2e-support/src/visual-suites.ts`) emits
  `style ${style.id} in light and dark`, `visual.spec.ts`'s preset loop emits
  `preset ${preset} in light and dark`, and `describeShellFrame`
  (`packages/e2e-support/src/shell-suites.ts`) emits `applies the shared chrome around the canvas`.
  Resolve those from the helper module (or treat `${…}` as a substituted value); the
  `apps/shift-left-right/tests/RISKS.md` sweep checked 110 bullets and reported 0 misses this way.
- **A ledger-title resolver must also expand data-table and `describe.each` titles (2026-12-04).**
  `apps/test-pyramid/tests/unit/model.test.ts:281-282` titles every case from the `cases` object
  with `it(name, …)`, and `apps/test-pyramid/tests/unit/styles.test.ts:106-108` titles
  `describe.each` rows with `%s`; resolving only string-literal `describe`/`it` calls reports those
  citations as misses. Expand the object keys and the `%s` rows (or treat them as substituted
  values) before declaring 0 misses.
- **A wrapped ledger title must not break immediately before the `>` of a `describe > test` path
  (2026-12-04).** Markdown reads a line-initial `>` inside a list item as a blockquote, so the
  bullet renders the title split and its closing quote inside the quote; Prettier preserves it and
  `format:check` stays green, and a whitespace-collapsing resolver still reports 0 misses. Break
  before an ordinary word (or keep the title on one line). A break followed by a blank line makes
  the bullet titleless to a parser that ends a bullet at a blank line.
- **A literal `|` in a ledger table cell must be escaped `\|` (2026-12-04).** Prettier neither
  escapes nor rejects it, so `format:check` stays green while the cell splits and every later column
  shifts; in `packages/ui/tests/RISKS.md` the `Failure`, `Red if` and `Mutation` rows of
  `RISK-pkg-ui-12` carried an unescaped `|` inside a backtick span. GFM consumes `\|` before inline
  parsing, so the span still renders one `|`. A split row also hides how many pipes its cell held —
  `a || b` lands in the raw row as `a |     | b` — so reconstruct the content from the raw
  separators and escape every one: `\|\|` is a logical OR, and escaping one of two silently changes
  the value.
- **A `tests/REQUIREMENTS.md` sentence is a claim the tree must satisfy, so a false one is debt
  equal to an untested requirement (2026-12-01).** `verify:risks` proves an id is declared and (for
  a `REQ`) named by a risk, never that the sentence is true: a requirement whose cited spec proves a
  narrower claim, or whose sentence the code contradicts, passes the gate. When they disagree,
  decide which artefact is wrong — code, spec, requirement or `agent_memory/` — and record the call;
  the sentence is not automatically the winner, and a lone sentence contradicted by the code, a
  comment and a test loses. Correcting a stale sentence is a change like any other, never a silent
  edit to make a gate green. The same holds for an `EXPECTED RED` marker in a test: the change that
  makes the case green removes the marker, so a green case never keeps one.
- **`verify:risks` has no exemption list (2026-12-03).** A declared `REQ` must be named by a risk's
  `Requirements` row across the whole tree. The old gate's `PROVEN_ELSEWHERE` set and no-test-config
  skip were deleted with it, so a requirement proven in another member's suite or by a gate needs
  its risk, not an allow-list entry; the `Requirements` row is the only `REQ` → `RISK` mapping and
  the `**Tests**` bullets are not parsed for coverage. A test cites a `RISK` and never a `REQ`: a
  `REQ` marker in `apps/*/tests` or `packages/*/tests` is an error (`scanCitations()` in
  `scripts/verify-risks.mjs`), with no allow-list to appeal to. The root `tests/` tree is a fixture
  surface, not a member's citation — `tests/workspace/verify-risks.test.ts` deliberately holds `REQ`
  fixture strings — so the strict rule does not reach it.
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
- **The shared editor's blur commit masks a missing explicit commit (2026-11-30).** The editor
  commits on blur (its `chrome-ui.md` entry), so removing `dependencies.inlineEdit.commitActive()`
  from `didConsumePointerDown` (`apps/test-pyramid/src/editor/pointer.ts`) still saves the open
  value; what reds is the second editor never opening, because `start()` is a no-op while an editor
  is active. A "one press commits the first and opens the second" case must therefore lean on the
  second editor's count — and on `textarea.inline-editor` vs `input.inline-editor` to name _which_
  field — not on the first field's rendered text: `inline-edit.spec.ts`'s
  `clicking a second field commits the first and opens the second`.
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
- **A probe that removes the only use of an import must keep it referenced in type position
  (2026-11-30).** In `apps/test-pyramid/src/editor/pointer.ts`, `onDragMove` resolving `clampWidth`
  to the raw signed product left the import unused, so the e2e webServer's build (`tsdown` +
  `tsc --noEmit`) failed with exit 2 before a browser started: a compile red, not the assertion red.
  The probe value typed `const width: ReturnType<typeof clampWidth>` keeps the import live and lets
  the run fail on the behaviour — field `-107`, right handle `cx` `-9` against left `633`.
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
  `RISK-app-slr-39 the app header spans the window` case measures the desktop frame with the
  header's right edge on the scrollbar's own; because the options differ from the project's, the
  file gets its own worker, the project's 1x raster pin is repeated, and Playwright refuses
  `test.use({ launchOptions })` inside a `describe` ("it forces a new worker").
  `documentElement.clientWidth` ignores the reserved gutter, so under the classic scrollbar the
  right-edge assertion is gutter-blind and the left edge is the pin.
- **The component GUI tier has no scrollbar override (2026-11-28).** `defineComponentTestConfig`
  (`packages/test-config/src/index.ts:240`) passes only `devices['Desktop Chrome']` and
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
- **A held modifier reaches the pointer events `page.mouse` sends (2026-12-01).**
  `page.keyboard.down('Shift')` before `dragElement`/`mouseDrag` sets `shiftKey` on every pointer
  event the drag emits, so a modifier branch is testable through the shared raw-pointer helpers:
  `curves.spec.ts`'s `snaps a point to a phase tick with Shift` reds when `state.event.shiftKey` is
  dropped from `startPointDrag`'s snap condition
  (`apps/shift-left-right/src/editor/domain/curve-drag.ts`). Release with
  `page.keyboard.up('Shift')`; never synthesize `shiftKey` on a custom event. Measured on Chromium,
  the only project that collects that spec.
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
- **`triggerDownload`'s 60-second revoke is pinned by fake timers, not by the export specs
  (2026-12-02).** `packages/ui/tests/unit/download.test.ts`'s `RISK-pkg-ui-17 triggerDownload` case
  stubs `document` (`createElement`/`body.append`), spies `URL.revokeObjectURL`, and advances fake
  timers: not called at `59_999` ms, called once with the object URL at `60_000`. The app export
  specs read the blob immediately through `downloadTriggered`, so they pass before any revoke;
  shortening `triggerDownload`'s `60_000` (`packages/ui/src/export.ts`) to `2_000` or `0` reds this
  case at its `59_999` assertion. That measured value stays literal.
- **Colour mode and transparency are proven from the exported SVG bytes** (2026-12-01): in
  `apps/test-pyramid/tests/e2e/downloads.spec.ts`, "the downloaded file honours the colour mode"
  matches `fill="<getStyle('classic').canvas.{light,dark}.background>"`, and "the downloaded file
  honours the transparent background" matches the full-sheet ground `rect` by its `viewBox` size and
  colour. Do not assert "no `fill` equals the background" there: classic's label chips paint the
  same `#ffffff` as its light ground, so that check reds a correct transparent export.
  `apps/test-automation-mindsets/tests/e2e/export-details.spec.ts` proves the same pair in one case,
  `the downloaded file honours the colour mode and the transparent background`, and needs the same
  full-sheet match for the same reason.
- **The URL is a debounce plus an async encode, so "the hash changed" is a window, not a fact.** The
  shell mirrors `createUrlSync` onto `<html data-url-state>`; `gotoApp` waits for `current` and the
  hash helpers gate on it. Never reintroduce a bare `location.hash` poll.
- **A `gotoApp` URL-wait proof delays the encode, not `replaceState` (2026-12-01).**
  `hash-state.ts`'s `write` calls `history.replaceState` without awaiting it, so wrapping
  `replaceState` still lets `write` resolve and `url-sync` report `current` before the hash moves.
  Hold `options.write()` open instead: the first `Response.prototype.arrayBuffer` call in
  `encodeHashPayload`'s `CompressionStream` is the honest lever, and the assertion reads
  `data-url-state` right after `gotoApp`. Proven by
  `apps/shift-left-right/tests/e2e/boot-url.spec.ts`'s
  `RISK-app-slr-45 returns only once the URL is current`.
- **A flush-awaiting unit case holds its write open past a microtask turn (2026-12-04).** A
  single-microtask write cannot distinguish `flush()` awaiting `runWrite()` awaiting
  `options.write()` from not awaiting: the continuation runs after the flush has already settled.
  `packages/ui/tests/unit/url-sync.test.ts`'s
  `resolves the flush only once an async write has finished` keeps `options.write()` on a
  `Promise.withResolvers` until the test resolves it, drains three `await Promise.resolve()` turns,
  then asserts `isFlushResolved` is false and the order is `write start` / `write end` /
  `flush resolved`; changing `packages/ui/src/url-sync.ts`'s `runWrite` `await options.write()` to
  `void options.write()` reds the `isFlushResolved` assertion at `:100`, which is why
  `RISK-pkg-ui-23` is `tested`.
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
  `document.fonts.status === 'loaded'` on each. Every baseline capture goes through
  `expectSettledScreenshot` (next bullet), which owns the pair; the only direct call is the
  failing-capable proof in `packages/e2e-support/tests/e2e/settle.spec.ts` (REQ-pkg-e2e-09), which
  runs on the page-only suite's `about:blank` document and boots no app. It appends a test-owned
  `#settle-harness`, animates its height from 100px to 200px over ~300 ms and asserts the final box
  — a fonts-only wait reads an intermediate height. It captures nothing and removes the harness in
  `finally`, so no baseline sees it. A canvas whose height follows its content is **not** a fixed
  box: a style supplies the chrome font as `--font-ui`, the shell writes it onto the root _before_
  painting, so the page frame above the canvas reflows when that face lands. Without the wait that
  race is charged to Playwright's element-stability budget and reported as "waiting for element to
  be stable", which names neither the cause nor the app.
- **`compareEngines` is proven by committed fixtures, not by the app's own baselines (2026-12-01,
  REQ-pkg-e2e-07).** `packages/e2e-support/tests/e2e/engines.spec.ts`'s `engine-compare` case reads
  six PNGs from `tests/e2e/__screenshots__/{chromium,firefox}/engine-compare/`: `diff.png` (same 4×4
  size, a 2×2 block recoloured red vs blue), `same.png` (byte-identical in both folders) and
  `size-mismatch.png` (4×4 vs 5×5). The folder lives under the package suite, outside
  `tests/workspace/baselines.test.ts`'s walk of `apps/*/tests/e2e/__screenshots__`, and its name is
  `engine-compare`, never `style-…`; they are fixed inputs, so a later reseed of an app's baselines
  leaves them alone. Red was forced by making the helper push `{ dimensionsMatch: true, ratio: 0 }`:
  `diff.png` then reported `ratio 0` and the size mismatch reported `dimensionsMatch: true`, while
  `same.png` stayed green.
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
  (2026-11-25). `tests/workspace/baselines.test.ts` (REQ-09) now reads this bullet, requires the
  extracted pathspec to end in `/*` or `/**`, and runs `git ls-files` with it against the real
  index, requiring every baseline the matrix reports — so the prose is executable and this bullet
  stays the pathspec's one home.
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
  `suites.test.ts` asserts every app's spec carries an `@repo/e2e-support` import specifier and
  **calls** `describeShellFrame(` (`isShellFrameRegistered` in `helpers.ts` blanks comments before
  reading the specifier and comments plus string contents before reading the call, so a
  commented-out, docblock or quoted call is not a registration; the two halves are read
  independently, so the specifier is not tied to the call's binding) and that any app with a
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
  `describeStyleBaselines(` is read as a call site (over-strict, fails closed; the styles reader
  keeps string contents, while `isShellFrameRegistered` blanks them). The shell half has its own
  bounds: a call inside a template-literal interpolation, a renamed import (`as frame`) or a
  specifier-less barrel import is not a registration (fails closed); any package specifier beside a
  locally defined `describeShellFrame(` passes, a corner only a shim of that name reaches. A regex
  literal is read as text, so an escaped slash before its closing delimiter (`/https?:\/\//`) makes
  a `//` that blanks the rest of the line (fails closed). An unbalanced `{`/`}`/`)` inside a string
  literal can truncate `balanced` (fails closed); a duplicate `styles:` key resolves to the first
  (fails open, but TS1117 forbids the shape); a spread beside literal entries resolves to the
  literals alone (`[{ id: 'classic' }, ...BASE_STYLES]` → `classic`), which the coverage assertion
  then reds. The empty-list rule is part of the same bound: a bracketed `styles:` body that names no
  `id:` entry (`[...BASE_STYLES]`) is unreadable (`undefined`, "cannot read the styles argument…"),
  while only a blank body (`[]`) registers nothing (`[]`). Leave the behaviour alone unless one
  becomes reachable in a real spec.
- **The workspace tier's repository-building behavioural test builds its own repository
  (2026-11-25).** `tests/workspace/gate-fingerprint.test.ts` pins `treeFingerprint()` from
  `scripts/gate.mjs` (the gate record's `tree` field): self-consistency, a content edit inside an
  already-dirty tracked file and its revert, an untracked file's content and deletion, a git-quoted
  `café.txt`, the staged/unstaged split, a file matched by a committed `.gitignore` (pins
  `--exclude-standard`), a directory outside any git repository, where the fingerprint must throw
  rather than return a hash (pins the `status` read; its assertion names
  `git status --porcelain failed`, so a swapped `status` read reds here rather than passing on the
  next read's throw, and the case `chdir`s out and restores in `finally`), and — since 2026-12-03 —
  the unstaged and staged `diff` reads and the `ls-files` read. `GIT_EXTERNAL_DIFF` names a command
  that does not exist, so `git diff` exits non-zero and the unstaged case asserts `git diff failed`
  while the staged case asserts `git diff --cached failed`; the staged case `git add`s `tracked.txt`
  first so the unstaged diff is empty and only `git diff --cached` reaches the driver. Both restore
  the variable (`delete` when it was unset); the staged case also runs `git reset --quiet` in
  `finally`. No fixture can fail `ls-files --others` while `status` and the diffs share its index
  and repository, so the `ls-files` site is pinned by a source-shape assertion, not a behavioural
  case: it reads `scripts/gate.mjs` and asserts it never matches `readGit(['ls-files'`. Each of the
  four reads is therefore pinned by a distinct signal — `status` by `git status --porcelain failed`,
  `diff` by `git diff failed`, `diff --cached` by `git diff --cached failed`, and `ls-files` by the
  shape assertion. It needs a tree it may dirty, so it `mkdtemp`s a git repository, `chdir`s into it
  (the function reads `process.cwd()`), sets `core.autocrlf false` / `core.quotePath true` locally,
  and restores the cwd in `afterAll` — a `chdir` is process-global, so this file relies on Vitest
  giving every test file its own process; do not move the root project to a shared-thread pool. The
  root `tsconfig.json` carries `allowJs` (root project only, `checkJs` off) so the spec can import
  the `.mjs`; the script stays ESLint's. Every other gate in the tier still only reads the tree.
  **The describe carries its own `{ timeout: 20_000 }`** (2026-11-26), sized past the heaviest
  case's sixteen git spawns, because `verify:workspace` runs beside
  `typecheck`/`lint`/`deadcode`/`deadcss` and a 5 s default reddened it under that load; a red in
  this file is a real fingerprint failure only after that budget, because subprocess cost under
  `checks` is not a fingerprint result. The budget is per-file, never the tier default.
- **The config-contract tier's ESLint-resolving cases each carry a 30 s per-case budget
  (2026-12-03).** The five `async` cases in
  `packages/eslint-config/tests/unit/config-contract.test.ts` that reach `resolvedConfig` build a
  fresh `new ESLint({ cwd })` and call `calculateConfigForFile` over the factory graph and its typed
  presets — 2.86 s solo and 7.4 s under the `test` gate's load (`FLAKY_TEST.md`, 2026-12-02), where
  the 5 s default reds a correct tree. They pass `{ timeout: ESLINT_RESOLVE_TIMEOUT_MS }` (`30_000`)
  between title and callback; the fourteen text-only cases in the same file keep the default,
  because `agent_memory/tests.md` puts the budget on the work that pays it. Sized ~4× the worst,
  matching `tests/workspace/root-ignores.test.ts:18`. A red in one of these five is a real config
  failure only after that budget; a file- or tier-level `testTimeout` is never the fix.
- **Another behavioural test is the scanner's fixture contract.** `tests/workspace/helpers.test.ts`
  runs no gate: it pins `visualStyleIds`' read-or-refuse shapes against four committed fixtures
  (`tests/workspace/fixtures/styles-{spread,empty,literal,call}.txt`) — a spread or a call is
  unreadable (`undefined`), a blank list registers nothing (`[]`), a literal `{ id }` list resolves
  to its ids — and `nonEmpty`'s naming throw. The fixture is the scanner's own contract, not a
  gate's input: the gates still read the real tree.
- **The checkout gate lock has its own behavioural test (2026-11-26; covers both gates
  2026-12-03).** `tests/workspace/gate-lock.test.ts` pins `acquireGateLock`, `readGateLock` and
  `releaseGateLock` from `scripts/gate.mjs` against a throwaway lock path under the OS temp
  directory: acquire and release, refuse a live holder without stealing it, refuse an empty lock,
  replace a dead-pid lock and report the recovery, replace a non-empty unreadable lock, and never
  delete another pid's lock. Liveness is injected, so no gate is spawned and the real
  `tmp/gate/gate.lock` is never touched. A source-shape case also reads `scripts/gate.mjs` and pins
  that `runGate` takes the lock unconditionally, so `verify` shares the same lock as `test`. The
  behaviour it pins is `build.md`, "One gate at a time per checkout".
- **The board writer's stray-file skip has a fixture test (2026-11-26).**
  `tests/workspace/kanban-write.test.ts` spawns `kanban-write.mjs` against a throwaway `mkdtemp`
  board directory and pins the skip: `new` and `move` succeed beside a frontmatter-less `.md` and
  leave it untouched, a frontmatter file without an `id` is still skipped (`normalize` reports
  `Clean: 1 id(s)`), and a frontmatter-less file at a ticket's canonical path still refuses `new`
  with `already exists`, not the old frontmatter abort. It is the only suite that spawns the writer;
  the rule it pins lives in `references/data-model.md` §File Storage.
- **The board writer's keeper choice has mutation-checked tests (2026-12-02).**
  `tests/workspace/kanban-write.test.ts`'s
  `kanban-write normalize keeps the documented duplicate-id keeper` spawns `kanban-write.mjs`
  against `mkdtemp` boards under the repository's gitignored `./tmp` and pins `normalize`'s
  precedence: a `done` ticket in `done/` beats a canonical-named copy in the wrong folder even when
  the wrong-folder copy is newer, `<id>.md` beats `<id>-1.md` even when the numbered sibling is
  newer, and the later `modified` wins only when folder and name tie. Each case asserts the
  surviving body, not only the file name, and each rule has its own red: forcing `isInItsFolder` to
  return `false` reds the active-root case with the plan naming
  `keep board/archived/active-folder-duplicate.md, remove board/active-folder-duplicate.md`,
  inverting `isBaseName`'s `===` reds the name case with `keep board/name-duplicate-1.md`, and
  inverting the final `modified` comparison reds the `modified` case with
  `remove board/right/modified-duplicate.md`. The folder rule covers both an active root copy (a
  `todo` ticket directly in the features directory, against a newer `archived/` copy) and a `done/`
  ticket: `isInItsFolder(directory, ticket)` compares the ticket's resolved directory against the
  one its status names — the features directory for an active ticket, `done/` for a `done` one — so
  a copy in any other folder correctly misses. The command's contract is `SKILL.md`; the precedence
  is `compareCandidates`'s docstring in `kanban-write.mjs`.
- **The board audit's gate-record check has a fixture test (2026-11-26).**
  `tests/workspace/kanban-audit.test.ts` spawns `kanban-query.mjs --audit` against a throwaway
  `mkdtemp` root holding a board directory and the `tmp/gate/` tree its body cites, and pins the
  citation half of the audit: an own record that exists passes, a citation of another board id is
  `foreign ticket` naming both ids whether the directory is foreign or the ticket's own record's
  `ticket` field names the other id (both on a `done/` fixture, so foreign keeps its reach), an
  absent or malformed (`[]`, `{}`) own record is `missing` for an `owner-review` fixture and passes
  for a `done/` one whose directory the owner pruned, a non-zero own record is
  `exit <n> not discussed` unless the body carries `exit <n>`, and an elided or probe path is prose
  (`note:` for an elided-only mention). These citation fixtures each carry a real
  `## Dev lead review` heading, so they exercise only the citation check. The rule it pins lives in
  `agent_memory/model-builders.md`, "A closing column needs the body heading that records who
  checked it".
- **The closing-column rule has mutation-checked tests (2026-12-02).**
  `tests/workspace/kanban-audit.test.ts` proves `--audit` exits 1 naming a `done` or `owner-review`
  ticket whose body has no review section, and that a `## Dev lead review` inside a fenced block
  does not count. `tests/workspace/kanban-write.test.ts` pins `move` and `new --status`: a `review`
  ticket with no section is refused with its status and path unchanged, `new --status done` and
  `new --status owner-review` write no `.md`, `## Wontfix` moves into `done`, and the same
  `## Wontfix` is refused for `owner-review`. With `closingRefusal` returning `undefined` in a
  scratch copy, all seven negative cases fail; the Wontfix-into-`done` case controls the exemption
  and stays green under that mutation.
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
- **The config-contract tier pins both halves of the workspace (2026-12-02).** `package tsconfigs`
  in `packages/typescript-config/tests/unit/app-tsconfig.test.ts` derives every member from
  `packages/*/package.json` through a local `packageNames()`/`packageFile()` pair, then asserts each
  root extends one of the two presets and declares no `compilerOptions` except `e2e-support`'s
  `types: ["node"]` (`PACKAGE_NODE_OPT_IN`), and each `packages/<name>/tests/tsconfig.json` extends
  `../tsconfig.json` with only `types: ["node"]`. The app-tests case asserts the same exact
  `compilerOptions`, so a member cannot add `"strict": false` and stay green. `RISK-pkg-tscfg-03`'s
  mutation, `"strict": false` in `packages/theme/tests/tsconfig.json`, fails the theme case.
- **The 400-line rule covers package sources too (2026-11-26).** The budget and the decision are
  `model-builders.md`'s "delivered shape"; this bullet is the gate's mechanics.
  `tests/workspace/file-size.test.ts` builds `SOURCE_FILES` from `appNames()` and `packageNames()`
  (`tests/workspace/helpers.ts`), each `listFiles('<app|package>/src')` filtered to `.ts`, so
  `packages/*/src/**/*.ts` sits under the same budget as `apps/*/src/**/*.ts` with no per-file
  allow-list. `packageNames()` is the mirror of `appNames()`, but `packages/typescript-config` ships
  no `src/`, so the gate walks a package only when `hasPath('packages/<name>/src')` — a tree guard,
  not an exception list. The 120-line entry rule stays app-only (`ENTRY_APPS`). Both halves are
  guarded independently: `APP_SOURCE_FILES` wraps the app walk in `nonEmpty(…, 'app source files')`,
  exactly as the package half does, so a filter or discovery edit that yields no app `.ts` file
  fails the suite at import, naming the collection, instead of passing on the package files;
  `the 400-line budget covers app sources and package sources` also asserts `SOURCE_FILES` holds an
  `apps/` path and a `packages/` path, and dropping the app spread from `SOURCE_FILES` with the
  guard intact reds it on `the 400-line budget covers no app source file`. Demonstrated 2026-12-02
  by mutating the app filter to `.endsWith('.tsx')` in a scratch copy: the pre-fix spec passed 110
  tests, the fixed one throws `the workspace tier found no app source files`.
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
- **The pyramid records a 1024-char URL ceiling for its note-heavy worst case (2026-11-30).** The
  case `RISK-app-pyr-20 records a serviceable URL ceiling for a note-heavy model` in
  `apps/test-pyramid/tests/unit/wire.test.ts` builds `modelWithLayers(MAX_LAYERS)` with a paragraph
  on every layer: measured **804** chars on Node v24.22.1, ceiling **1024** (220 margin), and the
  legacy base64url probe measured **9694**. A change to the pyramid's verbatim wire JSON or its
  notes must re-measure the comment, not bump the constant silently.
- **A gradient layer's alpha is set after the Gradient tab, not at boot (2026-12-01).** `#s=unicorn`
  boots pyramid layer 0 on a solid fill, so `apps/test-pyramid/tests/e2e/opacity.spec.ts`'s
  `a gradient layer keeps the alpha it is given` opens the picker as `Layer colour`, clicks the
  Gradient tab, and only then finds `Gradient colour` and `fill="url(#pyr-grad-0)"`. The alpha row
  writes `shape.opacity` in shared `onInput` (`packages/ui/src/fill-controls.ts`): a throwaway
  `!isGradient(shape)` guard on that write reds this case (expected `fill-opacity` `0.4`, received
  `1`) while the solid-layer cases stay green.
- **The preset-clone leak is proven against the fill captured after the first application
  (2026-12-01).** `apps/test-pyramid/tests/e2e/toolbar.spec.ts`'s
  `RISK-app-pyr-32 presets › reapplying a preset after an edit returns the shipped model` reads
  layer 0's `fill` right after `applyPreset(page, 'Empty')`, edits it to `#123456`, reapplies, and
  expects the captured value — never a palette hex, so the case fails on the shared-object leak, not
  on a colour change. The probe is `PRESETS[index].data` in the picker's `onPick`
  (`apps/test-pyramid/src/editor/toolbar.ts`); it reds as expected `#e63946`, received `#123456`.
  The probe declared the value as `ReturnType<typeof cloneModel>` so the import stays live under
  `noUnusedLocals`.
- **The pyramid's full-field wire round trip compares against the input model, not
  `parseModel(model)` (2026-12-01).** `apps/test-pyramid/tests/unit/wire.test.ts`'s
  `RISK-app-pyr-48 round-trips every field, including the optional layer fields` expects the decoded
  value to equal the model literal it encoded; running the expected value through `parseModel` would
  put both sides through `buildLayer`, so a dropped override would disappear from the expectation
  too. Dropping the `...shapeFillOverrides(fills)` spread reds it on
  `fillPattern`/`patternColor`/`patternScale`/`colorCustom`/`gradient*` while the round trips that
  assert no fill override stay green.
- **`gotoApp(page, { hash })` leaves the document when the target is already displayed (2026-12-01,
  fixed).** The app syncs its model to `#p=` with `replaceState`, so a spec that captures the hash
  it just produced and passes it back resolves to the same origin, pathname and search. Chromium
  would treat that identical URL — or a fragment-only change — as a same-document navigation, so
  `createGotoApp` goes to `about:blank` first when those three match, and every caller gets the boot
  it asked for. Before the fix the navigation was a no-op: a page-local marker survived and a
  `notes: ''` probe in `buildLayer` stayed green; with the fix the probe reds `A helper robot`.
  `apps/test-pyramid/tests/e2e/boot-url.spec.ts`'s restore case no longer needs its own
  `about:blank`.
- **The SLR `#p=` restore case proves a real boot with a page-local marker (2026-12-01).**
  `apps/shift-left-right/tests/e2e/boot-url.spec.ts`'s `restores a shared model from #p=` sets
  `__bootedBefore` before its second `gotoApp` and asserts it is gone after - the inverse of the
  pyramid's `__noReload`, where a surviving marker means the navigation was same-document. That
  marker is what rules out the no-op; the case's `toHaveText('Plan')` does not. A `parsePhase` probe
  returning `{ label: '' }` reds that assertion, so the decode path is failing-capable too.
- **A per-keystroke width repaint is proven from the painted `d`, not `layerWidth` (2026-12-01).**
  Layer 0's bounding box is governed by its wider bottom edge, so a single-digit top-edge change
  moves `path.layer-fill[data-layer-index="0"]`'s `d` while `layerWidth()`
  (`apps/test-pyramid/tests/e2e/helpers.ts`, the `visibleBox` bounding box) stays put. The case
  `the width field repaints for every keystroke, not only on commit` in
  `apps/test-pyramid/tests/e2e/toolbar.spec.ts` reads the `d` after the first digit and only uses
  `layerWidth` after Tab commits `40`; the probe `if (number.value.length < 2) return;` at the top
  of `width-field.ts`'s `input` listener reds it on the unchanged `d` while the whole-value
  `fill('40')` clamp case stays green. Playwright's `fill('')` on an `input[type=number]` takes the
  type-into path (focus, select-all, `Delete`), so it fires `input` but no `change`: with the boot
  top edge already `0`, the empty clear left the painted `d` and the Undo button untouched (measured
  2026-12-01), and the next `d` change came from the first digit.
- **A width drag's symmetry is observable only mid-drag, on the handle chrome (2026-12-01).**
  `apps/test-pyramid/tests/e2e/layers.spec.ts`'s
  `RISK-app-pyr-49 resizing › drags a width handle and resizes both sides about the centre` reads
  both `.width-handle[data-edge="0"]` `cx` values after `mouse.move` and before `mouse.up`:
  `onDragEnd` commits and the full render rebuilds both handles from the stored width, so a
  post-release read is green even when `selection.ts`'s `updateGeometryLive` moves only the right
  handle. Freezing the left handle there reds it at the mid-drag read (left `312`→`312`, right
  `312`→`393`, midpoint `312`→`352.5`, while the painted polygon stays symmetric).
- **A preset's selection clear is proven only from a live selection (2026-12-01).** The six
  generated preset cases in `apps/test-pyramid/tests/e2e/toolbar.spec.ts`'s
  `RISK-app-pyr-32 presets` describe boot with nothing selected, so their `.selection-outline`
  count-0 assertion passes whether or not the clear exists.
  `applying a preset clears the previous selection` selects layer 0 first, asserts the outline and
  the toolbar's two `input[data-width-edge]` fields, then applies the same five-layer
  `Better pyramid`, so index 0 stays in range and `selection.render`'s out-of-range guard
  (`apps/test-pyramid/src/editor/selection.ts`) cannot drop it; removing
  `context.selected = undefined` from the picker's `onPick` (`toolbar.ts`) reds it
  (`Expected: 0 / Received: 1` on the outline).
- **The SLR preset-clone case mirrors the pyramid's captured-fill proof (2026-12-01).**
  `apps/shift-left-right/tests/e2e/toolbar-presets.spec.ts`'s
  `reapplying a preset after an edit returns the shipped model` applies `Schematic`, selects curve
  0, captures `g[data-curve-index="0"] .curve-fill`'s `fill` (`#22c1d9` under the default `classic`
  style), edits it to `#123456` via `pickColor(page, 'Curve colour', '#123456')`, then reapplies and
  expects the captured value. The probe is `PRESETS[index].data` in `onPick`
  (`apps/shift-left-right/src/editor/toolbar.ts`), declared as `ReturnType<typeof cloneModel>` so
  the import stays live; it reds as expected `#22c1d9`, received `#123456`.
- **The site suite discovers its builders from the assembled landing page (2026-12-02).**
  `tests/site/site.spec.ts`'s `landingCards()` reads every `<a class="card" href="./<path>/">` and
  its `.go` action text from `dist/index.html`, and throws when the page yields no cards, so a
  missing build or a card-markup change reds rather than running zero cases; `CANVAS_SELECTOR` is
  the per-path canvas map, and the `builder coverage` case asserts set equality in both directions
  (a card with no entry fails naming the path, and a stale entry fails too). The looped
  landing/deep-link/preference cases call `builders()`, so a fourth app needs only its
  `CANVAS_SELECTOR` entry, never an edit to the cases.
- **The landing page's description and lede are pinned at the workspace tier (2026-12-03).**
  `tests/workspace/site-landing.test.ts` reads `site/index.html` (no browser, no assembled build),
  derives the builder names from the cards' `<h2>` text, and asserts the one
  `<meta name="description">` contains every name and drops the stale "Two WYSIWYG model builders"
  sentence. It also pins both count words — the description's "N WYSIWYG model builders" and the
  `.lede`'s "N small builders" — to `builderNames().length` via `countWord`/`countedWord`, so a
  fourth card that only adds its name reds both sentences until their numerals follow.
  `scripts/assemble-site.mjs:52` copies the page verbatim (`cp(... 'site/index.html' ...)`), so the
  source assertion is the assembled sentence too.
- **A write proof reads the stored record, not a state the markup default also produces
  (2026-12-02).** In `packages/ui/tests/e2e/export.spec.ts`, the case
  `restores a stored choice for an option id it does not know by name` seeds
  `optionValues.attribution = false`, checks the box, downloads, then asserts
  `localStorage['harness:png-export']` contains `"attribution":true` before reopening. The reopen
  alone would not prove the write: the box is checked by its markup
  (`packages/ui/tests/e2e/export.html`), so it also passes when nothing was stored. `show()` reads
  `storedOption(...) ?? input.defaultChecked` (`packages/ui/src/export-dialog.ts`), which is why the
  harness keeps a checked default (`#png-title`/`#png-legend`) beside the unchecked `#png-opt-out`
  shape: the pair is what pins the markup default rather than a literal fallback.
- **The scaffold templates carry a render-level unit test (2026-12-04, `RISK-pkg-tscfg-09`).**
  `packages/typescript-config/tests/unit/app-template.test.ts` reads every `.tmpl` under
  `scripts/template-builder` and applies the `create-builder.mjs` substitution map it carries itself
  (the script scaffolds on import, so it is never imported): no `__TOKEN__` survives the render,
  every raw token is in the known set, the rendered `tests/RISKS.md` declares six risks whose
  `-01..-05` rows name `REQ-app-<fixture>-01..05` and whose `-06` row names `REQ-07`, and every
  rendered `*.test.ts.tmpl`/`*.spec.ts.tmpl` carries no `REQ` marker. The source builds the marker
  from parts, because `verify:risks` scans `tests/**` for a contiguous `REQ` citation. The manual
  `zz-probe` still owns typecheck, lint and build of the linked app; the render test is what runs in
  the suite.
- **A ledger-title resolver compares the quoted title literally (2026-12-04).** Folding U+2019
  (right single quotation mark) to U+0027 reports a stale `**Tests**` bullet as a match; the
  runner's literal is the authority, so compare the codepoints, never a normalised form.
