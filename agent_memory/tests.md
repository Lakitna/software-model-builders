# Tests

Index and rules: `model-builders.md`.

## Tiers and layout

- **Four tiers.** `packages|apps|tools/*/tests/unit` is the component tier (Vitest,
  `tests/unit/**/*.test.ts`). `apps/*/tests/e2e` plus `packages/{ui,svg,e2e-support}/tests/e2e` is
  the GUI tier (Playwright). `tests/site` is the assembled-site tier. `tests/workspace` is the
  workspace conformance tier. Every app, package and tool carries `tests/REQUIREMENTS.md` and
  `tests/RISKS.md`; a missing one fails `verify:risks`.
- **A test belongs to the tier that owns the fact it asserts.** Delete the member the test
  exercises. If the test becomes meaningless, it was that member's and lives in its tier; otherwise
  the fact spans members or lives at the root, so it is a workspace test. The board CLI suites live
  in `tools/board/tests/unit` for this reason.
- **The three package GUI suites run in the aggregate.** Root `pnpm test` runs `@repo/ui`,
  `@repo/svg`, then `@repo/e2e-support` serially. Ui and svg serve themselves; `@repo/e2e-support`
  is page-only. `verify` stays browser-free. All run `playwright test --shuffle`, so every package
  spec is order-independent.
- **One requirements file per member: `tests/REQUIREMENTS.md`.** A root copy drifts, and
  `verify:risks` fails on a stray `<member>/REQUIREMENTS.md` or `<member>/RISKS.md`.
- **Boundary rule (owner).** Pure logic is a unit test. An e2e test that can be written as one is
  converted and deleted. A browser is only for what it uniquely proves: painting, pointer input,
  real storage, real blobs. Hooks in `src/` are `data-*` attributes.
- **`tests/unit/setup.ts` stays** in each app, three lines: `installCanvasStub()` from
  `@repo/test-config`. `@repo/svg`'s `textWidth` needs the null-context stub for its `length * 8`
  branch; the stub throws for any other element, so a module needing real DOM belongs in the GUI
  tier.
- **Playwright plumbing.** Each app is served by the build-then-serve command `createServeCommand()`
  builds. `gotoApp` gates first paint on `document.fonts.status === 'loaded'` plus painted paths.
  DPI is pinned to 1. Both suites `reuseContext` (per-test Firefox teardown reds on Windows), so
  seeding happens after boot plus reload and page spies install once.
- **`--shuffle` is a command-line flag, not a config key.** Playwright's `TestConfig` has no
  `shuffle` property. `@repo/test-config` factories can pin `testMatch` but cannot switch shuffling
  on.

## IDs and ledgers

- **A requirement lives once, and ids are stable.** A package behaviour is cited by the app's doc on
  one line. A `REQUIREMENTS.md` holds requirements only. The coverage reviewer derives a `RISK` from
  each requirement, and tests cite the risk, never the requirement. Scheme: `REQ-NN` (root only),
  `REQ-app-<name>-NN`, `REQ-pkg-<name>-NN`, `REQ-tool-<name>-NN`, no gaps. Retiring an id deletes
  its entry and tests. `pnpm verify:risks` checks declarations and citations (a cited `RISK` exists;
  every declared `REQ` is named by a risk's `Requirements` row; a `REQ` citation in a test is an
  error) but not that the cited id is the one the file proves. It also reconciles each ledger's
  summary table and `Medium+ totals:` line with its sections (`checkRiskLedgerSummaries` in
  `tools/gate/src/verify-risks-summary.ts`, which reads the risk-heading grammar exported from
  `tools/gate/src/verify-risks-ledger.ts`). A citation is not proof; read the spec. A bare `REQ-NN`
  always means the root file.
- **A risk id is an independent sequence, never a rename.** The `Requirements` row is the only `REQ`
  to `RISK` mapping. Read the row.
- **`verify:risks` has no exemption list.** A requirement proven in another member's suite or by a
  gate still needs its risk. A test cites a `RISK`, never a `REQ`. A member with no
  `tests/REQUIREMENTS.md` or `tests/RISKS.md` is a problem, not a skip.
- **A ledger title resolves the runner, not the spec's literal text.** A `**Tests**` bullet quotes a
  runner title; a scan of a spec's own literals misses a generated or substituted title. Resolve
  `describeStyleBaselines`, `visual.spec.ts`'s preset loop, `describeShellFrame` and `describe.each`
  `%s` rows. Compare codepoints literally: folding U+2019 to U+0027 reports a stale title as a
  match. An unnamed test is the ledger's gap. Break a wrapped title before a word, never before the
  `>` of a `describe > test` path, because Markdown reads a line-initial `>` as a blockquote.
