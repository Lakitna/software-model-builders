# Tests

Index and rules: `model-builders.md`. Site-wide shape, pyramid detail.

- **Three tiers.** `packages/*/tests/unit` and `apps/*/tests/unit` are the component tier (vitest,
  `node` environment, `include: ['tests/unit/**/*.test.ts']`); `apps/*/tests/e2e` and
  `packages/ui/tests/e2e` are the GUI tier (Playwright); `tests/site` is the assembled-site tier.
  Every package and app carries `tests/REQUIREMENTS.md`, so "no test tier" is a recorded decision
  rather than a gap.
- **A requirement costs maintenance, so it lives once** (owner, 2026-10-31). When a package owns a
  behaviour, the app's `tests/REQUIREMENTS.md` **cites** it on one line (`REQ-pkg-ui-10`) and keeps
  only what the app adds — never a restated paragraph, and no "delegated contracts" table
  duplicating the citations. A `REQUIREMENTS.md` holds **requirements only**: no preamble, tiers
  table, traceability matrix or policy notes (they were most of each file's context cost and went
  stale). The link to the tests is one-way — a test's `describe`/`it` name carries the id, so grep
  is the mapping. Ids stay stable; retiring one deletes its entry and its tests.
- **Id scheme** (owner, 2026-10-31): `REQ-NN` = generic (repo-root file only), `REQ-app-<name>-NN`,
  `REQ-pkg-<name>-NN`, where `<name>` is the short tag in the doc's H1 (`pyr`, `slr`, `ui`,
  `buildcfg`, `eslintcfg`, `testcfg`, `tscfg`, `e2e`). Docs are numbered without gaps; app ids were
  renumbered once during the 2026-10-31 sweep and must never be again.
- **`pnpm verify:requirements` checks both directions** (2026-10-31): a cited id must be declared
  exactly once, and a declared id in a package that owns a test tier must be cited by a test — so
  `grep <id>` _is_ the answer to "is this tested?". Two exceptions are named in the script:
  `REQ-pkg-fonts-02` (enforced by `pnpm verify:dist`) and `REQ-pkg-svg-05` (waiting on T19). A
  package with neither `vitest.config.ts` nor `playwright.config.ts` is exempt by construction. Last
  audit: 76 declared, 53 cited, none dangling.
- **`@repo/theme` has a node test tier** (2026-10-31): `tests/unit/theme.test.ts` stubs `document`,
  `localStorage` and `matchMedia` with `vi.stubGlobal`, so the two paths no app spec can reach —
  storage that throws (private mode) and a stored value nobody recognises — are pinned in the
  cheapest tier. It is the template for any other DOM-touching module that still qualifies as
  "nearly pure".
- **App-shell requirements live at the repo root** (2026-10-31): `REQUIREMENTS.md` holds
  `REQ-01 … REQ-09` — theme control, style menu, toolbar/history, keyboard, sharing, export dialogs,
  chrome accessibility, WYSIWYG canvas sizing and the baseline policy — because both builder apps
  inherit them from `app-shell.html` and its modules. An app doc cites a shell id and lists only
  what it does differently; a spec that proves the shell carries the plain id in its `describe` name
  instead of an app id. A second generic document would have to take a tag of its own.
