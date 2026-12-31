# Tests

Index: `index.md`; rules: `process.md`, `model-builders.md`.

## Tiers and layout

- **Four tiers.** `apps|harness|packages|tools/*/tests/unit` is the component tier (Vitest,
  `tests/unit/**/*.test.ts`). `apps/*/tests/e2e`, `packages/{ui,svg}/tests/e2e` and
  `tools/e2e-support/tests/e2e` are the GUI tier (Playwright). `tests/site` is the assembled-site
  tier. `tests/workspace` holds the product-shape checks and `harness/conformance/tests` the
  harness-convention checks; the root Vitest project runs both from `verify:workspace`. Every app,
  harness member, package and tool carries `tests/REQUIREMENTS.md` and `tests/RISKS.md`; a missing
  one fails `verify:risks`.
- **A test belongs to the tier that owns the fact it asserts.** Delete the member the test
  exercises. If the test becomes meaningless, it was that member's; otherwise the fact spans members
  or lives at the root, so it is a workspace test. The board CLI suites live in
  `harness/board/tests/unit`.
- **The three package/tool GUI suites run in the aggregate.** Root `pnpm test` runs `@repo/ui`,
  `@repo/svg`, then `@repo/e2e-support` serially. Ui and svg serve themselves; `@repo/e2e-support`
  (in `tools/e2e-support`) is page-only. `verify` stays browser-free. All run
  `playwright test --shuffle`, so every package spec is order-independent.