- **A file-level `RISK` citation does not name its cases.** The marker scan counts the spec once its
  text carries the id; the `**Tests**` bullets are the per-case record. A gap is the missing bullet,
  not a missing id.
- **Escape `|` in a ledger cell.** The gate enforces it: `verify:risks` compares each field row's
  unescaped `|` count with its header and fails a mismatch. `a || b` lands as `a | | b`; escape
  both.
- **A `REQUIREMENTS.md` sentence is a claim the tree must satisfy.** `verify:risks` proves an id is
  declared and risked, never that the sentence is true. When code, spec, requirement and
  `agent_memory/` disagree, decide which artefact is wrong and record the call. Correct a stale
  sentence in its own change, never silently to green a gate. An `EXPECTED RED` marker goes when the
  case turns green.
- **A `tested` row proves one claim; a bundled `Failure` hides the rest.** `verify:risks` never
  parses a `**Tests**` bullet, so a row whose `Failure` or `Red if` folds several claims is green on
  the one its `Mutation` reds. Split a bundled row or mark it `partial`; every `tested` claim cites
  the case that reds it.
- **A split retires the bundled id when no test cites it.** `RISK-pkg-builder-02` and `-03` keep
  their bundled rows only until their specs' citations move; `RISK-tool-board-01` had no test
  citation, so it was deleted and its clauses took `RISK-tool-board-10` to `-14`, continuing the
  ascending id sequence.
- **A ledger-owned handoff stays on its origin ticket.** On a ticket it delivers to `done`, the Code
  Reviewer settles mechanical, already-verified `**Tests**`, title and `Verified` edits itself (on
  an `owner-review` delivery that edit waits for the owner close, or opens a record) and never makes
  a ledger decision; every ledger decision belongs to the `test-coverage-reviewer` alone and is
  reached through a `coverage-handoff` record (the mechanical and decision lists:
  `agent_memory/model-builders.md` § Coverage handoffs). Open carry-forward (`blocking: none`)
  records whose origin ticket is `done` (closed) are resolved in the batched round-boundary dispatch
  (`agent_memory/model-builders.md` § Coverage handoffs); a carry-forward record on an
  `owner-review` ticket waits until the owner closes it, while a blocking record drains individually
  at a safe boundary.

## Test design

- **A test's observable is the failure's artifact.** For a non-deterministic subject, a gate on the
  outcome is the only valid guard. See `useful_tests.md` § "Assert the outcome, not the
  instruction".
- **A PRNG seed is a valid input sample; a prompt is not.** A PRNG is a deterministic function of
  its seed, so pinning the sample is a behaviour test. An LLM prompt has no such function, so a
  phrase assertion proves only the text.
- **A static source gate asserts a module specifier, never the file text.** To prove a file reads a
  shared table, strip comments and read its `import … from '<spec>'` specifiers. A comment naming
  the table cannot satisfy it.
- **A gate that iterates a discovered collection asserts it non-empty.** Use
  `nonEmpty(collection, what)` from `tests/workspace/helpers.ts`; it throws
  `the workspace tier found no <what>`. A non-empty floor is not a truncation guard: compare to a
  committed expected list when a deletion would pass a bare count.
- **A member spec runs through the package filter, never the repo root.** The root Vitest project
  includes only `tests/workspace/**/*.test.ts`, so a direct root `vitest run` path exits 1 with
  `No test files found`. Use
  `pnpm --filter @repo/tool-board exec vitest run tests/unit/model.test.ts`.
- **A throwaway proof is `*.probe.ts`.** Both runners collect by suffix (`*.spec.ts` for Playwright,
  `tests/unit/**/*.test.ts` for Vitest), so a probe is never collected. Rename it to `*.spec.ts` for
  the run and back in the same pass. A probe owes no baselines, so it may compare at
  `maxDiffPixels: 0`.
- **A Vitest probe runs from its own `tmp/` root.** Copy a source `.ts` and a `*.test.ts` beside it
  under `tmp/probe-<name>/`, then `pnpm exec vitest run --root tmp/probe-<name>`.
- **A gate probe copies the gate's target and configuration.** The runner never executes a gate, so
  copy the target and config to `./tmp/`, apply the `Mutation` to the copy, and run the gate. It
  must reject at the assertion the mutation breaks, not at setup or compile. A gate cited without a
  red probe is `suspect`.
