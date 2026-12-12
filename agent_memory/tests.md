# Tests

Index and rules: `model-builders.md`.

- **Four tiers.** `packages/*/tests/unit`, `apps/*/tests/unit` and `tools/*/tests/unit` are the
  component tier (vitest, `node`, `include: ['tests/unit/**/*.test.ts']`); `apps/*/tests/e2e` +
  `packages/{ui,svg,e2e-support}/tests/e2e` are the GUI tier (Playwright); `tests/site` is the
  assembled-site tier; `tests/workspace` is the workspace conformance tier. Every app, package and
  tool carries `tests/REQUIREMENTS.md` and `tests/RISKS.md`; a missing document fails
  `verify:risks`, and "no test tier" is a recorded decision rather than a gap.
- **A test belongs to the tier that owns the fact it asserts.** Delete the member the test
  exercises: if the test is then meaningless it was that member's own test and lives in the member's
  tier (`tests/unit`, `tests/e2e`, `tools/<tool>/tests/unit`); if it stays meaningful the fact spans
  members or lives at the root, so it is a workspace-conformance test in `tests/workspace`. The
  board CLI suites are the worked example: they were meaningful only because `tools/board` exists,
  so they belong to `tools/board/tests/unit`, not `tests/workspace` — the directory layout records
  where a suite landed, never the rule.
- **The three package GUI suites are in the aggregate run.** Root `pnpm test` calls
  `pnpm test:packages`, which runs `@repo/ui`'s, then `@repo/svg`'s, then `@repo/e2e-support`'s
  `test:e2e` serially — one browser suite at a time. Ui and svg each serve themselves (`build:e2e` →
  `dist/e2e` in their own `webServer`), so the root chain prepares nothing; `@repo/e2e-support` is
  the page-only shape (`webServer: false` in `packages/e2e-support/playwright.config.ts`), so it
  builds and serves nothing and runs on `about:blank`. `verify` stays browser-free: no e2e step
  belongs there. All three run `playwright test --shuffle` like the app and site tiers, so every
  package spec must be order-independent for a stated reason, not "by construction".
- **One requirements file per app/package: `tests/REQUIREMENTS.md`.** No second copy at the app root
  — the gate reads only the `tests/` file, so a root copy silently drifts;
  `tools/gate/src/verify-risks.ts` **fails on a stray `<member>/REQUIREMENTS.md`** rather than
  ignoring it, and on a stray `<member>/RISKS.md` for the same reason. Do not add a test tier to a
  package whose ids are only proven by the apps.
- **A requirement lives once, and ids are stable.** A package-owned behaviour is _cited_ by the
  app's doc on one line (`REQ-pkg-ui-10`); a `REQUIREMENTS.md` holds requirements only. Requirements
  are declared once: the coverage reviewer derives a `RISK-…` from each, and the tests that prove it
  cite that risk — never the requirement. Scheme: `REQ-NN` (root file only), `REQ-app-<name>-NN`,
  `REQ-pkg-<name>-NN`, `REQ-tool-<name>-NN` (`<name>` = the tag in the doc's H1, dashes allowed — a
  scaffolded app is named after its directory), numbered without gaps; retiring an id deletes its
  entry and its tests. Risk ids mirror the shapes under `RISK` and are an independent sequence
  (`RISK-…` bullet below). `pnpm verify:risks` checks the chain — a cited `RISK` id exists, a
  declared `REQ` is named by a risk's `Requirements` row, and a `REQ` citation in a test is an error
  — but **not that the cited id is the one the file proves**: a valid id from another tier, or the
  wrong id in the same member, passes the gate. So a test file's header and `describe` naming its
  own member's risk is a review obligation, not a gate, and a citation is not proof: read the named
  spec. The citation mapping is a `MARKER` match over the whole text of every `.ts` below a member's
  `tests/`, of every `tools/<tool>/tests` spec, and of the root `tests/site` and `tests/workspace`
  tiers — excluding exactly `tools/gate/tests/unit/verify-risks.test.ts`, which deliberately holds
  `REQ` fixture strings: any contiguous id anywhere in the file is cited — module docblock,
  `describe`/`it` name or a string alike, which is why a fixture that must name a `REQ` builds the
  token from parts — while a shorthand (`RISK-app-<name>-02 / -03`) cites only the id before the
  slash. A bare `REQ-NN` always means the root file's requirement wherever it is written; a member's
  own ids are spelled out, so a doc writing `REQ-04` for its own `REQ-pkg-<name>-04` cites Keyboard
  by mistake.
- **A risk id is an independent sequence, never a rename of a requirement id (2026-12-03).** The
  ledger's scheme is owned by `.opencode/agents/test-coverage-reviewer.md` §Risk ledger, and its
  `Requirements` row is the _only_ `REQ` → `RISK` mapping. Do not infer `RISK-pkg-buildcfg-04` from
  `REQ-pkg-buildcfg-04`: the committed ledger has `RISK-pkg-buildcfg-04` naming
  `REQ-pkg-buildcfg-07`, `RISK-pkg-e2e-05` naming `REQ-pkg-e2e-02`, and `RISK-pkg-e2e-10` naming
  `REQ-pkg-e2e-06`. Read the row; a ticket that assumes the suffixes align is stale on arrival.
- **A ledger-title resolver resolves the runner, not the spec's literal text (2026-12-04).** A
  `**Tests**` bullet quotes a runner title; a scan of a spec's own `describe`/`it`/`test` literals
  reports correct bullets as misses when the title is generated or substituted. Resolve the shared
  suite generators — `describeStyleBaselines` (`packages/e2e-support/src/visual-suites.ts`),
  `visual.spec.ts`'s preset loop and `describeShellFrame`
  (`packages/e2e-support/src/shell-suites.ts`) — the data-table object keys
  (`apps/test-pyramid/tests/unit/model.test.ts:199-200`) and `describe.each` `%s` rows
  (`apps/test-pyramid/tests/unit/styles.test.ts:43-45`), or treat a `${…}`/`%s` as a substituted
  value. Compare codepoints literally: folding U+2019 to U+0027 reports a stale title as a match. A
  rename leaves the quoted title stale, so refreshing the ledger after a `REQ`→`RISK` migration is
  its own pass, and a citing test maps through the risk whose `**Tests**` bullet names it — not
  through the `Requirements` row. An unnamed test is the ledger's gap: only the coverage reviewer's
  ledger write adds a `**Tests**` bullet (`.opencode/agents/test-coverage-reviewer.md` §Run), so a
  citing ticket waits for that `all` pass. **A wrapped title must not break immediately before the
  `>` of a `describe > test` path:** Markdown reads the line-initial `>` as a blockquote, and
  Prettier preserves it while `format:check` stays green. Break before an ordinary word, or keep the
  title on one line; a break followed by a blank line makes the bullet titleless to a parser that
  ends a bullet at a blank line.
