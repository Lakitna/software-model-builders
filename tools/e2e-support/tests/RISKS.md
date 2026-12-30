# Risks — e2e-support (`tools/e2e-support`)

The Playwright helpers every builder's GUI suite boots, waits, captures and compares through. The
package owns a page-only suite for proofs that need a page but no app, and it carries the page-only
config shape plus its file-to-file proofs: the comparator's fixed fixtures
(`REQ-tool-e2e-support-07`), the settle wait (`REQ-tool-e2e-support-09`), and the encode hold
(`REQ-tool-e2e-support-11`). The other helpers run inside the apps' suites too, so a `gui` row below
names the spec that carries it, in this package or an app's suite.

Medium+ totals: 20 tested · 1 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk                       | Tier   | Kind           | Status  |
| -------------------------- | ------ | -------------- | ------- |
| `RISK-tool-e2e-support-01` | high   | test-integrity | tested  |
| `RISK-tool-e2e-support-02` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-03` | high   | test-integrity | tested  |
| `RISK-tool-e2e-support-04` | high   | test-integrity | tested  |
| `RISK-tool-e2e-support-05` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-06` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-07` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-08` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-09` | medium | test-integrity | partial |
| `RISK-tool-e2e-support-10` | high   | test-integrity | tested  |
| `RISK-tool-e2e-support-11` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-12` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-13` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-14` | high   | test-integrity | tested  |
| `RISK-tool-e2e-support-15` | high   | test-integrity | tested  |
| `RISK-tool-e2e-support-16` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-17` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-18` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-19` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-20` | medium | test-integrity | tested  |
| `RISK-tool-e2e-support-21` | medium | test-integrity | tested  |

### RISK-tool-e2e-support-01 — A goto to the displayed URL boots nothing

| Field        | Value                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                            |
| Failure      | `createGotoApp` navigates to a URL that differs from the displayed one only in its fragment; Chromium treats it as a same-document navigation and the app never boots, so the spec asserts against the previous document. |
| Impact       | 4 (Major): every restore case can pass or fail against the wrong page; the test is no evidence of a boot.                                                                                                                 |
| Likelihood   | 2 (Unlikely): the app writes `#p=` after boot, so passing that hash back is an ordinary restore case. The guard was added after the failure was observed.                                                                 |
| Tier         | high                                                                                                                                                                                                                      |
| Requirements | `REQ-tool-e2e-support-01`                                                                                                                                                                                                 |
| Red if       | A second `gotoApp(page, { hash })` to the displayed origin/path leaves a page-local marker alive.                                                                                                                         |
| Mutation     | Delete the `about:blank` pre-navigation block from `createGotoApp`.                                                                                                                                                       |
| Verified     | read, 2026-12-09                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                    |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — "RISK-app-slr-01 boot, default model
  and URL restore > restores a shared model from #p="

### RISK-tool-e2e-support-02 — `gotoApp` resolves before the URL write lands

| Field        | Value                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                      |
| Failure      | `createGotoApp` returns after the app is painted but before `document.documentElement.dataset.urlState` is `current`, so a spec that reads the hash immediately sees a pending or previous write and treats it as the app's answer. |
| Impact       | 3 (Moderate): a spec is flaky or asserts a stale URL; the model may be correct while the hash is not, so a red/green is not evidence.                                                                                               |
| Likelihood   | 2 (Unlikely): needs the boot write to be slower than the paint; the debounce and the async encode make that ordinary on a loaded machine.                                                                                           |
| Tier         | medium                                                                                                                                                                                                                              |
| Requirements | `REQ-tool-e2e-support-01`                                                                                                                                                                                                           |
| Red if       | `gotoApp` resolves while `data-url-state` is `pending`.                                                                                                                                                                             |
| Mutation     | Remove `await waitForUrlCurrent(page)` from `createGotoApp`.                                                                                                                                                                        |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                              |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — "RISK-app-slr-01 boot, default model
  and URL restore > RISK-tool-e2e-support-02 returns only once the URL is current"

