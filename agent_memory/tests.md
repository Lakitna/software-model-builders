# Tests

Part of the builder memory set — index and working rules in `model-builders.md`. Inherited from the
`test-pyramid-builder` repo at Phase 1 (2026-10-22); see the index table for what is site-wide vs
app-specific.

## Tiers (added 2026-10-20)

- Two tiers, same layout as `C:\code\shift-left-right-builder`: `tests/unit` (vitest) and
  `tests/e2e` (Playwright, chromium + firefox). Requirements and the REQ→spec matrix:
  `tests/REQUIREMENTS.md`. Defects follow the not-fixed-inline rule in `model-builders.md`.
- Boundary rule: `tests/unit` holds module contracts (types, invariants, validation, geometry) in
  the `node` environment; `tests/e2e` drives the BUILT app for user-visible behaviour. `editor.ts`,
  `index.ts` and the DOM half of `theme.ts` / `style-state.ts` / `fonts.ts` are covered only by
  Playwright — do not unit-test them twice. Test hooks in `src/` are `data-*` attributes only, and a
  unit `describe` may cite the `REQ-xx` whose internals it covers.
- `npm test` = `test:unit` then `test:e2e`. Also `test:unit:watch`, `test:e2e:update` (re-seeds
  visual baselines), `typecheck:tests` (`tsc -p tests/tsconfig.json`), `typecheck:config`
  (`tsc -p tsconfig.node.json`).
- Site-level e2e (`tests/site/`, root `playwright.config.ts`, port **8090**): landing links, the
  `/test-pyramid/` and `/shift-left-right/` subpaths, nav round-trips, a cold pyramid share link
  (produced by the share action — a fresh boot writes no `#p=`), `#s=` winning on cold load, and
  D8 persistence. Persistence nuance the spec encodes: a style in the **URL** deliberately does not
  overwrite the stored preference — only a menu choice persists and therefore travels between
  builders. The suite's `webServer` assembles `dist/` first, so it always tests a real build.
- Component tier runs in the `node` environment. `tests/unit/setup.ts` installs a `document` stub
  whose canvas `getContext` returns `null` — `@repo/svg`'s `textWidth()` takes its `length * 8`
  fallback (lazily, on first measure; `node` has no `document` at all), which makes geometry
  assertions exact.
- Playwright builds and serves via the shared root server
  (`node ../../scripts/serve.mjs dist/web <port>`, no dev server). First paint is gated on fonts, so
  `gotoApp` waits for `document.fonts.status === 'loaded'` plus painted paths.
- Gotchas encoded in `tests/e2e/helpers.ts`: a style switch renders TWICE (immediately, then after
  fonts load) so poll for bounding boxes; the centre of a layer is its label chip (click a quarter
  of the way down to select); `localStorage` is seeded by clearing + writing after the first boot
  and then reloading (an init script would outlive the test — the page is reused); the canvas
  re-renders on `pointerdown` and is rebuilt on every render, so use `page.mouse` and never cache a
  locator across an action. The URL write is debounced (`URL_SYNC_DELAY_MS = 250`) via
  `history.replaceState` — wait for `#p=`. Firefox cannot grant `clipboard-read` (spy it) and times
  out first under worker contention. The SVG export starts with an XML declaration, not `<svg>`.
- Storage keys (D8, unified site-wide since Phase 2): `model-builders:theme`,
  `model-builders:style`, `model-builders:png-export`, `model-builders:svg-export`. No migration
  from the old per-app keys (deliberate exception).
- Visual baselines: seeded per app in `tests/e2e/__screenshots__/<project>/`. `toHaveScreenshot`
  targets the canvas container, so a chrome change that resizes the layout shifts every image —
  2026-10-22 (Phase 3): the cross-builder nav added ~32px of chrome and the shift container went
  913→914px, so the shift baselines were reseeded deliberately
  (`playwright test visual --update-snapshots`; content otherwise identical). Reseed only for
  intentional changes, and say so here.
- Since Phase 2 the canvas context is grabbed **lazily** inside `@repo/svg`'s `textWidth`, not at
  module load — but `tests/unit/setup.ts` must STILL stay in `vitest.config.ts` (never per-test):
  `node` has no `document` at all, and the null-context branch is what keeps geometry assertions
  exact. `style-state.ts` keeps module-level state — reset modules between tests if DOM tests are
  ever added.
- All seven styles run through the functional specs (parameterised), not a representative subset.
  Not covered by design: load/performance, coverage thresholds, CI provider config.
- Working agreement: a red test is either a regression or a requirement change — decide which before
  touching it. REQ ids stay stable; retiring one deletes its entry and its tests together.
- `typography.roles[].family` is a QUOTED CSS token (`"'Patrick Hand'"`) while `typography.fonts`
  lists bare names (`'Patrick Hand'`). Unquote before comparing.
- Visual baselines: `tests/e2e/__screenshots__/{chromium,firefox}/visual.spec.ts/` — 7 styles × 2
  themes. Re-seed deliberately, never during a refactor.
- DPI is pinned in `playwright.config.ts` (2026-10-21): `use.deviceScaleFactor: 1`, plus chromium
  `launchOptions.args: ['--force-device-scale-factor=1']` and firefox
  `firefoxUserPrefs { 'layout.css.devPixelsPerPx': '1', 'widget.windows.window_occlusion_tracking.enabled': false }`.
  Without this, a monitor scaled to 125%/150% shifts every screenshot diff. Do not remove —
  baselines are captured at DPR 1.
- Context teardown (2026-10-22): the headed-Firefox failures were all
  `Tearing down "context" exceeded the test timeout` — no assertion failed, and two of the five
  bodies only read bounding boxes. Firefox closes a context with `Browser.removeBrowserContext`,
  i.e. it destroys a real window; that teardown is what stalls. Fixed structurally in
  `playwright.config.ts` with `use.reuseContext: true`: one context/window per worker, reset between
  tests (`resetForReuse` → `about:blank` + storage cleared for every visited origin). Consequences
  the helpers encode: `gotoApp` seeds `localStorage` AFTER the first boot and then reloads (never an
  init script — a page-level init script outlives its test), and the `spyOn*` helpers install their
  init script once per page via `WeakSet` because the page is reused. `layers.spec.ts` releases the
  mouse in a `finally`: a pointer left down now leaks into the NEXT test as well.