- **A recursive read of `tests/e2e` must filter `Dirent.isFile()`.** A baseline folder is named
  after its spec (`__screenshots__/<engine>/visual.spec.ts/` is a directory), so
  `readdirSync(..., { recursive: true })` returns it and `readFileSync` throws `EISDIR`.

## E2E harness

- **A package e2e spec opens one page for the whole file.** The harness's `#reset` control rebuilds
  the fixture in `beforeEach`; its log line is the completion signal. A module-level `let page`
  trips `unicorn/no-top-level-assignment-in-function`; use a `shared` holder plus `harness()`.
- **`inline-editor.spec.ts`'s `openEditor` waits for `toBeFocused()`.** `createInlineTextEditor`'s
  `open()` appends the input synchronously but defers focus and selection to a `setTimeout(0)`.
  Playwright's `fill()` selects then inserts in a second step, so a selection reset landing between
  them appends instead of replacing.
- **The shared editor's blur commit masks a missing explicit commit.** The editor commits on blur,
  so removing `dependencies.inlineEdit.commitActive()` still saves the open value. What reds is the
  second editor never opening, because `start()` is a no-op while one is active. Assert the second
  editor's count, not the first field's text.
- **A held modifier reaches the pointer events `page.mouse` sends.** `page.keyboard.down('Shift')`
  before `dragElement` or `mouseDrag` sets `shiftKey` on every drag event. Release with
  `page.keyboard.up('Shift')`; never synthesize `shiftKey` on a custom event.
- **Shared helpers live in `@repo/e2e-support`, one module per concern.** `createGotoApp` with
  storage seeding and the clipboard spy, the URL handshake, the picker contract, the raw-pointer
  helpers, `expectEnginesAgree`, `applyPreset`/`presetPicker` and `describeShellFrame({ gotoApp })`
  are shared. `groupOf` (`src/match.ts`) reads a named capture group; `patched` (`src/patched.ts`,
  `structuredClone` + `Object.assign`) overlays a partial patch on a fixture. App specs import both
  rather than re-declaring them, and `patched` has no per-app copy. App helpers re-export what their
  specs use; do not fork them. Only this package has `"types": ["node"]`, because it reads files.
  `@repo/typescript-config` fails a builder that does not call `describeShellFrame`.
- **`describeStyleBaselines` is the one visual-baseline body.** It takes
  `{ gotoApp, canvas, styles }`, where `styles` is the app's registry (`STYLES` from `src/styles`,
  `STYLE_MENU` order), and derives the title `style <id> in light and dark`. Snapshot names are
  `style-<id>-<theme>.png`, passed explicitly, so a title change moves no baseline. No spec
  hand-types a style id list.
- **Every render-class and boot wait uses `RENDER_TIMEOUT_MS` (15 s).** A `toBeVisible()` to
  "element(s) not found" inside `gotoApp` or `waitForGraph` is a boot failure. A boot wait that
  expires through `createGotoApp` appends a `boot:` line. Compare the test's duration with the
  budget first: `boot: unreachable` means the renderer never answered the 1 s probe, and `frames`
  near zero means it serviced no animation frame in 250 ms. Both are load-induced, so the lever is
  the worker count, never the budget. `frames` around 15 with `fonts` still `loading` means the
  first-paint path is the subject. The value a wait accepts is the value it must return.
- **Export specs assert the exported blob, not `download`.** Firefox drops `download` while the app
  is correct. `captureDownloads` and `downloadTriggered` read the bytes back from the object URL,
  which `export.ts` keeps alive for 60 s. Read `click` off `HTMLElement.prototype`: on
  `HTMLAnchorElement.prototype` it is `undefined` and the wrapper threw on every export. The export
  triggers live inside the share disclosure (`#share-menu`), so click `#btn-share` first. "Exactly
  the size promised" asserts the PNG's `IHDR` width and height.
- **The URL is a debounce plus an async encode, so "the hash changed" is a window.** The shell
  mirrors `createUrlSync` onto `<html data-url-state>`; `gotoApp` waits for `current` and the hash
  helpers gate on it. A `waitForHashChange` guard case starts the wait before the action, because
  the action's `render()` schedules the write synchronously. The `isUrlCurrent` half starts its wait
  while `pending` with the page hash already changed. Hold `options.write()` open through
  `holdNextEncode`; wrapping `replaceState` proves nothing, because `write` does not await it.