### RISK-tool-e2e-support-03 — A baseline is captured before the canvas stops moving

| Field        | Value                                                                                                                                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                               |
| Failure      | `waitForSettled` resolves on `document.fonts.ready` alone, so `expectSettledScreenshot` clips a canvas whose box still moves when the `--font-ui` face lands and the committed baseline is taken mid-reflow. |
| Impact       | 4 (Major): the baseline is the app's proof of its painted surface; a wrong baseline hides later render regressions and a flaky capture reds unrelated changes.                                               |
| Likelihood   | 2 (Unlikely): a regression in the frame loop; every style-baseline and preset capture goes through it.                                                                                                       |
| Tier         | high                                                                                                                                                                                                         |
| Requirements | `REQ-tool-e2e-support-09`                                                                                                                                                                                    |
| Red if       | `waitForSettled` resolves while the element's box is still changing.                                                                                                                                         |
| Mutation     | Replace the frame loop in `waitForSettled` with `await document.fonts.ready; return;`.                                                                                                                       |
| Verified     | read, 2026-12-11                                                                                                                                                                                             |
| Status       | tested                                                                                                                                                                                                       |

**Tests**

- gui — `tools/e2e-support/tests/e2e/settle.spec.ts` — "RISK-tool-e2e-support-03 the settle wait
  returns only on a still box > a box that is still animating is not reported settled"

### RISK-tool-e2e-support-04 — The cross-engine comparator reports a real difference as agreement

| Field        | Value                                                                                                                                                                                                                                   |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                          |
| Failure      | `compareEngines` miscalculates the pixel loop or decodes the wrong files, so a real difference is reported as `ratio: 0` and the app's cross-engine agreement case stays green while the two baseline sets describe different pictures. |
| Impact       | 4 (Major): the cross-engine claim is vacuous; one engine's baselines can drift unnoticed and the visual suite no longer proves what it says.                                                                                            |
| Likelihood   | 2 (Unlikely): a regression in the decoder/loop; the helper is the thing the assertion trusts.                                                                                                                                           |
| Tier         | high                                                                                                                                                                                                                                    |
| Requirements | `REQ-tool-e2e-support-07`                                                                                                                                                                                                               |
| Red if       | Two images that differ by more than the channel threshold are reported with `ratio: 0`.                                                                                                                                                 |
| Mutation     | In `compareEngines`, always push `{ dimensionsMatch: true, ratio: 0 }` instead of reading the pixels.                                                                                                                                   |
| Verified     | read, 2026-12-11                                                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                                                  |

**Tests**

- gui — `tools/e2e-support/tests/e2e/engines.spec.ts` — "RISK-tool-e2e-support-04 engine-compare >
  different images differ, identical images agree, a size mismatch is flagged"

### RISK-tool-e2e-support-05 — A URL read returns the value from before the action

| Field        | Value                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                           |
| Failure      | `waitForHashChange` returns the value that was current before the action, so a spec treats the previous document's URL as the action's answer and its green describes a model the page never settled on. |
| Impact       | 3 (Moderate): a spec is flaky or asserts a stale URL; the model may be right while the hash is not, so a red or green is not evidence.                                                                   |
| Likelihood   | 2 (Unlikely): only an edit to a helper reaches it; every URL read goes through them.                                                                                                                     |
| Tier         | medium                                                                                                                                                                                                   |
| Requirements | `REQ-tool-e2e-support-02`                                                                                                                                                                                |
| Red if       | A wait started before the action resolves with the value from before it.                                                                                                                                 |
| Mutation     | Delete the `hash === previous` term at `tools/e2e-support/src/hash.ts:94`.                                                                                                                               |
| Verified     | read, 2026-12-11                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/boot-url.spec.ts` — "RISK-app-pyr-04 boot, default pyramid and
  URL restore > waits for the action write when started before it"

### RISK-tool-e2e-support-06 — Clipboard capture misses what the app copied

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                 |
| Failure      | `spyOnClipboardWrites` never installs its hook, so the spy's write list stays empty and a share spec asserts an empty list as the app's copy.  |
| Impact       | 3 (Moderate): the share flow's proof is vacuous; a broken copy link stays green.                                                               |
| Likelihood   | 2 (Unlikely): the spy is installed by the spec and read once; only a change to the helper or its ordering reaches it.                          |
| Tier         | medium                                                                                                                                         |
| Requirements | `REQ-tool-e2e-support-03`                                                                                                                      |
| Red if       | A copy the app made does not appear in the spy's writes.                                                                                       |
| Mutation     | Return `read` from `spyOnClipboardWrites` without installing the `navigator.clipboard.writeText` hook (`tools/e2e-support/src/boot.ts:74-93`). |
| Verified     | read, 2026-12-11                                                                                                                               |
| Status       | tested                                                                                                                                         |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/share-url.spec.ts` — "RISK-app-pyr-57 URL sharing > copies a
  link that reproduces the current pyramid"