- **A file-level `RISK` citation does not ledger-name its individual cases (2026-12-05).** The
  MARKER scan counts a spec as citing a risk once its text carries the id — a module docblock or a
  `describe` title suffices — but the ledger's `**Tests**` bullets are the per-case record. A
  reverse-pass ticket may therefore list green cases in a spec that already cites risk ids; the gap
  is the missing bullet, not a missing id, and a ticket that says "the spec carries no `RISK` id" is
  wrong about the file even when it is right about the cases.
- **A literal `|` in a ledger table cell must be escaped `\|` (2026-12-04).** Prettier neither
  escapes nor rejects it, so `format:check` stays green while the cell splits and every later column
  shifts; in `packages/ui/tests/RISKS.md` the `Failure`, `Red if` and `Mutation` rows of
  `RISK-pkg-ui-12` carried an unescaped `|` inside a backtick span. GFM consumes `\|` before inline
  parsing, so the span still renders one `|`. A split row also hides how many pipes its cell held —
  `a || b` lands in the raw row as `a |     | b` — so reconstruct the content from the raw
  separators and escape every one: `\|\|` is a logical OR, and escaping one of two silently changes
  the value. As of 2026-12-06 `verify:risks` enforces it: `collectRiskedRequirements()` compares
  each field row's unescaped-`|` count with its table header's and fails a mismatch naming the
  document, the risk id and the line, so a split `Mutation`/`Red if` row no longer passes the gate.
  The same boundary-aware split (`splitCells()`, on which `unescapedPipes()` is built) reads the
  `Requirements` value, so an escaped `\|` stays content and every `REQ` marker after it is still
  counted into the risk's row.
- **A `tests/REQUIREMENTS.md` sentence is a claim the tree must satisfy, so a false one is debt
  equal to an untested requirement (2026-12-01).** `verify:risks` proves an id is declared and (for
  a `REQ`) named by a risk, never that the sentence is true: a requirement whose cited spec proves a
  narrower claim, or whose sentence the code contradicts, passes the gate. When they disagree,
  decide which artefact is wrong — code, spec, requirement or `agent_memory/` — and record the call;
  the sentence is not automatically the winner, and a lone sentence contradicted by the code, a
  comment and a test loses. Correcting a stale sentence is a change like any other, never a silent
  edit to make a gate green. The same holds for an `EXPECTED RED` marker in a test: the change that
  makes the case green removes the marker, so a green case never keeps one.
- **`verify:risks` has no exemption list.** A declared `REQ` must be named by a risk's
  `Requirements` row across the whole tree, so a requirement proven in another member's suite or by
  a gate needs its risk, not an allow-list entry; the `Requirements` row is the only `REQ` → `RISK`
  mapping and the `**Tests**` bullets are not parsed for coverage. A test cites a `RISK` and never a
  `REQ`: a `REQ` marker anywhere the citation scan reaches is an error (`scanCitations()` in
  `tools/gate/src/verify-risks.ts`). The citation half reads every member's `tests/`, every
  `tools/<tool>/tests` spec, and the root `tests/site` and `tests/workspace` tiers, excluding
  exactly `tools/gate/tests/unit/verify-risks.test.ts` because it deliberately holds `REQ` fixture
  strings. An app, package or tool with no `tests/REQUIREMENTS.md` or no `tests/RISKS.md` is a
  problem naming that document, not a skip; every member's `tests/` is both a citation surface and
  the home of its required ledgers.
- **A `tested` row proves one claim, and a bundled `Failure` hides the rest (2026-12-09).** Because
  `verify:risks` never parses a `**Tests**` bullet (`tools/gate/src/verify-risks.ts:10`), a row
  whose `Failure`/`Red if` folds several claims together is green on the one claim its `Mutation`
  reds, and a `tested` row with no cited test is green too. `RISK-pkg-workspace-state-01` shipped
  that way in the tools move — six exports, digest width, `null`, POSIX keys and a throw in one row,
  with only `treePathDrift → []` proved — and was split. The audit splits a bundled row or marks it
  `partial`; it never settles a multi-claim `Failure` as `tested` on one `Mutation`, and every
  `tested` claim cites the case that reds it. A `tested` row with no `**Tests**` bullet is a
  finding, not tested.
- **App-shell requirements live at the repo root** (`REQ-01 … REQ-09`: theme, style menu,
  toolbar/history, keyboard, sharing, export dialogs, chrome accessibility, canvas sizing,
  baselines) because every app inherits them from `app-shell.html`; a spec proving the shell uses
  the plain id.