- **One unexplained red: the inline editor's `fill`.** 2026-10-31, chromium: `inline-editor.spec.ts`
  → "Enter is a line break in a multi-line field…" failed once with the textarea holding the boot
  value plus the typed text, as if `fill('first')` had been undone by a re-created editor. **160
  repeats did not reproduce it** (`--repeat-each=20`), nor did the full runs either side. If it
  recurs: assert the value immediately after the fill and re-fill, and suspect the editor being
  re-created after `start()` (T17's analysis).
- **Element `click()` on the Shift graph** (probed 2026-10-31 on both engines, then retired): every
  control survives a real `element.click()` except `[data-curve-add]`, which still times out on
  Firefox (3 s; chromium fine) because the handler replaces the SVG inside its own pointerdown. The
  suite keeps driving the graph with `mouseClick`/`dragElement` — trusted input, no actionability
  re-checks, and what a user does — while the header buttons take ordinary clicks
  (`openHeaderMenu`). `quarantine.spec.ts` is deleted (T15/T16): the double-fire it guarded no
  longer reproduces, its event-add assertion now lives in `events.spec.ts` (one real click, exactly
  one event), and the header open/close assertion lives in `theme-style.spec.ts`.
- **A component gets a package-level browser tier** (2026-10-30: the colour picker, then the inline
  text editor). `packages/ui` owns the contract — node tests for the pure rules, and under
  `tests/e2e/` ONE page plus ONE bundle entry per component (both listed in `tsdown.config.ts`; the
  chrome custom properties they share are `tests/e2e/chrome.ts`). The apps' specs keep wiring only:
  what the app paints, what its toolbar must survive, which model field a `data-edit-field` resolves
  to, what a commit does to the URL or history, how a multi-line value is drawn. Move the next
  component (T9/T10 in `TASKS.md`) the same way — the harness, not the spec, is the reusable part.
- **A package e2e spec opens ONE page for the whole file** (2026-10-30). A browser context per test
  was the most expensive part of the component tier, so each harness has a `#reset` control that
  rebuilds its fixture and zeroes its counters; `beforeEach` clicks it and the harness's log line is
  the completion signal. Two traps: a module-level `let page` assigned in `beforeAll` trips
  `unicorn/no-top-level-assignment-in-function` (the page lives behind a `shared` holder plus a
  `harness()` accessor), and a worker-scoped Playwright fixture may not depend on `baseURL` (it is
  test-scoped). The picker commits one task after the dismissing press, so its reset has to run on
  the task after that. The package config also sets `fullyParallel: false` (owner's decision,
  2026-10-30): the suite opens one browser per worker, so serial keeps the whole component tier on a
  single browser. Single runs measured 9.8 s (parallel) vs 11.0 s (serial) — inside the noise, so
  keep the owner's setting rather than re-litigating it.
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
- **TEST COST DISCIPLINE (owner rule, 2026-10-30).** A test is a cost, not a free assertion, and an
  app e2e test is the most expensive kind — so weigh every one against the budget before keeping or
  adding it; "it happens to pass here" is not a reason to keep it. Preference order for any new
  assertion: **unit → package-level component e2e → app e2e**, and a new intermediary tier is
  allowed when it buys budget back. The other half is about _running_ them: only when code changed,
  only the affected project or spec while working, and ONE full regression at the end of a feature
  or plan. Never gate twice — on 2026-10-30 running both app suites and then the whole-repo gate
  that re-runs them cost the owner ~4 minutes for nothing.
- **Measured 2026-10-30** (after the visual-suite consolidation, the engine-parity test and the
  picker contract moving into `packages/ui`): graph **1.8 min** (223 passed), pyramid **1.8 min**
  (233 passed), package component suite (two components, one engine) **6–12 s**. Both visual suites
  run one boot per style/preset with the theme toggled inside the test (the toggle only swaps CSS
  vars, so pixels are identical to booting in that theme — verified against the committed
  baselines), and each app has ONE Chromium-only cross-engine comparison over its committed
  baselines. **The budget is absolute: under 2 minutes on this machine, whatever else is running.**
  That is why the only reliable way to meet it is to remove work, never to hope for a quiet box or
  to widen a threshold. Remaining levers, in order of leverage: delete overlapping specs, one boot
  per page state, more package-level component suites (T8–T10), and pushing assertions down to unit.
  Next target: **1.5 min per app**, now that the package suite owns the picker contract.
- **`net::ERR_NETWORK_IO_SUSPENDED` plus 180 s `browserType.launch` timeouts mean the machine
  slept**, not that the suite regressed (2026-10-30: a full `pnpm test` reported 12 pyramid timeouts
  over a "2.1 h" run; every one passed in an isolated re-run). Re-run the failing suite before
  touching anything.
- **Shared pointer helpers live in `@repo/e2e-support`** (2026-10-30): `elementCentre`,
  `mouseClick`, `mouseDrag`, `dragRange(page, locator, from, to)` (fractions of a track's width),
  `dragElement`, `clickRevealedBadge`, `numberAttribute`. App helpers import them and re-export what
  their specs use; do not fork them again. `dragRange` exists because the same three-step slider
  drag was written by hand in four places. Nothing under a `src/` may import the package — that
  requirement (`REQ-pkg-e2e-06`) is enforced by `.dependency-cruiser.mjs` rule
  `no-src-into-e2e-support`, not by prose (2026-10-31: proved by a temporary `src/` import, which
  `pnpm boundaries` rejected).
- **One 5 s wait is still below the boot budget, and it is the usual catch point:** the pyramid's
  `visibleBox` (`apps/test-pyramid/tests/e2e/helpers.ts`, used by `selectLayer`) polls a bounding
  box for 5000 ms. Observed 2026-10-30: three consecutive load-heavy full runs each produced ONE
  different Firefox red (`hue-track` poll, `Layer 0 never received a bounding box`, PNG preview blob
  revoke), each green in isolation and on the re-run — so they are not regressions, but this timeout
  is where a slow first paint is most likely to surface. Raising it is a TEST change and needs the
  owner; do not widen it to hide a real render defect. Filed as **T4** (the `visibleBox` budget) and
  **T6** (the preview-blob revoke, the one signature a boot wait does not explain) in `TASKS.md`.
  **T5** (render polls inside the picker specs) is spent: the poll it named was deleted with the
  `PLAN2.md` U5/U6 trim and the picker contract now runs Chromium-only in `packages/ui`, so re-check
  the rule against the specs rather than looking for that test.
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