### RISK-tool-e2e-support-07 — Pointer drags stop moving the real mouse

| Field        | Value                                                                                                                                                                                     |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                            |
| Failure      | A drag helper synthesises a DOM event or skips the real button press, so a drag that a user cannot perform moves the element anyway and the spec proves a gesture the app never received. |
| Impact       | 3 (Moderate): a pointer-driven suite green-lights an interaction that is broken for a user; the gesture needs a fresh probe.                                                              |
| Likelihood   | 2 (Unlikely): only an edit to a helper reaches it; the suites drive every drag through them.                                                                                              |
| Tier         | medium                                                                                                                                                                                    |
| Requirements | `REQ-tool-e2e-support-04`                                                                                                                                                                 |
| Red if       | A 40px `dragElement` does not move the point by ~40.                                                                                                                                      |
| Mutation     | Remove `page.mouse.down()` and `page.mouse.up()` from `mouseDrag` (`tools/e2e-support/src/pointer.ts:87,90`).                                                                             |
| Verified     | read, 2026-12-11                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                    |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/curves.spec.ts` — "RISK-app-slr-06 curve editing > drags a
  point freely in two dimensions"

### RISK-tool-e2e-support-08 — The colour picker's commit leaves the popover open

| Field        | Value                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                  |
| Failure      | `commitColorPicker` drops the Enter press, so the popover stays open on the commit the helper names and a spec's picker flow asserts against the wrong surface. |
| Impact       | 3 (Moderate): the picker flow's proof breaks or passes against the wrong surface; the app's colour behaviour is no longer tested by the call it names.          |
| Likelihood   | 2 (Unlikely): the picker's contract lives in `@repo/ui`; only an edit to a helper or a component rename reaches it.                                             |
| Tier         | medium                                                                                                                                                          |
| Requirements | `REQ-tool-e2e-support-05`                                                                                                                                       |
| Red if       | Committing a colour leaves the popover open.                                                                                                                    |
| Mutation     | Drop the Enter press in `commitColorPicker` (`tools/e2e-support/src/picker.ts:69`).                                                                             |
| Verified     | read, 2026-12-11                                                                                                                                                |
| Status       | tested                                                                                                                                                          |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/color-picker.spec.ts` — "colour picker > a preset swatch
  applies that colour and marks the layer custom"

### RISK-tool-e2e-support-09 — Toolbar controls are found by position, not name

