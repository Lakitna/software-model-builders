# Requirements - tool-e2e-support

### REQ-tool-e2e-support-01 — Booting an app is one deterministic wait

- `createGotoApp(waitForReady)` loads a URL (or a hash / stored values) and returns only once the
  app is ready: the app's fonts resolved, model painted, and
  `document.documentElement.dataset.urlState` is `current`. A test never starts or ends mid-write.
  Screenshot targets get one more wait on top of this — see REQ-tool-e2e-support-09.
- Storage seeding is "load, write, reload" in one call, because an app only reads its preferences at
  boot.
- A goto whose resolved target is the document already displayed still loads it: `createGotoApp`
  leaves the document first when origin, pathname and search match, because a same-URL or
  fragment-only navigation is same-document and never boots the app.

### REQ-tool-e2e-support-02 — Reading the URL never polls blindly

- `currentHash` / `settledHash` / `waitForHash` / `waitForHashContaining` / `waitForHashChange` wait
  for a landed hash or for a predicate; none of them polls `location.hash` on a timer.

### REQ-tool-e2e-support-03 — Clipboard capture

- `spyOnClipboardWrites` installs once per page and records what the app wrote, working around
  Firefox's clipboard limitation without pretending the write succeeded.

### REQ-tool-e2e-support-04 — Pointer helpers use real input

- `elementCentre`, `mouseClick`, `mouseDrag`, `dragElement` and `clickRevealedBadge` drive the real
  mouse: a test that synthesises events would hide exactly the defects these suites exist to catch.

### REQ-tool-e2e-support-05 — The colour picker's entry points

- `colorTrigger`, `openColorPicker`, `pickColor`, `pickAlpha` and `commitColorPicker` name the
  picker's stable contract (the trigger's accessible label, `Enter`/`Escape` committing) so a spec
  never hardcodes a selector the component owns.

### REQ-tool-e2e-support-06 — No production import

- Nothing under an app's, package's or tool's `src/` may import this package (this package's own
  `tools/e2e-support/src/` is excluded): it is a devDependency of the suites only.

### REQ-tool-e2e-support-07 — Cross-engine baselines are compared once

- `compareEngines(page, comparison)` reads two engines' committed baselines from disk, decodes them
  in one page and reports, per image, whether the sizes agree and what fraction of pixels moved by
  more than the channel threshold. It returns data and asserts nothing: the calling spec owns the
  thresholds and the failure message, so a red still names the app's own screenshot.
- A spec supplies its own `__screenshots__` root and folder name, so the helper knows nothing about
  which app it is comparing.

### REQ-tool-e2e-support-08 — Toolbar controls are found by name

- `presetPicker` / `applyPreset` locate the preset picker by `createPresetPicker`'s accessible name
  (`Use preset`), never by a positional `<select>` index. Both builders applied a preset with their
  own copy of the call; a new builder re-exports this one.
- The helper runs inside the apps' suites, so this id is proven there rather than by a test in this
  package's `tests/` (the package's own page-only suite proves the page-only config shape and its
  file-to-file proofs — the comparator's fixed fixtures, the settle wait and the encode hold — not
  the toolbar helpers); `tests/workspace/contract/app-e2e-shell.test.ts` proves the registration
  side.

### REQ-tool-e2e-support-09 — A baseline is only taken from a settled canvas

- `waitForSettled(page, selector)` returns only once no font is in flight (`document.fonts.ready`,
  re-checked as `document.fonts.status` inside the frame loop) and the element's box has been
  identical for three consecutive animation frames.
- It is never called on its own for a capture: the capture that follows it is
  `expectSettledScreenshot` (REQ-tool-e2e-support-10), which owns the pair for every baseline in
  every builder. The one direct call is the failing-capable proof in
  `tools/e2e-support/tests/e2e/settle.spec.ts`: a test-owned `#settle-harness` div whose height
  animates from `100px` to `200px` over ~300 ms. A fonts-only wait reads an intermediate height; the
  frame loop reads the final `200`, and nothing is captured. The proof runs on the page-only suite's
  `about:blank` document and boots no app.
- A canvas whose height follows its content is not a fixed box: a builder's style supplies the
  chrome font (`--font-ui`), the app writes it onto the root _before_ it paints, and the page frame
  above the canvas reflows when that face lands — so the box a screenshot is clipped to can move
  after the first paint.

### REQ-tool-e2e-support-10 — A baseline is captured, not re-settled

- `expectSettledScreenshot(page, canvas, name)` is the one capture every baseline goes through:
  `waitForSettled` proves the canvas is settled, then a plain page screenshot clipped to the
  element's document box (`fullPage`, animations disabled) is compared with `name` through
  `toMatchSnapshot`. The tolerance is the suite's `expect.toMatchSnapshot.maxDiffPixels`; the file
  is the same `snapshotPathTemplate` path a `toHaveScreenshot` would have used.
- `toHaveScreenshot` is not used for a baseline: it re-proves element stability itself inside its
  own 5 s budget, which is a second, weaker copy of a wait that already succeeded. Under the load a
  full GUI tier creates, Firefox stops answering the driver for seconds while the page is provably
  still (constant box, frames serviced, zero pixel diff); that budget cannot survive it and the red
  names neither the cause nor the app.
- `describeStyleBaselines` captures through it, and each app's own preset/marker shots call it
  directly — never `waitForSettled` followed by `toHaveScreenshot`.

### REQ-tool-e2e-support-11 — The next encode is held open, once

- `holdNextEncode(page, { delayMs, when })` patches `Response.prototype.arrayBuffer` so the first
  async encode after installation is held for `delayMs` and every later one passes straight through.
  That widens the app's `data-url-state=pending` window without touching `history.replaceState`,
  which the URL write does not await.
- `when: 'before-boot'` installs the hold as an init script, so it covers the app's boot write
  before the document exists; the default `'live'` patches the current document, so the next write
  after the call is the held one.
- Proven in this package's page-only suite (`encode-hold.spec.ts`), which reads two `Response`s and
  asserts the held first read resolves after the untouched second one.
