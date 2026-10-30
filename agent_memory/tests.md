# Tests

Index and rules: `model-builders.md`. Site-wide shape, pyramid detail.

- **Three tiers.** `packages/*/tests` and `apps/*/tests/unit` are the component tier (vitest, `node`
  environment). `apps/*/tests/e2e` is the GUI tier (Playwright, chromium + firefox). `tests/site` is
  the assembled-site tier. Contract and REQ→spec matrix: `tests/REQUIREMENTS.md`.
- **Boundary rule (owner's, standing):** if an assertion is pure logic, it is a **unit** test — and
  when an existing e2e test can be expressed as one, convert it and delete the e2e test. A browser
  is only for what a browser uniquely proves: painting, pointer input, real storage, real blobs.
  That is why geometry, the fill menu's contents, style precedence, URL writing and export sizing
  are units now; the app suites keep one interaction test each to prove the wiring still reaches
  those modules. Test hooks in `src/` are `data-*` attributes; a unit `describe` may cite the
  `REQ-xx` it covers.
- **Scripts:** `test` = unit then e2e; `test:unit:watch`; `test:e2e:update` (re-seeds baselines);
  `typecheck` runs all three projects — `typecheck:src`, `typecheck:config`, `typecheck:tests`. Site
  suite: `pnpm test:site` (assembles `dist/` first).
- **`tests/unit/setup.ts` must stay** in each app's `vitest.config.ts` (never per-test): `node` has
  no `document`, and `@repo/svg`'s `textWidth` needs the null-context stub to take its `length * 8`
  branch, which keeps geometry assertions exact. The stub throws for any element but `<canvas>`: if
  a module under test starts needing real DOM, that module belongs in the GUI tier instead.
- **`packages/ui` tests stub their own globals per test** (`vi.stubGlobal` + `vi.unstubAllGlobals`
  in `afterEach`) and keep the stub state inside a factory function — a module-level `let` assigned
  from a function trips `unicorn/no-top-level-assignment-in-function`.
- **Playwright** builds and serves through `node ../../scripts/serve.mjs dist/web <port>`; first
  paint is gated on fonts, so `gotoApp` waits for `document.fonts.status === 'loaded'` plus painted
  paths. Every suite pins DPI to 1 — `deviceScaleFactor`, plus the chromium
  `--force-device-scale-factor` flag and the Firefox `layout.css.devPixelsPerPx` pref in the app
  suites — because a scaled monitor would otherwise rescale every screenshot instead of failing
  loudly. The pin must stay in step with the committed baselines, which are 1x.
- **Both suites reuse the browser context** (`use.reuseContext: true`): tearing a Firefox window
  down once per test is what reds a full run on Windows (`Browser.removeBrowserContext` →
  `_maybeDontRestoreTabs … aWindow.__SSi is undefined`, thrown in fixture teardown after a passing
  test). Playwright resets the reused page to `about:blank` and clears storage between tests, so
  isolation is free — but seeding must happen _after_ the first boot plus a reload, never in an init
  script (it outlives its test), and page-level spies install once per page behind a `WeakSet`.
- **Export specs assert the exported blob, not Playwright's `download` event.** Firefox drops that
  event often enough to red a run while the app is provably correct (the anchor click is inside the
  live user gesture); `captureDownloads` re-wraps `click` on `HTMLAnchorElement.prototype` in-page
  (the descriptor is read from `HTMLElement.prototype` — the anchor prototype has no own `click`)
  and reads the bytes back from the object URL. `packages/ui/src/export.ts` keeps that URL alive for
  60 s for the same reason — do not shorten it.
- **`tests/e2e/helpers.ts` gotchas:** a style switch renders twice (poll for boxes); a layer's
  centre is its label chip; seed `localStorage` after the first boot then reload (a page-level init
  script outlives its test); the canvas is rebuilt every render, so use `page.mouse` and never cache
  a locator; the URL write is debounced (wait for `<html data-url-state="current">`, never for the
  hash to change); Firefox cannot grant `clipboard-read` (spy it); the SVG export starts with an XML
  declaration, not `<svg>`.
- **The URL is a debounce plus an async encode, so "the hash changed" is a window, not a fact.** The
  shell mirrors `createUrlSync` onto `<html data-url-state>`; `gotoApp` waits for `current` (so no
  test starts or ends mid-write) and the hash helpers gate on the same state. Never reintroduce a
  bare `location.hash` poll with a timeout: it cannot tell "the write is still coming" from "the
  write never happened", which is what made the GUI tier intermittently red on a full gate run.
- **Storage keys are site-wide:** `model-builders:theme`, `model-builders:style`,
  `model-builders:png-export`, `model-builders:svg-export`.
- **Site suite** (`tests/site/`, port 8090) guards the seams: landing links, subpaths, each
  builder's single back link to the landing page, a cold share link (a fresh boot writes no `#p=`),
  `#s=` on cold load, 404, subpath asset loading, and cross-builder preference persistence. A style
  in the **URL** deliberately does not overwrite the stored preference — only a menu choice
  persists.
- **Visual baselines** live in `apps/*/tests/e2e/__screenshots__/<project>/`. The pyramid captures
  its intrinsic-size `<svg>`; the graph captures the fluid `#graph-container`, whose height is
  whatever the chrome above it leaves, so any header change moves that crop (the old nav-bar
  workaround is gone — the nav was removed and the baselines match again). Never reseed to make a
  red test green — only for an intentional visual change, in its own commit.
- All seven styles run through the functional specs (parameterised). Not covered by design:
  load/performance, coverage thresholds. `typography.roles[].family` is a _quoted_ CSS token while
  `typography.fonts` holds bare names — unquote before comparing.
- **E2E BUDGET (owner rule, 2026-10-30): ≤ 2 minutes per app for the whole GUI tier** (both
  engines). When a suite goes over, earn the time back in this order: delete redundant/overlapping
  specs, cut startup (fewer boots — merge what shares one page state), move what a unit test can
  prove down to the unit tier, merge similar specs while keeping them readable. Asking first is
  required for a _different_ approach (e.g. one engine for engine-agnostic specs); raising the
  worker count is not a lever. Never park a test inventory in `agent_memory/` — the rule lives here,
  the specs are the list.
- **Measured 2026-10-30** (after the visual-suite consolidation + the pyramid's engine-parity test):
  graph **1.9–2.3 min** (237 passed), pyramid **2.5–2.6 min** (277 passed). Both visual suites run
  one boot per style/preset with the theme toggled inside the test (the toggle only swaps CSS vars,
  so pixels are identical to booting in that theme — verified against the committed baselines), and
  each app has ONE Chromium-only cross-engine comparison over its committed baselines. **The budget
  is absolute: under 2 minutes on this machine, whatever else is running.** The measured spread
  (graph 1.9 min quiet, 2.3 min while builds ran) is why the only reliable way to meet it is to
  remove work, never to hope for a quiet box or to widen a threshold. Owner-sanctioned levers, in
  order of leverage: a component-test layer (browser, one component, never the full GUI); moving the
  shared picker contract into a package-level e2e (30 s package budget; app budgets then 1.5 min —
  the picker is ONE component whose DOM contract is currently paid for twice); and pushing more
  assertions down to unit. The pyramid's remaining cost is `color-picker` (58 executions, ~164 s of
  worker time), then `fills` (97 s), `theme-style` (72 s), `toolbar` (50 s) — that is T7.
- **Shared pointer helpers live in `@repo/e2e-support`** (2026-10-30): `elementCentre`,
  `mouseClick`, `mouseDrag`, `dragRange(page, locator, from, to)` (fractions of a track's width),
  `dragElement`, `clickRevealedBadge`, `numberAttribute`. App helpers import them and re-export what
  their specs use; do not fork them again. `dragRange` exists because the same three-step slider
  drag was written by hand in four places.
- **One 5 s wait is still below the boot budget, and it is the usual catch point:** the pyramid's
  `visibleBox` (`apps/test-pyramid/tests/e2e/helpers.ts`, used by `selectLayer`) polls a bounding
  box for 5000 ms. Observed 2026-10-30: three consecutive load-heavy full runs each produced ONE
  different Firefox red (`hue-track` poll, `Layer 0 never received a bounding box`, PNG preview blob
  revoke), each green in isolation and on the re-run — so they are not regressions, but this timeout
  is where a slow first paint is most likely to surface. Raising it is a TEST change and needs the
  owner; do not widen it to hide a real render defect. Filed as **T4** (the `visibleBox` budget),
  **T5** (render polls inside the picker specs) and **T6** (the preview-blob revoke, the one
  signature a boot wait does not explain) in `TASKS.md`.
- **Every boot wait uses `RENDER_TIMEOUT_MS` (15 s), never Playwright's 5 s default.** A red of the
  form `expect(locator).toBeVisible()` → "element(s) not found" inside `gotoApp`/`waitForGraph` is a
  **boot** failure, not a mis-aimed click: it is raised before the test's own assertions run. That
  mismatch is how a slow Firefox boot once surfaced as a bare "not found"; both apps now wait the
  documented 15 s. If such a red returns, read the retained trace (document painted? fonts loading?
  how long did the wait run?) before theorising — `trace: 'retain-on-failure'` is already on. Its
  one historical appearance was never reproduced in 1,056 executions and its three hypotheses
  (vacuous fonts gate, slow first paint, focus-dependent clipboard) were each refuted by
  measurement; decide from the new artefact, not from that history.
- **A failed copy must look failed.** `createShareMenu` awaits the app's `prepare()` (encode +
  `history.replaceState`, rate-limited in Firefox) inside the same `try` as the clipboard write, so
  a rejected URL write flashes "Copy failed". Do not move that `await` back out: outside the `try`
  it abandoned the handler silently and the button kept saying "Copy link", which is
  indistinguishable from a copy still in progress. Pinned by a `boot-url` test that stubs
  `replaceState` to throw.