| Field        | Value                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                      |
| Failure      | `presetPicker` / `applyPreset` locate the preset dropdown by a positional `select` index or ignore the requested name, so adding a toolbar control silently targets the wrong dropdown and a preset is not applied. |
| Impact       | 3 (Moderate): preset coverage goes vacuous or reds on an unrelated toolbar change; the model a spec thinks it loaded is not the one asserted.                                                                       |
| Likelihood   | 2 (Unlikely): the helper is shared by every suite; only its own edit or a new toolbar select reaches it.                                                                                                            |
| Tier         | medium                                                                                                                                                                                                              |
| Requirements | `REQ-tool-e2e-support-08`                                                                                                                                                                                           |
| Red if       | Applying a named preset leaves the model unchanged.                                                                                                                                                                 |
| Mutation     | Remove the `selectOption` call in `applyPreset` (`tools/e2e-support/src/toolbar.ts:23`).                                                                                                                            |
| Verified     | read, 2026-12-30                                                                                                                                                                                                    |
| Status       | partial                                                                                                                                                                                                             |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/toolbar-presets.spec.ts` — "RISK-app-slr-13 toolbar,
  presets and history > reapplying a preset after an edit returns the shipped model"

### RISK-tool-e2e-support-10 — An app's, package's or tool's `src/` imports the Playwright package

| Field        | Value                                                                                                                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                    |
| Failure      | A module under an app's, package's or tool's `src/` imports `@repo/e2e-support` (this package's own `src/` excluded), so Playwright's helper code is bundled into the shipped bundle the tests are meant to sit outside of; the import resolves because the package is a workspace devDependency. |
| Impact       | 4 (Major): a production bundle carries test plumbing, bloating it and risking behaviour that only the suites should depend on; a fresh build is needed.                                                                                                                                           |
| Likelihood   | 2 (Unlikely): no app imports it today; a copy-paste from a spec into `src/` reaches it, and the devDependency keeps it resolvable.                                                                                                                                                                |
| Tier         | high                                                                                                                                                                                                                                                                                              |
| Requirements | `REQ-tool-e2e-support-06`                                                                                                                                                                                                                                                                         |
| Red if       | An app, package or tool `src/` module imports `@repo/e2e-support` and the boundaries gate reports no violation.                                                                                                                                                                                   |
| Mutation     | Add `import '@repo/e2e-support';` to an app's, a package's or another tool's `src/index.ts`, which the `no-src-into-e2e-support` rule in `oxcruise.config.ts` rejects.                                                                                                                            |
| Verified     | probe (`pnpm exec oxcruise --cwd tmp/probe-e2e-support -c oxcruise.config.ts apps packages tools` on a copied config with app, package and tool `src` files importing `tools/e2e-support/src/index.ts`, red on `no-src-into-e2e-support`), 2026-12-21                                             |
| Status       | tested                                                                                                                                                                                                                                                                                            |

**Tests**

- gate — `pnpm boundaries` — "an app, package or tool src importing @repo/e2e-support"

### RISK-tool-e2e-support-11 — The page-only component config shape drifts from the helper

| Field        | Value                                                                                                                                                                                                                    |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                           |
| Failure      | The page-only test-config shape (`webServer: false`, no app boot) drifts from what `defineComponentTestConfig` returns, so a page-only spec boots an app or accepts a config the component suite was never meant to run. |
| Impact       | 3 (Moderate): A page-only proof runs against the wrong surface and its green is not evidence; a helper fix recovers.                                                                                                     |
| Likelihood   | 2 (Unlikely): Only an edit to the shared test-config helper reaches it.                                                                                                                                                  |
| Tier         | medium                                                                                                                                                                                                                   |
| Requirements | `REQ-harness-test-config-02`                                                                                                                                                                                             |
| Red if       | The page-only config returned by the shared helper has a `webServer` or a `use.baseURL`.                                                                                                                                 |
| Mutation     | In `harness/test-config`'s `defineComponentTestConfig`, ignore the page-only flag and return the app config.                                                                                                             |
| Verified     | read, 2026-12-30                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                   |

**Tests**

- gui — `tools/e2e-support/tests/e2e/page-only.spec.ts` — "RISK-tool-e2e-support-11 page-only
  component config > omits the server and baseURL and opens the page at about:blank"

### RISK-tool-e2e-support-12 — The encode hold never holds the first encode

| Field        | Value                                                                                                                                                                                                   |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                          |
| Failure      | `holdNextEncode` installs the `Response.arrayBuffer` override but does not hold the first encode, so the app's `data-url-state=pending` window is not widened and a spec's pending assertion is a race. |
| Impact       | 3 (Moderate): the pending probe passes or fails against a state the helper never created, so the URL handshake's `isUrlCurrent` gate is not exercised.                                                  |
| Likelihood   | 2 (Unlikely): only an edit to the shared helper reaches it; both specs that need a pending window install it through this call.                                                                         |
| Tier         | medium                                                                                                                                                                                                  |
| Requirements | `REQ-tool-e2e-support-11`                                                                                                                                                                               |
| Red if       | The first encode after installation is not held at all.                                                                                                                                                 |
| Mutation     | Call `original` straight through without the `setTimeout` hold in `tools/e2e-support/src/encode-hold.ts`.                                                                                               |
| Verified     | read, 2026-12-11                                                                                                                                                                                        |
| Status       | tested                                                                                                                                                                                                  |

**Tests**

- gui — `tools/e2e-support/tests/e2e/encode-hold.spec.ts` — "RISK-tool-e2e-support-12 the encode
  hold widens the pending window once > holds the first async encode and lets the next one through"

### RISK-tool-e2e-support-13 — The shared shell check stops asserting

| Field        | Value                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                         |
| Failure      | `assertShellFrame` returns before its assertions, so every builder's shell spec stays green while a shared-chrome regression reaches a shipped build.  |
| Impact       | 4 (Major): every builder's shell proof goes vacuous on one edit, so a shared-chrome regression ships and the release needs a fresh capture and repair. |
| Likelihood   | 1 (Remote): only a developer edit to the shared helper reaches it; no user path runs it, and no other guard reads the helper's assertions.             |
| Tier         | medium                                                                                                                                                 |
| Requirements | `REQ-pkg-styles-12`                                                                                                                                    |
| Red if       | A page that violates the frame is reported as conforming.                                                                                              |
| Mutation     | Make `assertShellFrame` return before its assertions (`tools/e2e-support/src/shell.ts:67`).                                                            |
| Verified     | read, 2026-12-11                                                                                                                                       |
| Status       | tested                                                                                                                                                 |

**Tests**

- gui — `tools/e2e-support/tests/e2e/shell-frame.spec.ts` — "RISK-tool-e2e-support-13 the shared
  shell frame check asserts > a bare about:blank page is rejected as not conforming"

### RISK-tool-e2e-support-14 — The settle wait ignores a font still in flight

| Field        | Value                                                                                                                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                   |
| Failure      | `waitForSettled` resolves while `document.fonts.status` is still `loading`, so a face requested by the settled layout lands after the capture and the committed baseline is taken while the frame still reflows. |
| Impact       | 4 (Major): the baseline is the app's proof of its painted surface; a wrong baseline hides later render regressions and a flaky capture reds unrelated changes.                                                   |
| Likelihood   | 2 (Unlikely): a real in-flight `FontFace` also keeps `document.fonts.ready` pending, so this term is the backstop only a stub isolates; every style-baseline capture goes through it.                            |
| Tier         | high                                                                                                                                                                                                             |
| Requirements | `REQ-tool-e2e-support-09`                                                                                                                                                                                        |
| Red if       | `waitForSettled` resolves while `document.fonts.status` is not `loaded`.                                                                                                                                         |
| Mutation     | Drop the `document.fonts.status === 'loaded'` term from the `isStill` check in the frame loop (`tools/e2e-support/src/boot.ts:138`).                                                                             |
| Verified     | read, 2026-12-11                                                                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                           |

**Tests**

- gui — `tools/e2e-support/tests/e2e/settle.spec.ts` — "RISK-tool-e2e-support-03 the settle wait
  returns only on a still box > the wait stays open while a settled-ready document still reports a
  loading font"

### RISK-tool-e2e-support-15 — The comparator ignores a size mismatch

| Field        | Value                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                           |
| Failure      | `compareEngines` skips the dimension check, so two engines' baselines of different sizes are reported as matching and the cross-engine claim passes on pictures of different dimensions. |
| Impact       | 4 (Major): the cross-engine claim is vacuous; one engine's baselines can drift unnoticed and the visual suite no longer proves what it says.                                             |
| Likelihood   | 2 (Unlikely): a regression in the decoder/loop; the helper is the thing the assertion trusts.                                                                                            |
| Tier         | high                                                                                                                                                                                     |
| Requirements | `REQ-tool-e2e-support-07`                                                                                                                                                                |
| Red if       | Two baseline images of different dimensions are reported as `dimensionsMatch: true`.                                                                                                     |
| Mutation     | Delete the size-mismatch early-continue block in `compareEngines` (`tools/e2e-support/src/engines.ts:104-107`).                                                                          |
| Verified     | read, 2026-12-11                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                   |

**Tests**

- gui — `tools/e2e-support/tests/e2e/engines.spec.ts` — "RISK-tool-e2e-support-04 engine-compare >
  different images differ, identical images agree, a size mismatch is flagged"

### RISK-tool-e2e-support-16 — A URL read resolves before the app says the write landed

| Field        | Value                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                       |
| Failure      | A hash helper returns a value while `data-url-state` is still `pending`, so a spec reads the previous document's hash as the app's answer and its green describes a model the page never settled on. |
| Impact       | 3 (Moderate): a spec is flaky or asserts a stale URL; the model may be right while the hash is not, so a red or green is not evidence.                                                               |
| Likelihood   | 2 (Unlikely): only an edit to a helper reaches it; every URL read goes through them.                                                                                                                 |
| Tier         | medium                                                                                                                                                                                               |
| Requirements | `REQ-tool-e2e-support-02`                                                                                                                                                                            |
| Red if       | A hash read resolves before the app reports `data-url-state` as `current`.                                                                                                                           |
| Mutation     | Make `isUrlCurrent` return `true` (`tools/e2e-support/src/hash.ts:22-24`).                                                                                                                           |
| Verified     | read, 2026-12-11                                                                                                                                                                                     |
| Status       | tested                                                                                                                                                                                               |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/boot-url.spec.ts` — "RISK-app-pyr-04 boot, default pyramid and
  URL restore > waits for a pending write before returning an already-changed hash"

