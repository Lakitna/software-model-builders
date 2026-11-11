# Requirements — pkg-e2e

### REQ-pkg-e2e-01 — Booting an app is one deterministic wait

- `createGotoApp(waitForReady)` loads a URL (or a hash / stored values) and returns only once the
  app is ready: the app's fonts resolved, model painted, and
  `document.documentElement.dataset.urlState` is `current`. A test never starts or ends mid-write.
  Screenshot targets get one more wait on top of this — see REQ-pkg-e2e-09.
- Storage seeding is "load, write, reload" in one call, because an app only reads its preferences at
  boot.

### REQ-pkg-e2e-02 — Reading the URL never polls blindly

- `currentHash` / `settledHash` / `waitForHash` / `waitForHashContaining` / `waitForHashChange` wait
  for a landed hash or for a predicate; none of them polls `location.hash` on a timer.

### REQ-pkg-e2e-03 — Clipboard capture

- `spyOnClipboardWrites` installs once per page and records what the app wrote, working around
  Firefox's clipboard limitation without pretending the write succeeded.

### REQ-pkg-e2e-04 — Pointer helpers use real input

- `elementCentre`, `mouseClick`, `mouseDrag`, `dragRange`, `dragElement` and `clickRevealedBadge`
  drive the real mouse: a test that synthesises events would hide exactly the defects these suites
  exist to catch.

### REQ-pkg-e2e-05 — The colour picker's entry points

- `colorTrigger`, `openColorPicker`, `pickColor`, `pickAlpha` and `commitColorPicker` name the
  picker's stable contract (the trigger's accessible label, `Enter`/`Escape` committing) so a spec
  never hardcodes a selector the component owns.

### REQ-pkg-e2e-06 — No production import

- Nothing under an app's `src/` may import this package: it is a devDependency of the suites only.

### REQ-pkg-e2e-07 — Cross-engine baselines are compared once

- `compareEngines(page, comparison)` reads two engines' committed baselines from disk, decodes them
  in one page and reports, per image, whether the sizes agree and what fraction of pixels moved by
  more than the channel threshold. It returns data and asserts nothing: the calling spec owns the
  thresholds and the failure message, so a red still names the app's own screenshot.
- A spec supplies its own `__screenshots__` root and folder name, so the helper knows nothing about
  which app it is comparing.

### REQ-pkg-e2e-08 — Toolbar controls are found by name

- `presetPicker` / `applyPreset` locate the preset picker by `createPresetPicker`'s accessible name
  (`Use preset`), never by a positional `<select>` index. Both builders applied a preset with their
  own copy of the call; a new builder re-exports this one.
- The package has no GUI suite of its own (its helpers run inside the apps' suites), so its ids are
  a recorded contract rather than cited from a `tests/` file; `app-e2e-shell.test.ts` in
  `@repo/typescript-config` proves the registration side.

### REQ-pkg-e2e-09 — A baseline is only taken from a settled canvas

- `waitForSettled(page, selector)` returns only once no font is in flight (`document.fonts.ready`,
  re-checked as `document.fonts.status` inside the frame loop) and the element's box has been
  identical for three consecutive animation frames.
- Every baseline screenshot in every builder goes through it first: `describeStyleBaselines` does it
  for the shared style loop, and each app's own preset/marker shots call it directly. Skipping it
  spends Playwright's 5 s element-stability budget instead, and the failure it produces ("waiting
  for element to be stable") names neither the cause nor the app.
- A canvas whose height follows its content is not a fixed box: a builder's style supplies the
  chrome font (`--font-ui`), the app writes it onto the root _before_ it paints, and the page frame
  above the canvas reflows when that face lands — so the box a screenshot is clipped to can move
  after the first paint.