- **The component factory runs a package suite across Playwright workers.**
  `defineComponentTestConfig` sets `fullyParallel: true`, so tests within one package spec file
  spread across workers. Each worker loads its own module instance and opens its own `beforeAll`
  page, so a module-level page holder is per worker and `#reset` runs before each test that worker
  runs; state a reset does not clear (the picker's recents) survives within one worker.
- **One requirements file per member: `tests/REQUIREMENTS.md`.** A root copy drifts, and
  `verify:risks` fails on a stray `<member>/REQUIREMENTS.md` or `<member>/RISKS.md`.
- **Boundary rule (owner).** Pure logic is a unit test. An e2e test that can be written as one is
  converted and deleted. A browser is only for what it uniquely proves: painting, pointer input,
  real storage, real blobs. Hooks in `src/` are `data-*` attributes.
- **`tests/unit/setup.ts` stays** in each app and calls `installCanvasStub()` from
  `@repo/app-test-config`. `@repo/svg`'s `textWidth` needs the null-context stub for its
  `length * 8` branch; the stub throws for any other element, so a module needing real DOM belongs
  in the GUI tier.
- **Playwright plumbing.** Each app is served by the build-then-serve command `createServeCommand()`
  builds. `gotoApp` gates first paint on `document.fonts.status === 'loaded'` plus painted paths.
  DPI is pinned to 1. Both suites `reuseContext` (per-test Firefox teardown reds on Windows), so
  seeding happens after boot plus reload and page spies install once.
- **`--shuffle` is a command-line flag, not a config key.** Playwright's `TestConfig` has no
  `shuffle` property. `@repo/harness-test-config` and `@repo/app-test-config` factories can pin
  `testMatch` but cannot switch shuffling on.

## IDs and ledgers

- **A requirement lives once, and ids are stable.** A package behaviour is cited by the app's doc on
  one line. A `REQUIREMENTS.md` holds requirements only. The coverage reviewer derives a `RISK` from
  each requirement, and tests cite the risk, never the requirement. Scheme: `REQ-NN` (root only),
  `REQ-app-<name>-NN`, `REQ-harness-<name>-NN`, `REQ-pkg-<name>-NN`, `REQ-tool-<name>-NN`, no gaps.
  The id grammar and required ledger groups live in `harness/gate/src/ids.ts` (`MARKER`) and
  `harness/gate/src/verify-risks-ledger.ts` (`GROUPS`). Retiring an id deletes its entry and tests.
  `pnpm verify:risks` checks declarations and citations (a cited `RISK` exists; every declared `REQ`
  is named by a risk's `Requirements` row; a `REQ` citation in a test is an error) but not that the
  cited id is the one the file proves. It reconciles each ledger's summary table and
  `Medium+ totals:` line with its sections (`checkRiskLedgerSummaries` in
  `harness/gate/src/verify-risks-summary.ts`, which reads the heading grammar exported from
  `harness/gate/src/verify-risks-ledger.ts`). A citation is not proof; read the spec. A bare
  `REQ-NN` always means the root file.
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
- **Escape `|` in a ledger cell.** `verify:risks` compares each field row's unescaped `|` count with
  its header and fails a mismatch. `a || b` lands as `a | | b`; escape both.
- **A `REQUIREMENTS.md` sentence is a claim the tree must satisfy.** `verify:risks` proves an id is
  declared and risked, never that the sentence is true. When code, spec, requirement and
  `agent_memory/` disagree, decide which artefact is wrong and record the call. Correct a stale
  sentence in its own change, never silently to green a gate.
- **A `tested` row proves one claim; a bundled `Failure` hides the rest.** `verify:risks` never
  parses a `**Tests**` bullet, so a row whose `Failure` or `Red if` folds several claims is green on
  the one its `Mutation` reds. Split a bundled row or mark it `partial`; every `tested` claim cites
  the case that reds it.
- **A split retires the bundled id when no test cites it.** Move the spec citations first, then
  delete the bundled row; the surviving clauses continue the ascending id sequence.
- **A coverage report states its ledger delta.** Every report and coverage-handoff resolution
  states, for each ledger read or written, the live risk count before -> after, flags growth, and
  gives one justification line per net-new risk id that completes the keep sentence in
  `.agents/skills/judging-risks/SKILL.md` section "The only reason to keep a risk"; the report block
  and the resolution field live in `.opencode/agents/test-coverage-reviewer.md` and
  `.agents/skills/kanban-markdown/SKILL.md` section Write.
- Coverage handoff records, the mechanical-edit list, the decision list and the dispatch rules are
  `agent_memory/process.md` § Coverage handoffs.

## Test design

- **A live-picker edit test that commits before asserting hides a live-path mutation.** The
  popover's close commits and re-renders the SVG from the updated model, masking a broken live
  patch; assert the live DOM while the popover is still open (`fills.spec.ts`,
  `a hatch tint repaints the def live, and the edge follows it`).
- **A test's observable is the failure's artifact.** For a non-deterministic subject, a gate on the
  outcome is the only valid guard. See `.agents/skills/judging-tests/SKILL.md` § "Assert the
  outcome, not the instruction".
- **A pattern style's default hatch satisfies a fill-reference assertion.** Draftsman paints every
  curve with its cycling hatch, so booting `#s=draftsman` and asserting `fill="url(#graph-pat-0)"`
  after a URL round trip stays green even when `fillPattern` is dropped (`fills.spec.ts`,
  `a hand-picked hatch travels in the URL`). Prove a fill override on a solid-fill style
  (`#s=classic`) and assert the chosen hatch's geometry too.
- **A static source gate asserts a module specifier, never the file text.** To prove a file reads a
  shared table, strip comments and read its `import … from '<spec>'` specifiers. A comment naming
  the table cannot satisfy it.
- **A gate that iterates a discovered collection asserts it non-empty.** Use
  `nonEmpty(collection, what)` from `harness/conformance/helpers.ts`; it throws
  `the workspace tier found no <what>`. A non-empty floor is not a truncation guard: compare to a
  committed expected list when a deletion would pass a bare count.
- **A member spec runs through the package filter, never the repo root.** The root Vitest project
  includes only `tests/workspace/**/*.test.ts` and `harness/conformance/tests/**/*.test.ts`, so a
  direct root `vitest run` path under a member exits 1 with `No test files found`. Use
  `pnpm --filter @repo/harness-board exec vitest run tests/unit/model.test.ts`.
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
- **`inline-editor.spec.ts`'s `openEditor` waits for `toBeFocused()`.** `open()` appends the input
  synchronously but defers focus and selection to `setTimeout(0)`; Playwright's `fill()` selects
  then inserts, so a selection reset landing between them appends instead of replacing.
- **The shared editor's blur commit masks a missing explicit commit.** Removing
  `editor.commitActive()` from `didDeferPressToEditor` still saves the open value; what reds is the
  second editor never opening, because `start()` is a no-op while one is active. Assert the second
  editor's count, not the first field's text.
- **A held modifier reaches the pointer events `page.mouse` sends.** `page.keyboard.down('Shift')`
  before `dragElement` or `mouseDrag` sets `shiftKey` on every drag event. Release with
  `page.keyboard.up('Shift')`; never synthesize `shiftKey` on a custom event.
- **Shared helpers live in `@repo/e2e-support`, one module per concern.** `createGotoApp` with
  storage seeding and the clipboard spy, the URL handshake, the picker contract, raw-pointer
  helpers, `expectEnginesAgree`, `applyPreset`/`presetPicker` and `describeShellFrame({ gotoApp })`
  are shared. `groupOf` (`src/match.ts`) reads a named capture group; `patched` (`src/patched.ts`,
  `structuredClone` + `Object.assign`) overlays a partial patch on a fixture. App specs import both
  rather than re-declaring them, and `patched` has no per-app copy; app helpers re-export what their
  specs use. Only this package has `"types": ["node"]`, because it reads files.
  `tests/workspace/contract/app-e2e-shell.test.ts` fails a builder that does not call
  `describeShellFrame`.
- **`describeStyleBaselines` is the one visual-baseline body.** It takes
  `{ gotoApp, canvas, styles }`, where `styles` is the app's registry (`STYLES`, `STYLE_MENU`
  order), and derives the title `style <id> in light and dark`. Snapshot names are
  `style-<id>-<theme>.png`, passed explicitly. No spec hand-types a style id list.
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
  Do not use `toHaveScreenshot`: it re-proves element stability in its own 5 s budget. The tolerance
  is `expect.toMatchSnapshot.maxDiffPixels`.
- **The change that moves pixels reseeds them (owner rule).** A ticket that alters rendering runs
  `npm run test:e2e:update` in the affected app in the same change, inspects the PNGs and lists them
  in the Result; the owner reviews the pixels in Git. If a PNG the ticket did not name moves, stop
  and file it.
- **The baseline-drift check ends in a file segment.** The invocation is
  `git status --short -- "apps/*/tests/e2e/__screenshots__/**"`; `verify-baseline-drift.ts` in
  `tools/baseline-drift` runs it as the `product-checks`-phase `verify:baselines` task. A wildcarded
  pathspec must end in `/*` or `/**`, and a broken pathspec prints nothing while exiting 0. Only a
  listed path proves a baseline moved. On a tree with another ticket's edits, the falsifier is the
  delta against the pre-reproduction list, not an empty output. A moved path another live ticket
  claims by exact repo-relative path in its `## Work` or `### Changed` is logged as ignored and
  excluded from the drift decision (`splitSiblingDrift` in
  `tools/baseline-drift/src/verify-baseline-drift.ts`); an unclaimed path still fails closed without
  `GATE_BASELINE_RESEED=1`.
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
  a member lost `src/`. A gate reads app files through `appFile()`.
- **The package list has one owner.** `packageNames()` in `harness/conformance/helpers.ts` returns
  the `packages/` list (directories carrying `package.json`), and
  `tests/workspace/contract/app-tsconfig.test.ts` reads it through the shared import. Its local
  `packageDirectories()` walk is the truncation guard: the
  `pins the expected package list to the packages/ tree` case compares raw directories with
  `EXPECTED_PACKAGE_NAMES`, catching a stray directory without `package.json` (which the shared
  reader omits) and a removed directory; a member that lost `package.json` is still in both lists
  and is caught by `finds every workspace package`. The tool list has the same single owner:
  `toolNames()` in the same helpers file is read as `TOOL_NAMES`, and `finds every tool: RISK-78`
  compares it with the committed `EXPECTED_TOOL_NAMES`; there is no local `toolDirectories()` walk.
- **The workspace conformance tier ties specs to registries and registries to PNGs.** The root
  Vitest project runs both `tests/workspace` (product-shape checks) and `harness/conformance`
  (harness-convention checks) from `pnpm verify:workspace` in `verify` beside `boundaries`. The root
  is not a workspace package, so `pnpm -r test` never reaches either suite. The conformance member
  locates the checkout root from its own module path (`harness/conformance/helpers.ts`), never
  `process.cwd()`, and its ledger uses the harness namespace (`REQ-harness-conformance-NN` /
  `RISK-harness-conformance-NN`). Gates read the tree, never import app code. `baselines.test.ts`
  owns the registry-to-PNG tie. `suites.test.ts` owns the spec-to-registry tie: every app spec
  imports `@repo/e2e-support` and calls `describeShellFrame(`, and any app with `visual.spec.ts`
  calls `describeStyleBaselines(` with a `styles:` argument covering `declaredStyleIds`. An empty
  registry fails rather than passing vacuously.
- **The canvas-pointer gate holds the shared editor chassis.**
  `tests/workspace/canvas-pointer.test.ts` (`RISK-71`) requires every app's `src/editor/pointer.ts`
  to import and call `createCanvasPointer` from `@repo/ui` and no app source to declare `EditorHost`
  or a local `EditorHandlers`/`EditableApp`; the scaffold's
  `tools/builder-scaffold/template-builder/src/editor/pointer.ts.tmpl` wires the kit with an empty
  candidate list while the inline paint-only view stays in `builder.ts`.
- **The 400-line rule covers app, package, harness and tool sources.**
  `harness/conformance/tests/file-size.test.ts` walks every `.ts` under `apps/*/src`,
  `packages/*/src`, `harness/*/src` and `tools/*/src`; each tier's list is `nonEmpty`.
- **The scaffold's specs live with the product owner.** The template and scaffolder specs are
  `tools/builder-scaffold/tests/unit/app-template.test.ts` and `builder-scaffold.test.ts`;
  `harness/scaffold` has its own unit tier for the generic template renderer, and the two-tier
  bundling contract is `harness/conformance/tests/tool-dist.test.ts`.
- **No repository command deletes a tracked source file.** Destructive calls are scoped to output
  directories (`assemble-site`'s `dist`, `build-font`'s `out`, tsdown's `dist/web`). Nothing runs
  `git checkout`, `git restore` or `git clean`; the single `child_process` use is a read-only `git`
  query.

## Test cost and process

- **E2E budget (owner): at most 2 minutes per app for the whole GUI tier.** Delete redundant specs,
  cut startup (one boot per page state), push assertions down to unit, and merge similar specs.
  Raising the worker count is not a lever. Firefox runs only `crossEngineSpecs` (default: the visual
  suite), and only for a reason about the engine: the visual suite, the pyramid's
  `downloads.spec.ts` and the graph's `export.spec.ts` are the app specs that opt in, because the
  download/export plumbing is the engine subject. Do not merge `fills`' remaining tests.
- **Test cost discipline (owner).** A test is a cost; "it passes here" is not a reason to keep it.
  Preference order is unit, then package component e2e, then app e2e. Run tests only when code
  changed, only the affected project while working, and one full regression per feature or plan.
- **`describe.concurrent` cases share one Vitest worker thread.** A synchronous call in a case or
  its subject (`execFileSync` in `readGitExact`, `harness/workspace-state/src/tree-state.ts:63`, or
  `spawnSync` in the CLI cases) blocks every sibling, so in-file concurrency cannot overlap it;
  timing gains need async work or per-file workers.
- **A concurrent case registers cleanup through its test context, not module-level
  `onTestFinished`.** `it('...', async (context) => context.onTestFinished(...))` binds cleanup to
  that case; vitest's module-level `onTestFinished` (the same for `onTestFailed`) reads the runner's
  single current-test pointer, so inside `describe.concurrent` it attaches the hook to a sibling or
  throws `Hook onTestFinished() can only be called inside a test`. The module-level hook is safe
  only in serial cases.
- **The `tree-state` specs split one file per describe group and copy a per-case repository.** The
  `harness/workspace-state/tests/unit/tree-state*.test.ts` files share `tree-fixture.ts`: each file
  runs in its own Vitest worker, which is what overlaps the synchronous readers, and each case gets
  its own `fs.cp` of a per-worker committed template rather than a fresh `git init`. Every
  independent case passes its `repository.root` explicitly to every reader and never changes cwd;
  only `tree-state-default-root.test.ts`, a serial file with no concurrent cases, calls `enter()`
  (`process.chdir`) on its own repository to prove the omitted-root contract, and the case's
  `context.onTestFinished` restores the cwd before removing it. `createRepository(context)`
  registers that hook before copying the template, so a failed copy removes the parent too.
- **A scoped test record can be closure evidence (owner rule).** A scoped `test` record counts when
  its selection logic is sound: it names the scope it proved, its selection predicate is tested and
  readable, and a full `test` record at the same `head` is the baseline. The baseline must differ
  from the scoped tree only on `scope.changed`; a path it cannot prove fails closed. `check-result`
  recomputes the selection from the ticket's declared `## Work` delta (`scopeChanged` computed in
  `check-result/collect.ts` from the ticket body, with whole-tree `changed` as fallback when the
  ticket file is absent or unreadable, `## Work` resolves no path, or no resolved Work path
  intersects `changed`), while claims, docs-only, drift and added-path checks stay whole-tree and
  the baseline tree comparison stays whole-tree. It blocks a scoped record whose scope does not
  cover the delta, whose baseline tree differs outside `scope.changed`, or that descends from no
  full baseline at the same `head`. A no-suite selection (`members: []`, `suites: []`) whose
  whole-tree changed set lies entirely in `scope.changed` spawned nothing and needs no full
  baseline; one with an unlisted changed path still needs a same-head green full `test` baseline
  covering the tree outside `scope.changed` and otherwise blocks `scope-no-baseline`. `check-result`
  still recomputes the selection and blocks when the current delta now selects a member or root
  suite (`scope-under-selects`) or cannot be mapped (`scope-unmappable`).
- **Load the value procedures before judging a test or a risk.**
  `.agents/skills/judging-tests/SKILL.md` (default delete; per case; a keep needs a named
  medium-plus failure and the cheapest guard that observes the outcome) and
  `.agents/skills/judging-risks/SKILL.md` (default retire; retirement needs an evidence clause;
  never retire a real medium-plus risk to close a gap) are the operative pair. Run the risk pass,
  then the test pass, then reconcile: a deleted test becomes a `gap` and a ticket, not a risk
  retirement.
- **Only a fail-then-pass on the same tree is a flake; a budget and a tooling artefact are not.** A
  test that fails and passes on the same tree is a flake. A timeout against real work is a budget
  defect: set a per-case budget, never a retry or a tier default. A piped `Select-Object` reporting
  exit 1 beside passing counts, or `gate:wait` reporting `PENDING` at its own timeout, is a tooling
  artefact.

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
  ways, so a fourth app needs only its `CANVAS_SELECTOR` entry. A builder's declared style ids come
  from `declaredStyleIds(path)` (shipped registry or scaffold `src/style.ts`); `builders()` throws
  naming the path when it declares none. The URL-style case uses one style that builder ships (its
  first non-default, or `classic` for a one-style scaffold). The stored-style carry case picks its
  style from a builder that ships a non-default style and expects the chosen style only on builders
  that ship it and the `classic` fallback on a builder that does not.
- **A write proof reads the stored record, not a state the markup default also produces.** Checking
  a box and reopening the dialog does not prove the write when the box is checked by its markup.
  Seed a differing value, act, then assert `localStorage` contains it.
