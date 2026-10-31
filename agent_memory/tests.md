# Tests

Index and rules: `model-builders.md`.

- **Three tiers.** `packages/*/tests/unit` and `apps/*/tests/unit` are the component tier (vitest,
  `node`, `include: ['tests/unit/**/*.test.ts']`); `apps/*/tests/e2e` and `packages/ui/tests/e2e`
  are the GUI tier (Playwright); `tests/site` is the assembled-site tier. Every package and app
  carries `tests/REQUIREMENTS.md`, so "no test tier" is a recorded decision rather than a gap.
- **A requirement lives once.** When a package owns a behaviour, the app's doc **cites** it on one
  line (`REQ-pkg-ui-10`) and keeps only what the app adds. A `REQUIREMENTS.md` holds requirements
  only — no preamble, tiers table or traceability matrix. The link to the tests is one-way: a test's
  `describe`/`it` name carries the id, so grep is the mapping. Ids stay stable; retiring one deletes
  its entry and its tests.
- **Id scheme:** `REQ-NN` = generic (root file only), `REQ-app-<name>-NN`, `REQ-pkg-<name>-NN`,
  where `<name>` is the tag in the doc's H1 (`pyr`, `slr`, `ui`, `buildcfg`, `eslintcfg`, `testcfg`,
  `tscfg`, `e2e`, `theme`, `fonts`, …). Docs are numbered without gaps; app ids were renumbered once
  (2026-10-31) and must never be again. `pnpm verify:requirements` fails when a cited id is not
  declared exactly once; it does not check the reverse. A hand audit on 2026-10-31 found 76 declared
  and 53 cited, none dangling — so **`grep <id>` is not proof that a requirement is untested** until
  the reverse check exists. Read the named spec instead.
- **App-shell requirements live at the repo root:** `REQ-01 … REQ-09` (theme control, style menu,
  toolbar/history, keyboard, sharing, export dialogs, chrome accessibility, canvas sizing, baseline
  policy), because both apps inherit them from `app-shell.html`. An app doc cites a shell id and
  lists only what it does differently; a spec that proves the shell carries the plain id.