### RISK-tool-e2e-support-17 — Clipboard capture records a copy the app did not make

| Field        | Value                                                                                                                                          |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                 |
| Failure      | `spyOnClipboardWrites` records text the app did not hand to the clipboard, so a share spec passes on a link that does not reproduce the model. |
| Impact       | 3 (Moderate): the share flow's proof is vacuous; a wrong copy link stays green.                                                                |
| Likelihood   | 2 (Unlikely): the spy is installed by the spec and read once; only a change to the helper or its ordering reaches it.                          |
| Tier         | medium                                                                                                                                         |
| Requirements | `REQ-tool-e2e-support-03`                                                                                                                      |
| Red if       | The recorded text is not the link that reproduces the model.                                                                                   |
| Mutation     | In the `writeText` hook, `written.push('not-the-link')` instead of `written.push(text)` (`tools/e2e-support/src/boot.ts:90`).                  |
| Verified     | read, 2026-12-11                                                                                                                               |
| Status       | tested                                                                                                                                         |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/share-url.spec.ts` — "RISK-app-pyr-57 URL sharing > copies a
  link that reproduces the current pyramid"

### RISK-tool-e2e-support-18 — Pointer clicks stop pressing the real mouse button

| Field        | Value                                                                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                    |
| Failure      | A click helper synthesises a DOM event instead of pressing the real mouse button, so a click a user cannot perform moves the element anyway and the spec proves a gesture the app never received. |
| Impact       | 3 (Moderate): a pointer-driven suite green-lights an interaction that is broken for a user; the gesture needs a fresh probe.                                                                      |
| Likelihood   | 2 (Unlikely): only an edit to a helper reaches it; the suites drive every click through them.                                                                                                     |
| Tier         | medium                                                                                                                                                                                            |
| Requirements | `REQ-tool-e2e-support-04`                                                                                                                                                                         |
| Red if       | A click helper moves the element without a real mouse button press.                                                                                                                               |
| Mutation     | Replace `page.mouse.click(...)` with a synthesised `dispatchEvent('click')` in `mouseClick` (`tools/e2e-support/src/pointer.ts:194`).                                                             |
| Verified     | read, 2026-12-11                                                                                                                                                                                  |
| Status       | tested                                                                                                                                                                                            |

**Tests**

- gui — `tools/e2e-support/tests/e2e/pointer.spec.ts` — "RISK-tool-e2e-support-07 the pointer
  helpers press a real mouse button > mouseClick sends a trusted press"

### RISK-tool-e2e-support-19 — A typed colour never reaches the picked model

| Field        | Value                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                         |
| Failure      | `pickColor` skips the field fill, so the typed value never reaches the picked model and the colour the spec meant to commit is not the one asserted.   |
| Impact       | 3 (Moderate): the picker flow's proof breaks or passes against the wrong surface; the app's colour behaviour is no longer tested by the call it names. |
| Likelihood   | 2 (Unlikely): the picker's contract lives in `@repo/ui`; only an edit to a helper or a component rename reaches it.                                    |
| Tier         | medium                                                                                                                                                 |
| Requirements | `REQ-tool-e2e-support-05`                                                                                                                              |
| Red if       | The typed value does not reach the picked model.                                                                                                       |
| Mutation     | Drop the `fill(value)` in `pickColor` (`tools/e2e-support/src/picker.ts:79`).                                                                          |
| Verified     | read, 2026-12-11                                                                                                                                       |
| Status       | tested                                                                                                                                                 |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/toolbar-presets.spec.ts` — "RISK-app-slr-13 toolbar,
  presets and history > reapplying a preset after an edit returns the shipped model"