- **`#reset` resets the DOM, not time.** `flashButton` restores the copy button on a 1200 ms
  `setTimeout` the reset cannot cancel, so chrome tests that end on `Copied!` or `Copy failed` leave
  timers that fire during the next test. `chrome.spec.ts`'s `afterEach` drains it by polling the
  copy button while the flash is live.
- **Headless Chromium reserves a `scrollbar-gutter`; Firefox does not.**
  `scrollbar-gutter: stable both-edges` insets Chromium's initial containing block 15 px per side
  while Firefox moves nothing. `layout.spec.ts` sets a file-level
  `test.use({ launchOptions: { args: [..., '--blink-settings=hideScrollbars=false'] } })` to restore
  the 15 px classic scrollbar. Playwright refuses `test.use({ launchOptions })` inside a `describe`.
- **"Element is not stable" in Firefox is usually the page, not the layout.** Sample the canvas box
  before changing the budget or worker count. If the box is constant, the page stopped servicing
  frames, and the lever is the capture mechanism.
- **A red suite is re-run before drawing a conclusion**, and a reflow or timing defect is the
  assumption until proven otherwise.

## Baselines

- **A baseline is only taken from a settled canvas.** `waitForSettled(page, selector)` awaits
  `document.fonts.ready`, then three still frames and `document.fonts.status === 'loaded'` on each.
  Every capture goes through `expectSettledScreenshot`. A canvas whose height follows content is not
  a fixed box: the shell writes `--font-ui` before painting, so the frame above reflows when the
  face lands. A real in-flight `FontFace` cannot isolate the status half; use a stubbed
  `document.fonts` whose `ready` is settled and `status` is `loading`.
- **A baseline is captured, not re-settled.** `expectSettledScreenshot` runs `waitForSettled`, then
  a plain page screenshot clipped to the element's document box, compared through `toMatchSnapshot`.
  Do not use `toHaveScreenshot` for a baseline: it re-proves element stability in its own 5 s
  budget. The tolerance is `expect.toMatchSnapshot.maxDiffPixels`.
- **The change that moves pixels reseeds them (owner rule).** A ticket that alters rendering runs
  `npm run test:e2e:update` in the affected app in the same change, inspects the PNGs and lists them
  in the Result; the owner reviews the pixels in Git. If a PNG the ticket did not name moves, stop
  and file it.
- **The baseline-drift check ends in a file segment.** The invocation is
  `git status --short -- "apps/*/tests/e2e/__screenshots__/**"`; `verify-baseline-drift.ts` runs it
  as a `checks` task. A wildcarded pathspec must end in `/*` or `/**`, and a broken pathspec prints
  nothing while exiting 0. Only a listed path proves a baseline moved. On a tree with another
  ticket's edits, the falsifier is the delta against the pre-reproduction list, not an empty output.
- **A low-contrast recolour is invisible to the snapshot matcher.** `toMatchSnapshot` compares
  through `maxDiffPixels` and a per-pixel `threshold` (0.2), so a hue shift can change thousands of
  pixels and score zero diffs. Reseed by deleting the baseline file so the harness writes its
  actual. Stop a `tsdown -w` watcher before reseeding.

## Workspace gates

- **A gate over `apps/*` must know the two app shapes.** A shipped builder carries the full registry
  (`src/styles/index.ts`, every `STYLE_MENU` id) and an entry module (`src/editor.ts`). A scaffold
  carries one `classic` seed in `src/style.ts`. Assert the full shape only for registry apps and the
  subset (the ids it ships, in house order) for a scaffold. `declaredStyleIds(app)` speaks both.
  `file-size.test.ts` weighs the 120-line entry only for apps with an entry import.
- **An app is an `apps/` directory with `package.json`.** `appNames()` keeps only those, so a stray
  directory is not an app, and it throws `the workspace tier found apps with no src/: <names>` when
  a member lost `src/`. A gate reads app files through `appFile()`, which names the app and path
  instead of `ENOENT`.
- **The workspace conformance tier ties specs to registries and registries to PNGs.**
  `tests/workspace` runs by `pnpm verify:workspace` in `verify` beside `boundaries`. The root is not
  a workspace package, so `pnpm -r test` never reaches it. The gates read the tree, never import app
  code. `baselines.test.ts` owns the registry-to-PNG tie. `suites.test.ts` owns the spec-to-registry
  tie: every app spec imports `@repo/e2e-support` and calls `describeShellFrame(`, and any app with
  `visual.spec.ts` calls `describeStyleBaselines(` with a `styles:` argument covering
  `declaredStyleIds`. An empty registry fails rather than passing vacuously.
