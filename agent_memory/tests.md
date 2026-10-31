# Tests

Index and rules: `model-builders.md`.

- **Three tiers.** `packages/*/tests/unit` and `apps/*/tests/unit` are the component tier (vitest,
  `node`, `include: ['tests/unit/**/*.test.ts']`); `apps/*/tests/e2e` and `packages/ui/tests/e2e`
  are the GUI tier (Playwright); `tests/site` is the assembled-site tier. Every package and app
  carries `tests/REQUIREMENTS.md`, so "no test tier" is a recorded decision rather than a gap.
- **A requirement lives once, and ids are stable.** When a package owns a behaviour the app's doc
  **cites** it on one line (`REQ-pkg-ui-10`) and keeps only what the app adds; a `REQUIREMENTS.md`
  holds requirements only (no preamble, tiers table or matrix). The link is one-way: a test's
  `describe`/`it` name carries the id, so grep is the mapping — and retiring an id deletes its entry
  and its tests. Scheme: `REQ-NN` generic (root file only), `REQ-app-<name>-NN`, `REQ-pkg-<name>-NN`
  where `<name>` is the tag in the doc's H1 (`pyr`, `slr`, `ui`, `buildcfg`, `testcfg`, …); docs are
  numbered without gaps. `pnpm verify:requirements` checks both directions — a cited id must be
  declared once, and a declared id whose package has a test tier must be cited by a test (the script
  lists the documented exceptions). A citation is not proof: read the named spec.
- **App-shell requirements live at the repo root:** `REQ-01 … REQ-09` (theme, style menu,
  toolbar/history, keyboard, sharing, export dialogs, chrome accessibility, canvas sizing,
  baselines) because both apps inherit them from `app-shell.html`. An app doc cites a shell id and
  lists only what it does differently; a spec that proves the shell carries the plain id.