### RISK-tool-e2e-support-20 — The encode hold never lets the next encode through

| Field        | Value                                                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                    |
| Failure      | `holdNextEncode` holds every encode, so the app's `data-url-state=pending` window never closes and the whole suite stalls on the first URL write. |
| Impact       | 3 (Moderate): every URL write after the held one stalls; specs time out or assert against a state that never settles.                             |
| Likelihood   | 2 (Unlikely): only an edit to the shared helper reaches it; both specs that need a pending window install it through this call.                   |
| Tier         | medium                                                                                                                                            |
| Requirements | `REQ-tool-e2e-support-11`                                                                                                                         |
| Red if       | With the hold installed, a second `arrayBuffer` read does not resolve before the first.                                                           |
| Mutation     | Drop the `isFirst` check in the override so every read is delayed (`tools/e2e-support/src/encode-hold.ts:44-51`).                                 |
| Verified     | read, 2026-12-11                                                                                                                                  |
| Status       | tested                                                                                                                                            |

**Tests**

- gui — `tools/e2e-support/tests/e2e/encode-hold.spec.ts` — "RISK-tool-e2e-support-12 the encode
  hold widens the pending window once > holds the first async encode and lets the next one through"

### RISK-tool-e2e-support-21 — The settled capture stops comparing its baseline

| Field        | Value                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                           |
| Failure      | `expectSettledScreenshot` drops its baseline comparison, so every style-baseline case stays green while a render regression reaches a shipped build.     |
| Impact       | 4 (Major): every builder's style-baseline proof goes vacuous on one edit, so a render regression ships and the release needs a fresh capture and repair. |
| Likelihood   | 1 (Remote): only a developer edit to the shared helper reaches it; no user path runs it.                                                                 |
| Tier         | medium                                                                                                                                                   |
| Requirements | `REQ-tool-e2e-support-10`                                                                                                                                |
| Red if       | A capture whose committed baseline is a different picture passes.                                                                                        |
| Mutation     | Drop `expect(actual).toMatchSnapshot(name)` from `expectSettledScreenshot` (`tools/e2e-support/src/visual-suites.ts:94`).                                |
| Verified     | read, 2026-12-11                                                                                                                                         |
| Status       | tested                                                                                                                                                   |

**Tests**

- gui — `tools/e2e-support/tests/e2e/visual.spec.ts` — "RISK-tool-e2e-support-13 the settled capture
  compares its baseline > a capture whose committed baseline is a different picture is rejected"