- **Boundary rule (owner's, standing):** if an assertion is pure logic it is a **unit** test, and an
  e2e test that can be expressed as one is converted and deleted. A browser is only for what a
  browser uniquely proves: painting, pointer input, real storage, real blobs. Test hooks in `src/`
  are `data-*` attributes; a unit `describe` may cite the `REQ-xx` it covers.
- **A component gets a package-level browser tier** (the colour picker, then the inline text
  editor): `packages/ui` owns the contract — node tests for the pure rules, and under `tests/e2e/`
  ONE page plus ONE bundle entry per component (both listed in `tsdown.config.ts`; the chrome
  variables they share are `tests/e2e/chrome.ts`). App specs keep wiring only: what the app paints,
  what its toolbar must survive, which model field a `data-edit-field` resolves to, what a commit
  does to the URL or history. The harness, not the spec, is the reusable part — the next component
  (T9/T10) follows it.
- **A package e2e spec opens ONE page for the whole file:** each harness has a `#reset` control that
  rebuilds its fixture and zeroes its counters, clicked in `beforeEach` (the harness's log line is
  the completion signal). Traps: a module-level `let page` trips
  `unicorn/no-top-level-assignment-in-function` (use a `shared` holder plus a `harness()` accessor),
  and a worker-scoped fixture may not depend on `baseURL` (it is test-scoped). The picker commits
  one task after the dismissing press, so its reset runs on the task after that.
  `fullyParallel: false` is the owner's decision: serial keeps the whole tier on one browser, and
  parallel measured inside the noise — do not re-litigate it.
- **E2E BUDGET (owner rule): ≤ 2 minutes per app for the whole GUI tier.** Earn time back in this
  order: delete redundant or overlapping specs, cut startup (one boot per page state), push
  assertions down to unit, merge similar specs while keeping them readable. Raising the worker count
  is not a lever. Never park a test inventory here — the rule lives here, the specs are the list.
  **Two levers landed 2026-10-31, both owner-approved (T7):** (1) the Firefox project runs only
  `crossEngineSpecs` (default: the visual suite) via `defineBrowserTestConfig` — engine-agnostic
  behaviour does not need a second browser, and adding a spec there needs a reason about the
  _engine_ (raster, clipboard, download plumbing), never a wish to double-run; (2)
  safety-net-preserving merges — `toolbar`'s two shape tests and `theme-style`'s two style-menu
  tests are one boot each, and `theme-style`'s seven-style loop and `fills`'s tile loop switch
  styles through the menu instead of booting per style. **Measured under CPU load afterwards:
  pyramid 30 s (115 tests), Shift 41 s (115)** — from 2.3 / 2.1 min, so both the ≤ 2 min rule and
  the 1.5 min target are met with room. Do **not** merge `fills`' remaining tests: each mutates the
  layer it asserts about, and that suite is its own only safety net.
- **TEST COST DISCIPLINE (owner rule).** A test is a cost, and "it happens to pass here" is not a
  reason to keep it. Preference order: **unit → package component e2e → app e2e**. Run tests only
  when code changed, only the affected project or spec while working, and ONE full regression at the
  end of a feature or plan — never gate twice (that cost the owner ~4 minutes for nothing).
- **`net::ERR_NETWORK_IO_SUSPENDED` plus 180 s `browserType.launch` timeouts mean the machine
  slept**, not that the suite regressed (12 "timeouts" over a 2.1 h run, every one green in
  isolation). Re-run a red suite before touching anything — but suspect a real reflow or timing
  defect first: the old "contention flake" story was wrong once (a dialog that grew under the
  pointer).
- **`packages/ui` has a chrome harness** (2026-10-31, T10): `tests/e2e/chrome.html` mounts both
  dropdowns through `createDropdownMenu` + `dismissMenusOnOutsidePointer` + `createShareMenu`, with
  a stubbed clipboard so a rejection is reproducible without permissions. Two harness rules learned
  the hard way: a menu must be `position: absolute` — in normal flow, dismissing one shifts the page
  and Playwright retries the click against a moved target, which reads as "the menu never opened" —
  and the reset control must clear **every** input, not just the log.
- **`@repo/svg` has a browser tier** (2026-10-31, T19): `tsdown` bundles
  `tests/e2e/markup-harness.ts` beside `index.html`, `playwright.config.ts` runs Chromium on port
  **8084**, and the suite pins `serializeSvg`'s cross-realm check (an `<svg>` inside an iframe — an
  `instanceof` test would fail there), `fillDefsElement`'s one-def-per-shape rule (`none` means no
  hatch, not an empty one) and "geometry comes from the caller" (the frame is derived from
  `bounds`). Two gotchas learned: the page **must** be named `index.html`, because
  `scripts/serve.mjs` answers `/` only for that name (a `markup.html` gave a 404 and a 120 s
  webServer timeout), and Chromium lowercases SVG `tagName` values (`lineargradient`), so compare
  the lowered form.
- **Every render-class wait uses `RENDER_TIMEOUT_MS` (15 s), never Playwright's 5 s default** (owner
  approved 2026-10-31, T4). The last two 5 s holds were the pyramid's `visibleBox` (used by
  `selectLayer`) and `theme-style.spec.ts`'s `--accent` poll — both wait on a re-render that happens
  _after_ fonts load, so both were boot-budget waits wearing geometry/colour errors' clothes.
  Pyramid measured 1.9 min quiet and 2.2 min under load after the change, 219 green in both. This
  must not be mistaken for a render fix: if `visibleBox` ever exhausts 15 s, the render is the
  problem.
- **T6 closed 2026-10-31, and the diagnosis was the same class twice over.** The Firefox "preview
  blob was not revoked" red was _not_ a revoke bug: `export.spec.ts` asserted `#svg-preview-img` is
  visible within the 5 s default, and under load the dialog's debounced async preview had not landed
  yet — so the test never reached the revoke check. Fixed by giving both preview waits
  `RENDER_TIMEOUT_MS` **and** polling the spy (`expect.poll(revoked)`) instead of reading it once,
  because `close` is dispatched as a task _after_ the dialog hides. Verified 48/48 on Firefox with
  `--repeat-each=8` while a repo-wide typecheck loaded the machine; 1 failure reproduced before the
  change, at the preview-visible step.
- **Every boot wait uses `RENDER_TIMEOUT_MS` (15 s), never Playwright's 5 s default.** A red of the
  form `expect(locator).toBeVisible()` → "element(s) not found" inside `gotoApp`/`waitForGraph` is a
  **boot** failure, not a mis-aimed click: it is raised before the test's own assertions run.
  `trace: 'retain-on-failure'` is already on, so decide from the artefact rather than theorising.