- **Boundary rule (owner's, standing):** if an assertion is pure logic it is a **unit** test, and an
  e2e test that can be expressed as one is converted and deleted. A browser is only for what a
  browser uniquely proves: painting, pointer input, real storage, real blobs. Test hooks in `src/`
  are `data-*` attributes; a unit `describe` may cite the `REQ` it covers.
- **A component gets a package-level browser tier** (the colour picker, then the inline editor):
  `packages/ui` owns the contract — node tests for the pure rules, and under `tests/e2e/` ONE page
  plus ONE bundle entry per component (both in `tsdown.config.ts`; shared chrome variables are
  `tests/e2e/chrome.ts`). App specs keep wiring only: what the app paints, what its toolbar must
  survive, which field a `data-edit-field` resolves to, what a commit does to the URL or history.
- **A package e2e spec opens ONE page for the whole file:** each harness has a `#reset` control that
  rebuilds its fixture and zeroes its counters, clicked in `beforeEach` (its log line is the
  completion signal). Traps: a module-level `let page` trips
  `unicorn/no-top-level-assignment-in-function` (use a `shared` holder plus a `harness()` accessor),
  and a worker-scoped fixture may not depend on `baseURL` (it is test-scoped). The picker commits
  one task after the dismissing press, so its reset runs on the task after that.
- **E2E BUDGET (owner rule): ≤ 2 minutes per app for the whole GUI tier.** Earn time back in this
  order: delete redundant or overlapping specs, cut startup (one boot per page state), push
  assertions down to unit, merge similar specs while keeping them readable. Raising the worker count
  is not a lever. Never park a test inventory here — the rule lives here, the specs are the list.
  Levers in force: the Firefox project runs only `crossEngineSpecs` (default: the visual suite), and
  only for a reason about the _engine_ (raster, clipboard, download plumbing), never to double-run;
  and merges that keep every safety net — `toolbar`'s two shape tests and `theme-style`'s two
  style-menu tests are one boot each, and `theme-style`'s seven-style loop and `fills`'s tile loop
  switch styles through the menu instead of booting per style. **Measured under CPU load: pyramid 30
  s (115 tests), Shift 41 s (115)** — the ≤ 2 min rule and the 1.5 min target are met with room. Do
  **not** merge `fills`' remaining tests: each mutates the layer it asserts about, and that suite is
  its only safety net.
- **TEST COST DISCIPLINE (owner rule).** A test is a cost, and "it happens to pass here" is not a
  reason to keep it. Preference order: **unit → package component e2e → app e2e**. Run tests only
  when code changed, only the affected project or spec while working, and ONE full regression at the
  end of a feature or plan — never gate twice.
- **A red suite is re-run before it is believed**, but suspect a real reflow/timing defect first:
  the "contention flake" story was wrong once (a dialog that grew under the pointer), and
  `net::ERR_NETWORK_IO_SUSPENDED` plus 180 s `browserType.launch` timeouts mean the machine slept.
- **`packages/ui` has a chrome harness:** `tests/e2e/chrome.html` mounts both dropdowns and the
  share menu through `createDropdownMenu` + `dismissMenusOnOutsidePointer` + `createShareMenu`, with
  stubbed clipboard so a rejection is reproducible without permissions. The page plumbing is shared:
  `tests/e2e/harness-kit.ts`'s `useHarnessPage(path, { beforeReset, afterReset })` registers the
  open/close/reset hooks and owns `harness()` + `logLines()`, and `tests/e2e/dom.ts` owns
  `required()`. Traps: a menu must be `position: absolute` — in normal flow, dismissing one shifts
  the page and Playwright retries the click against a moved target, reading as "the menu never
  opened" — and the reset control must clear **every** input, not just the log. A `@repo/svg`
  harness page must be named `index.html` (serve.mjs answers `/` only for that name) and compare
  lowered SVG `tagName` values.
- **Every render-class and boot wait uses `RENDER_TIMEOUT_MS` (15 s), never Playwright's 5 s
  default.** The tells: the pyramid's `visibleBox` (used by `selectLayer`) and
  `theme-style.spec.ts`'s `--accent` poll both wait on a re-render that happens _after_ fonts load;
  and `expect(locator).toBeVisible()` → "element(s) not found" inside `gotoApp`/`waitForGraph` is a
  **boot** failure, not a mis-aimed click. `trace: 'retain-on-failure'` is on — decide from the
  artefact. Not a render fix: if `visibleBox` ever exhausts 15 s, the render is the problem.
- **A "preview blob was not revoked" red is usually a wait, not a revoke bug.** Give both preview
  waits `RENDER_TIMEOUT_MS` **and** poll the spy (`expect.poll(revoked)`) rather than reading it
  once: `close` is dispatched as a task _after_ the dialog hides.
- **Element `click()` on the Shift graph** (probed on both engines): every control survives a real
  click except `[data-curve-add]`, whose handler replaces the SVG inside its own pointerdown. The
  suite drives the graph with `mouseClick`/`dragElement` — trusted input, no actionability
  re-checks, and what a user does — while header buttons take ordinary clicks (`openHeaderMenu`).
- **Shared pointer helpers live in `@repo/e2e-support`:** `elementCentre`, `mouseClick`,
  `mouseDrag`, `dragRange(page, locator, from, to)` (fractions of a track's width), `dragElement`,
  `clickRevealedBadge`, `numberAttribute`. App helpers import and re-export what their specs use —
  do not fork them again. The cross-engine baseline comparison lives there too:
  `compareEngines(page, { baselineDirectory, testFile, names, channelThreshold })` reads both
  engines' committed PNGs, compares them in one page and returns the per-image drift, so each spec
  keeps its own thresholds and failure message. It is the only package with `"types": ["node"]`,
  because it reads files.
- **A failed copy must look failed.** `createShareMenu` awaits the app's `prepare()` (encode +
  `history.replaceState`, rate-limited in Firefox) inside the same `try` as the clipboard write, so
  a rejected URL write flashes "Copy failed". Do not move that `await` out: outside the `try` it
  abandoned the handler silently and the button kept saying "Copy link", indistinguishable from a
  copy in progress. Pinned by a `boot-url` test that stubs `replaceState` to throw.
- **`tests/unit/setup.ts` must stay** in each app's `vitest.config.ts` (never per-test), but it is
  now three lines: `installCanvasStub()` from `@repo/test-config` is the one stub. `node` has no
  `document`, and `@repo/svg`'s `textWidth` needs the null-context stub to take its `length * 8`
  branch, which keeps geometry assertions exact. The stub throws for any element but `<canvas>`: if
  a module starts needing real DOM it belongs in the GUI tier. `packages/ui` and `packages/theme`
  stub their own globals per test (`vi.stubGlobal` + `vi.unstubAllGlobals`) with the stub state
  inside a factory — `theme` is the template for a "nearly pure" module that touches DOM.
- **Playwright** serves each app with
  `npm run build && node ../../scripts/serve.mjs dist/web <port>`, and `gotoApp` gates the first
  paint on `document.fonts.status === 'loaded'` plus painted paths. DPI is pinned to 1 (emulated
  context and browser process), so it must stay in step with the 1x baselines.
- **Both suites reuse the browser context** (`use.reuseContext: true`): tearing a Firefox window
  down once per test is what reds a run on Windows. Seeding happens _after_ the first boot plus a
  reload (never an init script — it outlives its test), and page spies install once behind a
  `WeakSet`.
- **Export specs assert the exported blob, not Playwright's `download` event** (Firefox drops it
  while the app is correct): `captureDownloads` re-wraps `click` on `HTMLElement.prototype` and
  reads the bytes back from the object URL, which `packages/ui/src/export.ts` keeps alive for 60 s —
  do not shorten it.
- **App helper gotchas:** a style switch renders twice (poll for boxes); a layer's centre is its
  label chip; the canvas is rebuilt every render, so use `page.mouse` and never cache a locator;
  Firefox cannot grant `clipboard-read` (spy it); an SVG export starts with an XML declaration.
- **The URL is a debounce plus an async encode, so "the hash changed" is a window, not a fact.** The
  shell mirrors `createUrlSync` onto `<html data-url-state>`; `gotoApp` waits for `current` (no test
  starts or ends mid-write) and the hash helpers gate on the same state. Never reintroduce a bare
  `location.hash` poll with a timeout — it cannot tell "still coming" from "never happened".
- **One unexplained red:** the inline editor's multi-line `fill` once left the boot value plus the
  typed text, as if a re-created editor had undone it. 160 repeats did not reproduce it. If it
  recurs, assert the value right after the fill and re-fill, and suspect the editor being re-created
  after `start()`.