- **The canvas-pointer gate holds the shared editor chassis.**
  `tests/workspace/canvas-pointer.test.ts` (`RISK-71`) requires every app's `src/editor/pointer.ts`
  to import and call `createCanvasPointer` from `@repo/ui` and no app source to declare `EditorHost`
  or a local `EditorHandlers`/`EditableApp`; the scaffold's `src/editor/pointer.ts.tmpl` wires the
  kit with an empty candidate list while the inline paint-only view stays in `builder.ts`.
- **The 400-line rule covers package and tool sources.** `file-size.test.ts` walks every `.ts` under
  `apps/*/src`, `packages/*/src` and `tools/*/src`. Each tier's list is `nonEmpty`.
- **No repository command deletes a tracked source file.** Destructive calls are scoped to output
  directories (`assemble-site`'s `dist`, `build-font`'s `out`, tsdown's `dist/web`). Nothing runs
  `git checkout`, `git restore` or `git clean`; the single `child_process` use is a read-only `git`
  query.
- **A manual checklist item is either a test or a `subjective` judgement.** The definition is
  `model-builders.md` §"A `subjective` item is a falsifiable claim". An item that is neither is
  Blocking.

## Test cost and process

- **E2E budget (owner): at most 2 minutes per app for the whole GUI tier.** Delete redundant specs,
  cut startup (one boot per page state), push assertions down to unit, and merge similar specs.
  Raising the worker count is not a lever. Firefox runs only `crossEngineSpecs` (default: the visual
  suite), and only for a reason about the engine. Do not merge `fills`' remaining tests.
- **Test cost discipline (owner).** A test is a cost; "it passes here" is not a reason to keep it.
  Preference order is unit, then package component e2e, then app e2e. Run tests only when code
  changed, only the affected project while working, and one full regression per feature or plan.
- **A scoped test record can be closure evidence (owner rule).** A scoped `test` record counts when
  its selection logic is sound: it names the scope it proved, its selection predicate is tested and
  readable, and a full `test` record at the same `head` is the baseline. The baseline must differ
  from the scoped tree only on `scope.changed`; a path it cannot prove fails closed.
  `pnpm check-result` blocks a scoped record whose scope does not cover the delta, whose baseline
  tree differs outside `scope.changed`, or that descends from no full baseline at the same `head`.
- **Load the value procedures before judging a test or a risk.** `useful_tests.md` (default delete;
  per case; a keep needs a named medium-plus failure and the cheapest guard that observes the
  outcome) and `useful_risks.md` (default retire; retirement needs an evidence clause; never retire
  a real medium-plus risk to close a gap) are the operative pair. Run the risk pass, then the test
  pass, then reconcile: a deleted test becomes a `gap` and a ticket, not a risk retirement.

## App specifics

- **A gradient layer's alpha is set after the Gradient tab.** `#s=unicorn` boots pyramid layer 0 on
  a solid fill, so open the picker as `Layer colour`, click the Gradient tab, then find
  `Gradient colour`. The alpha row writes `shape.opacity` in `onInput`, including for a gradient; a
  guard that skips it must red.
- **A preset-clone case captures the fill after the first application, never a palette hex.** Read
  layer 0's `fill` after `applyPreset(page, 'Empty')`, edit it, reapply and expect the captured
  value. The probe is `PRESETS[index].data` in `onPick`, typed `ReturnType<typeof cloneModel>` so
  the import stays live; it reds on the shared-object leak.
- **`gotoApp(page, { hash })` leaves the document when the target is already displayed.** The app
  syncs its model with `replaceState`, so passing back the hash it just produced resolves to the
  same URL. Chromium treats that, or a fragment-only change, as same-document navigation, so
  `createGotoApp` goes to `about:blank` first when origin, pathname and search match. A page-local
  marker proves the boot, not `toHaveText`.
- **The site suite discovers its builders from the assembled landing page.** `landingCards()` reads
  every `<a class="card" href="./<path>/">` from `dist/index.html` and throws when the page yields
  no cards. `CANVAS_SELECTOR` is the per-path canvas map; builder coverage asserts set equality both
  ways, so a fourth app needs only its `CANVAS_SELECTOR` entry.
- **A write proof reads the stored record, not a state the markup default also produces.** Checking
  a box and reopening the dialog does not prove the write when the box is checked by its markup.
  Seed a differing value, act, then assert `localStorage` contains it.