- **Boundary rule (owner's, standing):** pure logic is a **unit** test, and an e2e test that can be
  expressed as one is converted and deleted. A browser is only for what a browser uniquely proves:
  painting, pointer input, real storage, real blobs. Hooks in `src/` are `data-*` attributes.
- **A clamp case must start outside the bound, not merely report inside it (2026-12-04).** A case
  asserting only `box.x + box.width <= bounds.width - inset` stays green with the clamp removed when
  its input already fits; `apps/test-automation-mindsets/tests/unit/marker-layout.test.ts`'s
  `measureMarker > clamps the plate inside the SVG at the bottom edge, not the plot` places a 64 px
  plate at the plot's bottom (`y: 1` → 636 px) in a 660-high sheet so the unclamped bottom is 668,
  past the 656 limit, then asserts `box.y` equals `bounds.height - box.height - 4` and the plate's
  centre moved up from 636. Removing `clampBox` from `measureMarker` reds it at `668 ≤ 656`.
- **A PRNG or wave-constant edit is pinned by a sample, not by determinism (2026-12-11).**
  `packages/svg/tests/unit/noise.test.ts`'s `mulberry32 > pins the first sample for seed 1`
  (`mulberry32(1)()` → `0.6270739405881613`) and
  `RISK-pkg-svg-07 smoothNoise > pins the value at t = 1 for seed 99` (`smoothNoise(99)(1)` ≈
  `-0.3869709494884674`, `toBeCloseTo(…, 12)`) pin the stream: the increment change
  (`packages/svg/src/noise.ts` `0x6d_2b_79_f5`) reds both pins, while a wave `f` base change reds
  only the `smoothNoise` pin, because `mulberry32` does not read the wave constants. The
  determinism, seed-difference and range cases all stay green under either edit.
- **A fixed-value test needs an input that differs in the term it guards (2026-12-04).**
  `apps/test-automation-mindsets/tests/unit/render.test.ts`'s
  `layoutSheet > is a fixed drawing: a six-region model does not widen the sheet` prepends
  `SIXTH_MINDSET`, so a width reading `model.regions.length` is observable; the Full/Simplified case
  alone stays green under that mutation because both carry five regions. Adding
  `+ model.regions.length` to `layoutSheet`'s width reds only the new case (`1211 ≠ 1210`), while
  the first region's boundary x reds both.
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
- **A scoped test record can be closure evidence (owner, 2026-12-11).** A `test` record that proved
  a changed scope counts as the ticket's evidence when it convinces the reviewer that the logic for
  which tests are run is sound: the record names the scope it proved, its selection predicate is
  tested and readable, and a full `test` record is the baseline for the tree the scoped run descends
  from. The baseline must prove the same `head` and differ from the scoped tree only on paths in the
  scoped `scope.changed`; a path it cannot prove fails closed. Where the selection cannot be shown
  sound, the plan-boundary full regression is still required. The gate that writes the scope is
  `gate-a-changed-scope-6f0f6c9dcf` (chunk 1/2); the closure check is
  `chunk-22-gate-a-scop-f294789c04` (chunk 2/2), where `pnpm check-result` blocks a scoped record
  whose scope does not cover the delta, whose baseline tree differs outside `scope.changed`, or that
  descends from no full baseline at the same `head`; a malformed `scope` blocks rather than reading
  as full.
- **Load the value procedures before judging a test or a risk (2026-12-09).** `useful_tests.md`
  (default delete; per-case; a keep needs a named medium+ failure and the cheapest guard) and
  `useful_risks.md` (default retire; retirement needs an evidence clause; never retire a real
  medium+ risk to close a gap) are the operative pair. Run the risk pass, then the test pass, then
  reconcile: a deleted test becomes a `gap` and a ticket, not a risk retirement. The audit files
  tickets; the orchestrator dispatches, never the audit.
- **A throwaway proof is `*.probe.ts` (2026-11-16).** Both runners collect by suffix — `*.spec.ts`
  for Playwright (pinned as `testMatch` in `@repo/test-config`'s two factories and the root
  `playwright.config.ts`, so it no longer rests on a Playwright default) — and
  `tests/unit/**/*.test.ts` for Vitest — so a probe file is never collected: a forgotten probe is
  inert rather than a red suite. To run one, rename it to `*.spec.ts` for the run and rename it back
  in the same pass. A probe owes no committed baselines, so it may compare at `maxDiffPixels: 0`. It
  is a naming rule, not a clean-tree gate — nothing here reads `git status`.
- **A Vitest probe runs from its own `tmp/` root (2026-12-11).** A copy pair under
  `tmp/probe-<name>/` — a source `.ts` beside a `*.test.ts` spec importing it by relative path —
  runs with `pnpm exec vitest run --root tmp/probe-<name>`: with no config under that root Vitest's
  default include collects the spec, and a workspace package such as `@repo/styles` still resolves
  through the repo-root `node_modules`. Used to prove `RISK-pkg-builder-06` (replace
  `decodeHashPayload`'s legacy fallback with `return undefined`) and `-07` (return `undefined` from
  `readShapeFillFields`) red their cited cases without touching a tracked file.
- **A gate probe copies the gate's target and configuration, and the gate must reject the mutation
  (2026-12-12).** The runner never executes a gate, so the `*.probe.ts` pair above does not carry
  it: copy the gate's target and configuration to `./tmp/`, apply the `Mutation` to the copy, and
  run the gate — it must reject it, red at the assertion the mutation is meant to break, not at
  setup or compile. A gate cited without a red probe against its own target is a `suspect`, not
  evidence. The worked example is `agent_memory/build.md`'s `verify:dist` re-probe.
- **A recursive read of `tests/e2e` must filter `Dirent.isFile()` (2026-12-10).** A baseline folder
  is named after the spec that owns it — `__screenshots__/<engine>/visual.spec.ts/` is a
  **directory** whose name ends in `.spec.ts` — so
  `readdirSync(dir, { recursive: true, encoding: 'utf8' })` returns it beside the real files and
  `readFileSync` throws `EISDIR`. Use `{ recursive: true, withFileTypes: true }` and keep
  `entry.isFile()` (or `statSync().isFile()`) before reading; `project-coverage.test.ts`'s
  `testDeclaringFiles` does this to scan every `tests/e2e` file's text for a Playwright `test(`, so
  a spec renamed off `*.spec.ts` reds the suffix case.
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
  hides. `apps/test-pyramid/tests/e2e/export.spec.ts`'s
  `RISK-app-pyr-62 PNG dialog > releases the preview blob when the dialog closes` therefore waits
  for the preview with `RENDER_TIMEOUT_MS` and polls the revoke spy rather than reading it once
  after `toBeHidden()`, and its SVG sibling does the same; the removed attribute is the one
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
  package with `"types": ["node"]`, because it reads files. It also owns `applyPreset` /
  `presetPicker` (by the picker's accessible name) and `describeShellFrame({ gotoApp })` — the one
  shell suite every builder registers; `@repo/typescript-config` has a gate that fails if an app is
  missing that call.
- **`tests/unit/setup.ts` must stay** in each app (never per-test), but it is three lines:
  `installCanvasStub()` from `@repo/test-config`. `@repo/svg`'s `textWidth` needs the null-context
  stub to take its `length * 8` branch, keeping geometry assertions exact; the stub throws for any
  other element, so a module needing real DOM belongs in the GUI tier. `packages/ui` and
  `packages/theme` stub their own globals per test (`theme` is the template).
- **Playwright plumbing:** each app is served by the build-then-serve command `createServeCommand()`
  builds (an app's `npm run build && node "<abs>/tools/build/dist/serve.js" dist/web <port>`);
  `gotoApp` gates the first paint on `document.fonts.status === 'loaded'` plus painted paths; DPI is
  pinned to 1, so it stays in step with the 1x baselines; both suites `reuseContext` (per-test
  Firefox teardown is what reds a run on Windows), which is why seeding happens after boot + reload
  and page spies install once.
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
  **Every app reads the bytes.** The pyramid's `downloads.spec.ts` is in its `crossEngineSpecs`
  because a spec that no longer waits on `download` is engine-safe. Its `export.spec.ts` checks the
  PNG dialog's rendered size hint against the file's `IHDR` width **and height** through the shared
  `parseSizeHint`/`pngSize` (`packages/e2e-support/src/png.ts`); every app's "exactly the size …
  promised" case asserts both, not the width alone, and `test-automation-mindsets`'s
  `export-details.spec.ts` uses the same pair.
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
- **A `waitForHashChange` guard case starts the wait before the action (2026-12-05).** Starting it
  after the action only exercises the `pending` gate, because the action's `render()` schedules the
  write synchronously. `apps/test-pyramid/tests/e2e/boot-url.spec.ts`'s
  `waits for the action write when started before it` starts the helper while the page is `current`
  with the old hash, then applies the preset; it reds at `expect(next).not.toBe(before)` when
  `hash === previous` is dropped from `waitForHashChange` (`packages/e2e-support/src/hash.ts:94`),
  while `restores a shared model from #p= exactly` stays green under the same mutation.
- **The `isUrlCurrent` half starts its wait while `pending` with the page hash already changed
  (2026-12-07).** `waits for a pending write before returning an already-changed hash` in the same
  spec lands one write, holds the next write's encode open with `holdNextEncode`
  (`@repo/e2e-support`; the same lever as the `gotoApp` proof below), asserts
  `data-url-state=pending`, then calls `waitForHashChange(page, boot)` where `boot` predates the
  landed hash. Forcing `isUrlCurrent` to return `true` reds it at `expect(next).not.toBe(landed)`
  with the landed hash, while the covered-half case stays green; together the two cases exercise
  both guards.
- **A `gotoApp` URL-wait proof delays the encode, not `replaceState` (2026-12-01).**
  `hash-state.ts`'s `write` calls `history.replaceState` without awaiting it, so wrapping
  `replaceState` still lets `write` resolve and `url-sync` report `current` before the hash moves.
  Hold `options.write()` open instead: the first `Response.prototype.arrayBuffer` call in
  `encodeHashPayload`'s `CompressionStream` is the honest lever, and the assertion reads
  `data-url-state` right after `gotoApp`. Both proofs install the hold through the shared
  `holdNextEncode(page, { delayMs, when })` (`@repo/e2e-support`), never their own copy of the
  `Response.arrayBuffer` override; the helper itself is proven page-only by
  `packages/e2e-support/tests/e2e/encode-hold.spec.ts` (`RISK-pkg-e2e-12`). Proven by
  `apps/shift-left-right/tests/e2e/boot-url.spec.ts`'s
  `RISK-pkg-e2e-02 returns only once the URL is current`.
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
  `expectSettledScreenshot` (next bullet), which owns the pair; the only direct calls are the
  failing-capable proofs in `packages/e2e-support/tests/e2e/settle.spec.ts` (REQ-pkg-e2e-09), which
  run on the page-only suite's `about:blank` document and boot no app. The animation case appends a
  test-owned `#settle-harness`, animates its height from 100px to 200px over ~300 ms and asserts the
  final box — a fonts-only wait reads an intermediate height. Neither case captures anything, and
  each removes its harness in `finally`, so no baseline sees either. A canvas whose height follows
  its content is **not** a fixed box: a style supplies the chrome font as `--font-ui`, the shell
  writes it onto the root _before_ painting, so the page frame above the canvas reflows when that
  face lands. Without the wait that race is charged to Playwright's element-stability budget and
  reported as "waiting for element to be stable", which names neither the cause nor the app. A real
  in-flight `FontFace` cannot isolate the `document.fonts.status` half: it also makes
  `document.fonts.ready` pending, and the helper awaits that first, so the status term is only
  reachable with a stubbed `document.fonts` whose `ready` is settled and whose `status` is `loading`
  (the `RISK-pkg-e2e-03` proof uses that stub).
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
- **The shared shell check and the settled capture carry their own page-only guards (2026-12-10,
  `RISK-pkg-e2e-13`).** `packages/e2e-support/tests/e2e/shell-frame.spec.ts` demands
  `assertShellFrame` reject a bare `about:blank` page (`/body has no reset/u`); if it returns before
  its assertions the `rejects` case reds with "Received promise resolved instead of rejected".
  `packages/e2e-support/tests/e2e/visual.spec.ts` captures a fixed 20×20 solid canvas and compares
  it with a committed deliberately-white fixture at Playwright's default path
  (`tests/e2e/visual.spec.ts-snapshots/mismatched-chromium-win32.png`; the component config sets no
  `snapshotPathTemplate`, and `toMatchSnapshot('mismatched.png')` uses the stem plus suffix);
  dropping the `toMatchSnapshot` line leaves the call resolving and reds the same `rejects` shape.
  Both boot no app.
- **The change that moves pixels reseeds them (owner, 2026-11-14).** The decision is
  `model-builders.md`'s "Settled by the shared-package refactor"; this bullet is the procedure. A
  ticket that intentionally alters rendering runs `npm run test:e2e:update` (or the app's
  `test:e2e:update`) in the same change, inspects the PNGs, and lists them in the ticket's Result;
  the owner reviews the pixels in Git. A reseed is never how an _unintended_ pixel change
  disappears: if a PNG the ticket did not name moves, stop and file that instead.
- **The baseline-drift check ends in a file segment (2026-11-24).** The one invocation is
  `git status --short -- "apps/*/tests/e2e/__screenshots__/**"`;
  `tools/gate/src/verify-baseline-drift.ts` (`pnpm verify:baselines`) runs it as a `checks`-phase
  task, and the developer and reviewer read its log instead of running it by hand (2026-12-05). A
  **wildcarded** pathspec is not expanded into a directory, so it must end in `/*` or `/**`:
  `"apps/*/tests/e2e/__screenshots__"` matches no tracked file (measured on this tree,
  `git ls-files` returns 0 lines for it and 114 for both `…/**` and `…/*`), while a literal
  directory path does match its files (`git ls-files apps/test-pyramid/tests/e2e/__screenshots__` →
  28, `git status` → 24). `git status` exits 0 either way and a broken pathspec prints nothing, so
  only a listed path proves a baseline moved; empty output proves nothing on its own unless the
  pathspec reaches the files. The same applies to a reproduction clause that asks for a clean
  `git status` after a file is moved back: on a tree carrying another ticket's uncommitted edits the
  output is never empty, so the falsifier is the delta against the pre-reproduction list (the moved
  path absent), not an empty output (2026-11-25). `tests/workspace/baselines.test.ts` (REQ-09) now
  reads this bullet, requires the extracted pathspec to end in `/*` or `/**`, and runs
  `git ls-files` with it against the real index, requiring every baseline the matrix reports — so
  the prose is executable and this bullet stays the pathspec's one home.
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
- **A fourth tier: the workspace conformance gates** (`tests/workspace`). Root `vitest.config.ts`,
  run by `pnpm verify:workspace`, which sits in `verify` beside `boundaries`, before `build`. The
  root is not a workspace package, so `pnpm -r test` never reaches it. The gates read the tree and
  assert only what is already true: the style ids and their house order — the full seven in house
  order for a registry app, the declared subset in house order for a scaffold (see the two-shapes
  bullet) — and how every app's suites and baselines are wired. **The baseline matrix is owned by
  `baselines.test.ts` and derived, not literal (2026-11-14):** the apps it must cover are the ones
  that own a `tests/e2e/visual.spec.ts` (that equality is asserted, so a spec cannot sit outside the
  matrix), and each listed app's required ids are its own `BY_ID` registry, parsed by
  `registryIds(app)` in `helpers.ts` (the same slice `style-menu.test.ts` reads; the style-menu gate
  is what keeps a shipped app's registry at the full seven). The three shipped builders therefore
  stay seven styles × light/dark × both engines, and no `style-*.png` may fall outside it. A
  scaffold ships one style and no visual spec, so it owes no baselines until it adds one.
  `suites.test.ts` asserts every app's spec carries an `@repo/e2e-support` import specifier and
  **calls** `describeShellFrame(` (`isShellFrameRegistered` in `helpers.ts` blanks comments before
  reading the specifier and comments plus string contents before reading the call, so a
  commented-out, docblock or quoted call is not a registration; the two halves are read
  independently, so the specifier is not tied to the call's binding) and that any app with a
  `visual.spec.ts` calls `describeStyleBaselines(`; it also reads **every** call site's `styles:`
  argument (`visualStyleIds` in `helpers.ts`: comments are blanked out first and only the argument
  object's own top-level property is read, then the value must be the bare `STYLES` identifier or a
  literal `{ id }` list — anything else fails closed) and requires each registration to cover
  exactly the app's `declaredStyleIds`; an app that ships a visual spec with an empty registry fails
  rather than passing vacuously, so **`suites.test.ts` owns the spec ↔ registry tie and
  `baselines.test.ts` owns the registry ↔ PNG tie** — a spec that screenshots one style can no
  longer hide behind the PNGs a full registry left on disk. A failing gate here means the gate is
  wrong until a chunk deliberately changes the shape. The gates never import **app** code — a
  builder's `src/` reaches the DOM and a manifest cannot be imported under Node, so the tree is read
  instead. **The reader is a scanner, not a parser — these are its bounds, discovered not defects
  (2026-11-16):** a string or template literal containing the text `describeStyleBaselines(` is read
  as a call site (over-strict, fails closed; the styles reader keeps string contents, while
  `isShellFrameRegistered` blanks them). The shell half has its own bounds: a call inside a
  template-literal interpolation, a renamed import (`as frame`) or a specifier-less barrel import is
  not a registration (fails closed); any package specifier beside a locally defined
  `describeShellFrame(` passes, a corner only a shim of that name reaches. A regex literal is read
  as text, so an escaped slash before its closing delimiter (`/https?:\/\//`) makes a `//` that
  blanks the rest of the line (fails closed). An unbalanced `{`/`}`/`)` inside a string literal can
  truncate `balanced` (fails closed); a duplicate `styles:` key resolves to the first (fails open,
  but TS1117 forbids the shape); a spread beside literal entries resolves to the literals alone
  (`[{ id: 'classic' }, ...BASE_STYLES]` → `classic`), which the coverage assertion then reds. The
  empty-list rule is part of the same bound: a bracketed `styles:` body that names no `id:` entry
  (`[...BASE_STYLES]`) is unreadable (`undefined`, "cannot read the styles argument…"), while only a
  blank body (`[]`) registers nothing (`[]`). Leave the behaviour alone unless one becomes reachable
  in a real spec.
- **The workspace-state package's repository-building test builds its own git repository**
  (`packages/workspace-state/tests/unit/tree-state.test.ts`): it `mkdtemp`s, `chdir`s in (the
  primitives default to `process.cwd()`) and restores in `afterAll`, so it relies on Vitest giving
  every test file its own process - do not move the project to a shared-thread pool. A `chdir` is
  process-global. The spec imports the package entry (`../../src/index`) under the package's `tests`
  project, so it is type-checked like every other test module. The describe carries its own
  `{ timeout: 20_000 }`, sized past the heaviest case's git spawns because `pnpm -r test` runs the
  tool suites serially; a red in this file is a real fingerprint failure only after that budget. The
  budget is per-file, never the tier default.
- **The config-contract tier's ESLint-resolving cases each carry a 30 s per-case budget
  (2026-12-03).** The seven `async` cases in
  `packages/eslint-config/tests/unit/config-contract.test.ts` that reach `resolvedConfig` build a
  fresh `new ESLint({ cwd })` and call `calculateConfigForFile` over the factory graph and its typed
  presets — 2.86 s solo and 7.4 s under the `test` gate's load (2026-12-02), where the 5 s default
  reds a correct tree. They pass `{ timeout: ESLINT_RESOLVE_TIMEOUT_MS }` (`30_000`) between title
  and callback; the text-only cases in the same file keep the default, because
  `agent_memory/tests.md` puts the budget on the work that pays it. Sized ~4× the worst, matching
  `tests/workspace/root-ignores.test.ts:18`. A red in one of these seven is a real config failure
  only after that budget; a file- or tier-level `testTimeout` is never the fix.
- **A factory option override is proved from the factory source, not the resolved config
  (2026-12-05).** `packages/eslint-config/tests/unit/config-contract.test.ts`'s
  `RISK-pkg-eslintcfg-07 the factory hand-tunes no rule options` reads
  `packages/eslint-config/src/index.ts`, strips comments, and walks every literal `rules: { … }`
  block: an array entry is allowed only for `@typescript-eslint/max-params` with `{ max: 5 }`, and a
  spread or computed key throws rather than passing. The resolved config cannot tell a factory
  option from a preset default, and the severity loop stays green because the array's first element
  is still `2`; adding `'@typescript-eslint/no-explicit-any': ['error', { ignoreRestArgs: true }]`
  reds it by rule id.
- **The ESLint contract tier reads the `tools/` wrappers and severities (2026-12-07).** `wrappers()`
  and the severity loop in `packages/eslint-config/tests/unit/config-contract.test.ts` walk `apps`,
  `packages` and `tools`; the only sanctioned tool override is the exact `files: ['src/**/*.ts']` /
  `rules: { 'no-console': 'off' }` block, and a `tools/<name>` directory with no wrapper is a
  finding (`toolMembers()`), never a skip. `memberDirectories()` makes the app and package tiers
  fail-closed too: an `apps/<name>` or `packages/<name>` with no `eslint.config.js` or no `lint`
  script is listed by `RISK-pkg-eslintcfg-11`, with only `packages/typescript-config` allowed as the
  documented `agent_memory/monorepo.md` cycle exception. The inline-disable half is the
  "inline-disable reason scan" bullet.
- **Another behavioural test is the scanner's fixture contract.** `tests/workspace/helpers.test.ts`
  runs no gate: it pins `visualStyleIds`' read-or-refuse shapes against four committed fixtures
  (`tests/workspace/fixtures/styles-{spread,empty,literal,call}.txt`) — a spread or a call is
  unreadable (`undefined`), a blank list registers nothing (`[]`), a literal `{ id }` list resolves
  to its ids — and `nonEmpty`'s naming throw. The fixture is the scanner's own contract, not a
  gate's input: the gates still read the real tree.
- **The checkout gate lock has its own behavioural test (2026-11-26; covers both gates
  2026-12-03).** `tools/gate/tests/unit/gate-lock.test.ts` pins `acquireGateLock`, `readGateLock`
  and `releaseGateLock` from `tools/gate/src/gate-lock.ts` against a throwaway lock path under the
  OS temp directory: acquire and release, refuse a live holder without stealing it, refuse an empty
  lock, replace a dead-pid lock and report the recovery, replace a non-empty unreadable lock, and
  never delete another pid's lock. Liveness is injected, so no gate is spawned and the real
  `tmp/gate/gate.lock` is never touched. A source-shape case also reads `tools/gate/src/gate.ts` and
  pins that `runGate` takes the lock unconditionally, so `verify` shares the same lock as `test`.
  The lock machinery moved to its own module when the 400-line budget reached `tools/*/src`
  (2026-12-07). The behaviour it pins is `build.md`, "One gate at a time per checkout".
- **The board tooling's own unit tests:** `tools/board/tests/unit/kanban-write.test.ts` spawns the
  build-free board CLI (`tools/board/src/cli.ts`) for `move`/`new`/`place`/`merge`/`normalize`
  (moved 2026-12-09); it and `tools/board/tests/unit/kanban-audit.test.ts` pin the rules owned by
  `.agents/skills/kanban-markdown/references/data-model.md` §File Storage, `compareCandidates`'s
  docstring and `model-builders.md`'s "A closing column needs the body heading that records who
  checked it". `tools/board/tests/unit/kanban-listing.test.ts` spawns the board CLI's `list` over a
  `done/` + `archived/` fixture to pin the archive scope of `--stage done` and `--include-archive`,
  the listing half of `model-builders.md`'s "The board is one file per id, and `done/` is where a
  done ticket lives". That suite also pins the advisory `pnpm board merge-candidates` report: it
  groups the live `to-plan` and `todo` columns by area labels, excludes a `size:m` ticket, an
  `in-progress` pair and any member another ticket's `## Preconditions` names, and lists the union
  `risk:*`/`test-gap` labels — a proposal for the board tool's `merge` to action, never a write. The
  write suite pins the `to-plan` size guard and the `to-plan`/`todo` merge member, and
  `kanban-audit` lints `to-plan` checklists. It also pins the `cites` downstream index over
  root-level `todo`, `done/` and `archived/` tickets: a `foo.ts:12` citation is found by
  `cites foo.ts`, a symbol-only citation by its symbol, `done/` is included, `archived/` is hidden
  unless `--include-archive`, a no-match needle exits 0, `--json` emits
  `{ id, status, title, matches }` rows, and the own-report flag refuses `--stage`, `--audit` and
  `--merge-candidates` (RISK-26); a `to-plan` ticket is already in that index, because
  `citedTickets()` reads every root-level ticket. The audit suite's cross-boundary case writes
  `treePaths()`'s own output into the cited record before spawning the audit — the only place the
  gate's digest and the audit's reader meet — while the remaining record cases use the fixture
  `digest()`.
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
- **The config-contract tier pins the app, package and tool tiers of the workspace (2026-12-02;
  tools 2026-12-07).** `package tsconfigs` in
  `packages/typescript-config/tests/unit/app-tsconfig.test.ts` derives every member from
  `packages/*/package.json` through a local `packageNames()`/`packageFile()` pair, then asserts each
  root extends one of the two presets and declares no `compilerOptions` except `e2e-support`'s
  `types: ["node"]` (`PACKAGE_NODE_OPT_IN`), and each `packages/<name>/tests/tsconfig.json` extends
  `../tsconfig.json` with only `types: ["node"]`. The app-tests case asserts the same exact
  `compilerOptions`, so a member cannot add `"strict": false` and stay green. `RISK-pkg-tscfg-03`'s
  mutation, `"strict": false` in `packages/theme/tests/tsconfig.json`, fails the theme case.
  `tool tsconfigs` does the same for the private tier: `toolNames()`/`toolFile()` (in the same
  package's `tests/unit/apps.ts`) classify a direct `tools/<name>` directory carrying
  `package.json`, each root must extend `node-tooling.json` and declare no `compilerOptions`, and
  each tool `tests/tsconfig.json` must extend `../tsconfig.json` with only `types: ["node"]`.
  `EXPECTED_TOOL_NAMES` is pinned to the `tools/` directory list, and `"strict": false` in
  `tools/build/tsconfig.json` reds the build case.
- **The 400-line rule covers package and tool sources too.** `tests/workspace/file-size.test.ts`
  walks every `.ts` under `apps/*/src`, `packages/*/src` and `tools/*/src`; `packageNames()` and
  `toolNames()` are guarded by `hasPath('<tier>/<name>/src')`, a tree guard rather than an
  allow-list, and each tier's list is `nonEmpty`. The case asserts `SOURCE_FILES` holds an `apps/`,
  a `packages/` and a `tools/` path, so dropping any spread reds instead of passing on the others.
- **The entry budget's app set is derived from the manifest, and equated to the registry apps.**
  `file-size.test.ts` picks `ENTRY_APPS` by `hasEntryImport` (a manifest whose text includes the
  `ENTRY_IMPORT` constant `"from './editor'"`), not by `hasPath('…/src/editor.ts')`, and asserts it
  equals `SHIPPED_APPS` (the apps with `src/styles/index.ts`). A moved entry (`src/editor/index.ts`)
  stays in the set and reds a named `expect(hasPath(file))` guard; an app that stops importing its
  entry drops out and reds the equality. The `ENTRY_IMPORT` string match is not widened to a
  directory entry — a red test is the cheaper signal than a second filename policy.
- **A gate that iterates a discovered collection asserts it non-empty (2026-11-16).** A workspace
  gate's subject is discovered from the tree, so it iterates through `nonEmpty(collection, what)`
  from `tests/workspace/helpers.ts`, never the collection bare: the helper returns the items
  unchanged or throws `the workspace tier found no <what>`, naming the collection so
  `verify:workspace` reports a red file with the cause in the message. Without it a gate whose
  discovery came back empty passed green — demonstrated on 2026-11-16 by `ENTRY_APPS` and by a
  registry that parsed to nothing — and the count of apps is what will grow. **A non-empty floor is
  not a truncation guard:** `PACKAGE_NAMES.length >= 3` stayed green with eight of eleven
  `packages/*/package.json` files deleted, so the config-contract tier now compares `PACKAGE_NAMES`
  to a committed `EXPECTED_PACKAGE_NAMES` and pins that list to `packageDirectories()`
  (`packages/typescript-config/tests/unit/app-tsconfig.test.ts`), which reds both a deleted
  `package.json` and a moved directory.
- **No repository command deletes a tracked source file (2026-11-16).** Every destructive call site
  is scoped to an output directory: `tools/build/src/assemble-site.ts` removes `dist` in
  `assemble-site`'s `rm(outputDirectory, …)`, `build-font.ts` removes the package's `out`, and
  tsdown's default `clean` empties `dist/web` (`defineWebBuild()` in
  `packages/build-config/src/tsdown.ts:290`). Nothing in the workspace runs `git checkout`,
  `git restore` or `git clean`, the single `child_process` use is a read-only `git` query, and the
  only test that deletes anything does so inside an `mkdtemp` directory (the
  `refuses to render a template whose token has no value` case,
  `packages/build-config/tests/unit/shell-contract.test.ts:109-116`). So do not hunt for a script
  that removed one: no repository command deletes a tracked source file.
- **A manual checklist item is either a test or a `subjective` judgement.** The definition is
  `model-builders.md` §"A `subjective` item is a falsifiable claim, not an excuse"; the authoring
  steps are `.opencode/agents/analyzer.md` § Analysis › Write the spec and
  `.opencode/agents/code-reviewer.md` step 10. An item that is neither is Blocking and keeps the
  ticket in `review`.
- **`pnpm board lint-checklist` is that item rule's mechanical half (RISK-27, 2026-12-05).** It
  reads `manualChecklistItems` (`tools/board/src/model/policy.ts`) over the `to-plan`, `todo`,
  `review` and `owner-review` statuses and skips the `done/`/`archived/` folders: an item passes
  with a backticked span or the word `subjective`, and a `subjective` item also needs a backticked
  artifact and a `wrong`/`fails` falsifier. `checklistItemReason` in
  `tools/board/src/commands/lint/checklist.ts` accepts the tag in both the plain and the exact
  backticked `` `subjective` `` form: it unwraps that one span before stripping the rest, so an
  artifact whose text only starts with the word (`subjective-panel.png`) is still not a tag. The
  same exact-span removal feeds the artifact test, so the tag alone is never an artifact. The tag
  and falsifier are otherwise read with backticked spans removed, so a marker inside an artifact
  does not count. A blank checklist, a bare `none` or a lone `none — <reason>` item is the explicit
  empty checklist and passes. It is an own report like `audit`/`cites` (refuses their filters plus
  `--include-archive`, accepts `--json`) and both report forms exit 1 on a finding and 0 when clean;
  the reviewer still judges whether the named test proves the claim. Cases are in
  `tools/board/tests/unit/kanban-audit.test.ts`.
- **`pnpm board lint-commands` and `lint-read-first` are the spec's command and Read-first halves
  (2026-12-06).** `lint-commands` scans `## Work`, `## Read first` and `## Evidence` of live tickets
  for the one `COMMAND_TRAPS` table (`rg`, the arg-dropping `pnpm --filter … -- ` form,
  `Get-Date -Format '…Z'`, a `*>`/`>` capture and `Get-Content`/`Set-Content`, plus a root
  `pnpm exec vitest run <member path>` restricted by `CommandTrap.sections` to Work and Read first)
  and reports `{ id, section, line, pattern, suggestion }`. `lint-read-first` compares the
  backticked Work paths and symbols with `## Read first`, passes a symbol in a step that names a
  file Read first gives, and exempts a test path only when the same step names a non-test file Read
  first gives; it ignores `RISK-*`/`REQ-*` ids, glob characters and prose words, reporting
  `{ id, work, missing }`. Both are own reports (the same filter and `--include-archive` refusals as
  `lint-checklist`, `--json` allowed), exit 1 on a finding and never write; the reviewer still
  judges the spec. A fenced `## ` inside a section is an example, not the section end, so the lint
  reads the lines after it. Cases are in `tools/board/tests/unit/kanban-lint.test.ts`; the
  archived-done half is in `kanban-audit.test.ts`.
- **A member spec runs through the package filter, never the repo root (2026-12-11).** The root
  Vitest project's `include` is `tests/workspace/**/*.test.ts` (`vitest.config.ts`), so
  `pnpm exec vitest run tools/board/tests/unit/model.test.ts` from the repo root exits 1 with
  `No test files found` and runs no assertion, while
  `pnpm --filter @repo/tool-board exec vitest run tests/unit/model.test.ts` exits 0 on the same
  spec. `lint-commands` now flags the root form in `## Work`/`## Read first` and leaves
  `## Evidence` free to quote it as a reproduction.
- **The pyramid records a 1024-char URL ceiling for its note-heavy worst case (2026-11-30).** The
  case `RISK-app-pyr-20 records a serviceable URL ceiling for a note-heavy model` in
  `apps/test-pyramid/tests/unit/wire.test.ts` builds `modelWithLayers(MAX_LAYERS)` with a paragraph
  on every layer: measured **804** chars on Node v24.22.1, ceiling **1024** (220 margin), and the
  legacy base64url probe measured **9694**. A change to the pyramid's verbatim wire JSON or its
  notes must re-measure the comment, not bump the constant silently.
- **A gradient layer's alpha is set after the Gradient tab, not at boot.** `#s=unicorn` boots
  pyramid layer 0 on a solid fill, so a gradient-alpha case opens the picker as `Layer colour`,
  clicks the Gradient tab, and only then finds `Gradient colour`; the alpha row writes
  `shape.opacity` in the shared `onInput` (`packages/ui/src/fill-controls.ts`), including for a
  gradient, and a guard that skips that write must red the case.
- **A preset-clone case captures the fill after the first application, never a palette hex.**
  `apps/test-pyramid/tests/e2e/toolbar.spec.ts` reads layer 0's `fill` right after
  `applyPreset(page, 'Empty')`, edits it to `#123456`, reapplies and expects the captured value; the
  graph's `apps/shift-left-right/tests/e2e/toolbar-presets.spec.ts` does the same with curve 0's
  `.curve-fill` after `Schematic`. The probe is `PRESETS[index].data` in each picker's `onPick`
  (`src/editor/toolbar.ts`), declared as `ReturnType<typeof cloneModel>` so the import stays live;
  it reds on the shared-object leak, not on a colour change.
- **The pyramid's full-field wire round trip compares against the input model, not
  `parseModel(model)`.** Running the expected value through the parser would put both sides through
  `buildLayer`, so a dropped override would disappear from the expectation too. Dropping the
  `...shapeFillOverrides(fills)` spread must red it on the override fields while the round trips
  that assert no fill override stay green.
- **`gotoApp(page, { hash })` leaves the document when the target is already displayed.** The app
  syncs its model to `#p=` with `replaceState`, so a spec that captures the hash it just produced
  and passes it back resolves to the same origin, pathname and search. Chromium would treat that
  identical URL — or a fragment-only change — as a same-document navigation, so `createGotoApp` goes
  to `about:blank` first when those three match, and every caller gets the boot it asked for; a
  page-local marker is the proof that the boot happened, not `toHaveText`.
- **The SLR `#p=` restore case proves a real boot with a page-local marker.**
  `apps/shift-left-right/tests/e2e/boot-url.spec.ts`'s `restores a shared model from #p=` sets
  `__bootedBefore` before its second `gotoApp` and asserts it is gone after — the inverse of the
  pyramid's `__noReload`, where a surviving marker means the navigation was same-document. That
  marker is what rules out the no-op; the case's `toHaveText('Plan')` does not.
- **A per-keystroke width repaint is proven from the painted `d`, not `layerWidth`.** Layer 0's
  bounding box is governed by its wider bottom edge, so a single-digit top-edge change moves
  `path.layer-fill[data-layer-index="0"]`'s `d` while `layerWidth()`
  (`apps/test-pyramid/tests/e2e/helpers.ts`, the `visibleBox` bounding box) stays put. Read the `d`
  after the first digit and use `layerWidth` only after Tab commits the whole value. Playwright's
  `fill('')` on an `input[type=number]` takes the type-into path (focus, select-all, `Delete`), so
  it fires `input` but no `change`; an empty clear is not a repaint.
- **A width drag's symmetry is observable only mid-drag, on the handle chrome (2026-12-01).**
  `apps/test-pyramid/tests/e2e/layers.spec.ts`'s
  `RISK-app-pyr-49 resizing › drags a width handle and resizes both sides about the centre` reads
  both `.width-handle[data-edge="0"]` `cx` values after `mouse.move` and before `mouse.up`:
  `onDragEnd` commits and the full render rebuilds both handles from the stored width, so a
  post-release read is green even when `selection.ts`'s `updateGeometryLive` moves only the right
  handle. Freezing the left handle there reds it at the mid-drag read (left `312`→`312`, right
  `312`→`393`, midpoint `312`→`352.5`, while the painted polygon stays symmetric).
- **A preset's selection clear is proven only from a live selection.** The generated preset cases
  boot with nothing selected, so their `.selection-outline` count-0 assertion passes whether or not
  the clear exists; select layer 0 first, then apply a preset whose layer count still covers index
  0, and assert the outline goes. Removing `context.selected = undefined` from the picker's `onPick`
  (`toolbar.ts`) must red it.
- **The site suite discovers its builders from the assembled landing page (2026-12-02).**
  `tests/site/site.spec.ts`'s `landingCards()` reads every `<a class="card" href="./<path>/">` and
  its `.go` action text from `dist/index.html`, and throws when the page yields no cards, so a
  missing build or a card-markup change reds rather than running zero cases; `CANVAS_SELECTOR` is
  the per-path canvas map, and the `builder coverage` case asserts set equality in both directions
  (a card with no entry fails naming the path, and a stale entry fails too). The looped
  landing/deep-link/preference cases call `builders()`, so a fourth app needs only its
  `CANVAS_SELECTOR` entry, never an edit to the cases.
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
  `tools/scaffold/template-builder` and applies the `create-builder.ts` substitution map it carries
  itself (the script scaffolds on import, so it is never imported): no `__TOKEN__` survives the
  render, every raw token is in the known set, the rendered `tests/RISKS.md` declares six risks
  whose `-01..-05` rows name `REQ-app-<fixture>-01..05` and whose `-06` row names `REQ-07`, and
  every rendered `*.test.ts.tmpl`/`*.spec.ts.tmpl` carries no `REQ` marker. The source builds the
  marker from parts, because `verify:risks` scans a member's `tests/**` for a contiguous `REQ`
  citation. The manual `zz-probe` still owns typecheck, lint and build of the linked app; the render
  test is what runs in the suite.
- **A payload chunk-boundary test must clear the engine's spread argument limit, not the 8 KB chunk
  (2026-12-04).** `toBinary` in `packages/builder/src/payload.ts` chunks the byte→string step at
  8192 bytes, but the mutation that drops the loop (`String.fromCodePoint(...bytes)`) only throws
  above the engine's stack-bound argument limit — a top-level probe threw first at ~124,900 args on
  Node 24.22.1, lower as the call stack deepens, not the ~65,535 often quoted. Because
  `encodeHashPayload` DEFLATEs before `toBinary`, a repeated-character payload compresses to tens of
  bytes, so a size test over `'a'.repeat(20_000)` proves nothing about the loop. A load-bearing case
  uses a high-entropy letter/digit string (about 200,000 characters, DEFLATEs to ~149 KB → 198,771
  base64 chars) and asserts the encoded length clears the measured limit with margin:
  `expect(encoded.length).toBeGreaterThan(180_000)` (≈135,000 compressed bytes).
- **The inline-disable reason scan builds its own directive from parts (2026-12-05).**
  `packages/eslint-config/tests/unit/disable-reasons.test.ts` reads every `.ts`/`.js`/`.mjs` under
  `apps/`, `packages/` and `tools/` (skipping `node_modules`, `dist`, `__screenshots__` and
  `.agents`) and passes a disable that carries a `-- <reason>` suffix on its line or a non-empty
  comment on the line above. It joins `['eslint', 'disable']` rather than writing the literal,
  because the scan reads its own file and a bare directive in the pattern would flag itself. The
  `<reason>` suffix is tested only on the text after the matched directive, so a `-- <text>` earlier
  on the line is not a reason; and a `*` line counts as a comment only while the scan is inside a
  block comment (tracked line by line), so a template-literal line starting with `*` and a bare
  block close do not excuse a disable.