- **Element `click()` on the Shift graph** (probed 2026-10-31 on both engines): every control
  survives a real click except `[data-curve-add]`, which still times out on Firefox because its
  handler replaces the SVG inside its own pointerdown. The suite keeps driving the graph with
  `mouseClick`/`dragElement` — trusted input, no actionability re-checks, and what a user does —
  while the header buttons take ordinary clicks (`openHeaderMenu`). `quarantine.spec.ts` is deleted:
  its assertions live in `events.spec.ts` and `theme-style.spec.ts`.
- **Shared pointer helpers live in `@repo/e2e-support`:** `elementCentre`, `mouseClick`,
  `mouseDrag`, `dragRange(page, locator, from, to)` (fractions of a track's width), `dragElement`,
  `clickRevealedBadge`, `numberAttribute`. App helpers import and re-export what their specs use —
  do not fork them again.
- **A failed copy must look failed.** `createShareMenu` awaits the app's `prepare()` (encode +
  `history.replaceState`, rate-limited in Firefox) inside the same `try` as the clipboard write, so
  a rejected URL write flashes "Copy failed". Do not move that `await` back out: outside the `try`
  it abandoned the handler silently and the button kept saying "Copy link", indistinguishable from a
  copy still in progress. Pinned by a `boot-url` test that stubs `replaceState` to throw.
- **`tests/unit/setup.ts` must stay** in each app's `vitest.config.ts` (never per-test): `node` has
  no `document`, and `@repo/svg`'s `textWidth` needs the null-context stub to take its `length * 8`
  branch, which keeps geometry assertions exact. The stub throws for any element but `<canvas>`: if
  a module starts needing real DOM, it belongs in the GUI tier. `packages/ui` and `packages/theme`
  stub their own globals per test (`vi.stubGlobal` + `vi.unstubAllGlobals`) with the stub state
  inside a factory function (the module-level `let` rule again) — `theme` is the template for a
  DOM-touching module that is still "nearly pure".
- **Playwright** builds and serves through `node ../../scripts/serve.mjs dist/web <port>`; first
  paint is gated on fonts, so `gotoApp` waits for `document.fonts.status === 'loaded'` plus painted
  paths. Every suite pins DPI to 1 (`deviceScaleFactor`, chromium's `--force-device-scale-factor`
  and the Firefox `layout.css.devPixelsPerPx` pref) because a scaled monitor would rescale
  screenshots instead of failing loudly. The pin must stay in step with the 1x baselines.
- **Both suites reuse the browser context** (`use.reuseContext: true`): tearing a Firefox window
  down once per test is what reds a run on Windows (`aWindow.__SSi is undefined` in fixture
  teardown). Isolation is free (Playwright resets the page to `about:blank` and clears storage) —
  but seeding happens _after_ the first boot plus a reload, never in an init script (it outlives its
  test), and page-level spies install once per page behind a `WeakSet`.
- **Export specs assert the exported blob, not Playwright's `download` event** (Firefox drops it
  while the app is provably correct): `captureDownloads` re-wraps `click` on `HTMLElement.prototype`
  — the anchor prototype has no own `click` — and reads the bytes back from the object URL.
  `packages/ui/src/export.ts` keeps that URL alive for 60 s for the same reason; do not shorten it.
- **`tests/e2e/helpers.ts` gotchas:** a style switch renders twice (poll for boxes); a layer's
  centre is its label chip; the canvas is rebuilt every render, so use `page.mouse` and never cache
  a locator; the URL write is debounced (wait for `<html data-url-state="current">`, never for the
  hash to change); Firefox cannot grant `clipboard-read` (spy it); the SVG export starts with an XML
  declaration, not `<svg>`.
- **The URL is a debounce plus an async encode, so "the hash changed" is a window, not a fact.** The
  shell mirrors `createUrlSync` onto `<html data-url-state>`; `gotoApp` waits for `current` (no test
  starts or ends mid-write) and the hash helpers gate on the same state. Never reintroduce a bare
  `location.hash` poll with a timeout — it cannot tell "still coming" from "never happened".
- **One unexplained red (T17):** the inline editor's multi-line `fill` once left the boot value plus
  the typed text, as if a re-created editor had undone it. 160 repeats did not reproduce it. If it
  recurs, assert the value immediately after the fill and re-fill, and suspect the editor being
  re-created after `start()`.
