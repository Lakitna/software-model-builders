# Risks — e2e-support (`e2e`)

The Playwright helpers every builder's GUI suite boots, waits, captures and compares through. The
package owns a page-only suite for proofs that need a page but no app, and it carries the page-only
config shape plus its file-to-file proofs: the comparator's fixed fixtures (`REQ-pkg-e2e-07`), the
settle wait (`REQ-pkg-e2e-09`), and the encode hold (`REQ-pkg-e2e-11`). The other helpers run inside
the apps' suites too, so a `gui` row below names the spec that carries it, in this package or an
app's suite.

Medium+ totals: 10 tested · 2 partial · 1 gap · 0 stale · 0 suspect · 0 untestable.

| Risk              | Tier   | Kind           | Status  |
| ----------------- | ------ | -------------- | ------- |
| `RISK-pkg-e2e-01` | high   | test-integrity | tested  |
| `RISK-pkg-e2e-02` | medium | test-integrity | tested  |
| `RISK-pkg-e2e-03` | high   | test-integrity | partial |
| `RISK-pkg-e2e-04` | high   | test-integrity | tested  |
| `RISK-pkg-e2e-05` | medium | test-integrity | tested  |
| `RISK-pkg-e2e-06` | medium | test-integrity | tested  |
| `RISK-pkg-e2e-07` | medium | test-integrity | partial |
| `RISK-pkg-e2e-08` | medium | test-integrity | tested  |
| `RISK-pkg-e2e-09` | medium | test-integrity | tested  |
| `RISK-pkg-e2e-10` | high   | test-integrity | tested  |
| `RISK-pkg-e2e-11` | medium | test-integrity | tested  |
| `RISK-pkg-e2e-12` | medium | test-integrity | tested  |
| `RISK-pkg-e2e-13` | medium | test-integrity | gap     |

### RISK-pkg-e2e-01 — A goto to the displayed URL boots nothing

| Field        | Value                                                                                                                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                            |
| Failure      | `createGotoApp` navigates to a URL that differs from the displayed one only in its fragment; Chromium treats it as a same-document navigation and the app never boots, so the spec asserts against the previous document. |
| Impact       | 4 (Major): every restore case can pass or fail against the wrong page; the test is no evidence of a boot.                                                                                                                 |
| Likelihood   | 2 (Unlikely): the app writes `#p=` after boot, so passing that hash back is an ordinary restore case. The guard was added after the failure was observed.                                                                 |
| Tier         | high                                                                                                                                                                                                                      |
| Requirements | `REQ-pkg-e2e-01`                                                                                                                                                                                                          |
| Red if       | A second `gotoApp(page, { hash })` to the displayed origin/path leaves a page-local marker alive.                                                                                                                         |
| Mutation     | Delete the `about:blank` pre-navigation block from `createGotoApp`.                                                                                                                                                       |
| Verified     | read, 2026-12-09                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                    |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — "RISK-app-slr-01 boot, default model
  and URL restore > restores a shared model from #p="

### RISK-pkg-e2e-02 — `gotoApp` resolves before the URL write lands

| Field        | Value                                                                                                                                                                                                                               |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                      |
| Failure      | `createGotoApp` returns after the app is painted but before `document.documentElement.dataset.urlState` is `current`, so a spec that reads the hash immediately sees a pending or previous write and treats it as the app's answer. |
| Impact       | 3 (Moderate): a spec is flaky or asserts a stale URL; the model may be correct while the hash is not, so a red/green is not evidence.                                                                                               |
| Likelihood   | 2 (Unlikely): needs the boot write to be slower than the paint; the debounce and the async encode make that ordinary on a loaded machine.                                                                                           |
| Tier         | medium                                                                                                                                                                                                                              |
| Requirements | `REQ-pkg-e2e-01`                                                                                                                                                                                                                    |
| Red if       | `gotoApp` resolves while `data-url-state` is `pending`, or a spec can read a hash the boot write later replaces.                                                                                                                    |
| Mutation     | Remove `await waitForUrlCurrent(page)` from `createGotoApp`.                                                                                                                                                                        |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                              |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — "RISK-app-slr-01 boot, default model
  and URL restore > RISK-app-slr-45 returns only once the URL is current"

### RISK-pkg-e2e-03 — A baseline is captured before the canvas settles

| Field        | Value                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                     |
| Failure      | `waitForSettled` resolves on `document.fonts.ready` alone (or after too few frames), so `expectSettledScreenshot` clips a canvas that still moves when the `--font-ui` face lands, and the committed baseline is taken mid-reflow. |
| Impact       | 4 (Major): the baseline is the app's proof of its painted surface; a wrong baseline hides later render regressions and a flaky capture reds unrelated changes.                                                                     |
| Likelihood   | 2 (Unlikely): a regression in the frame loop; every style-baseline and preset capture goes through it.                                                                                                                             |
| Tier         | high                                                                                                                                                                                                                               |
| Requirements | `REQ-pkg-e2e-09`, `REQ-pkg-e2e-10`                                                                                                                                                                                                 |
| Red if       | `waitForSettled` resolves while the element's box is still changing, or while `document.fonts.status` is not `loaded`.                                                                                                             |
| Mutation     | Replace the frame loop with `await document.fonts.ready; return;`.                                                                                                                                                                 |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                   |
| Status       | partial                                                                                                                                                                                                                            |

**Tests**

- gui — `packages/e2e-support/tests/e2e/settle.spec.ts` — "RISK-pkg-e2e-03 the settle wait returns
  only on a still box > a box that is still animating is not reported settled"

### RISK-pkg-e2e-04 — The cross-engine comparator reports agreement it did not measure

| Field        | Value                                                                                                                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                     |
| Failure      | `compareEngines` miscalculates the pixel loop, decodes the wrong files or reports `ratio: 0` for a difference, so the app's "chromium and firefox agree" case stays green while the two baseline sets describe different pictures. |
| Impact       | 4 (Major): the cross-engine claim is vacuous; one engine's baselines can drift unnoticed and the visual suite no longer proves what it says.                                                                                       |
| Likelihood   | 2 (Unlikely): a regression in the decoder/loop; the helper is the thing the assertion trusts.                                                                                                                                      |
| Tier         | high                                                                                                                                                                                                                               |
| Requirements | `REQ-pkg-e2e-07`                                                                                                                                                                                                                   |
| Red if       | Two images that differ by more than the channel threshold are reported as agreeing (`ratio: 0`), or differing dimensions are reported as matching.                                                                                 |
| Mutation     | In `compareEngines`, always push `{ dimensionsMatch: true, ratio: 0 }` instead of reading the pixels.                                                                                                                              |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                             |

**Tests**

- gui — `packages/e2e-support/tests/e2e/engines.spec.ts` — "RISK-pkg-e2e-04 engine-compare >
  different images differ, identical images agree, a size mismatch is flagged"

### RISK-pkg-e2e-05 — A URL read resolves before the app says the write landed

| Field        | Value                                                                                                                                                                                                                                                                                                                           |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                                  |
| Failure      | A hash helper returns a value the next write replaces, or reads before `data-url-state` is `current`, so a spec treats the previous document's URL as the app's answer and its green describes a model the page never settled on.                                                                                               |
| Impact       | 3 (Moderate): a spec is flaky or asserts a stale URL; the model may be right while the hash is not, so a red or green is not evidence.                                                                                                                                                                                          |
| Likelihood   | 2 (Unlikely): only an edit to a helper reaches it; every URL read goes through them.                                                                                                                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                                                                                                                                          |
| Requirements | `REQ-pkg-e2e-02`                                                                                                                                                                                                                                                                                                                |
| Red if       | A hash read resolves with the value from before an action, or before the app reports `data-url-state` as `current`.                                                                                                                                                                                                             |
| Mutation     | Make `isUrlCurrent` return `true` (`packages/e2e-support/src/hash.ts:22-24`), so `waitForHashChange` returns the landed hash while the next write is still pending. Second: delete the `hash === previous` term at `packages/e2e-support/src/hash.ts:94`, so a wait started before the action returns the value from before it. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                                                |
| Status       | tested                                                                                                                                                                                                                                                                                                                          |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/boot-url.spec.ts` — "RISK-app-pyr-04 boot, default pyramid and
  URL restore > waits for the action write when started before it"
- gui — `apps/test-pyramid/tests/e2e/boot-url.spec.ts` — "RISK-app-pyr-04 boot, default pyramid and
  URL restore > waits for a pending write before returning an already-changed hash"

### RISK-pkg-e2e-06 — Clipboard capture misses or invents what the app copied

| Field        | Value                                                                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                           |
| Failure      | `spyOnClipboardWrites` installs after the app boots, replaces the wrong method or records a copy the app did not make, so a share spec asserts against an empty or unrelated write list. |
| Impact       | 3 (Moderate): the share flow's proof is vacuous; a broken copy link stays green or a working one reds for the wrong reason.                                                              |
| Likelihood   | 2 (Unlikely): the spy is installed by the spec and read once; only a change to the helper or its ordering reaches it.                                                                    |
| Tier         | medium                                                                                                                                                                                   |
| Requirements | `REQ-pkg-e2e-03`                                                                                                                                                                         |
| Red if       | A copy the app made does not appear in the spy's writes, or the recorded text is not the link that reproduces the model.                                                                 |
| Mutation     | Return `read` from `spyOnClipboardWrites` without installing the `navigator.clipboard.writeText` hook (`packages/e2e-support/src/boot.ts:74-93`), so no copy is ever recorded.           |
| Verified     | read, 2026-12-09                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                   |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/share-url.spec.ts` — "RISK-app-pyr-57 URL sharing > copies a
  link that reproduces the current pyramid"

### RISK-pkg-e2e-07 — Pointer helpers stop moving the real mouse

| Field        | Value                                                                                                                                                                                                 |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                        |
| Failure      | A pointer helper synthesises a DOM event or skips the real button press, so a drag or click that a user cannot perform moves the element anyway and the spec proves a gesture the app never received. |
| Impact       | 3 (Moderate): a pointer-driven suite green-lights an interaction that is broken for a user; the gesture needs a fresh probe.                                                                          |
| Likelihood   | 2 (Unlikely): only an edit to a helper reaches it; the suites drive every drag through them.                                                                                                          |
| Tier         | medium                                                                                                                                                                                                |
| Requirements | `REQ-pkg-e2e-04`                                                                                                                                                                                      |
| Red if       | A 40px `dragElement` does not move the point by ~40, or a click helper moves the element without a real mouse button press.                                                                           |
| Mutation     | Remove `page.mouse.down()`/`page.mouse.up()` from `mouseDrag` (`packages/e2e-support/src/pointer.ts:107-111`), so the pointer moves but no drag is ever started.                                      |
| Verified     | read, 2026-12-09                                                                                                                                                                                      |
| Status       | partial                                                                                                                                                                                               |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/curves.spec.ts` — "RISK-app-slr-06 curve editing > drags a
  point freely in two dimensions"

### RISK-pkg-e2e-08 — The colour picker's entry points drift from its contract

| Field        | Value                                                                                                                                                                                                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                                                                                |
| Failure      | A colour-picker helper hardcodes a selector, the wrong commit key or a stale accessible label, so a spec opens another control or leaves the picker open and the colour it meant to commit never reaches the model.                                                                                           |
| Impact       | 3 (Moderate): the picker flow's proof breaks or passes against the wrong surface; the app's colour behaviour is no longer tested by the call it names.                                                                                                                                                        |
| Likelihood   | 2 (Unlikely): the picker's contract lives in `@repo/ui`; only an edit to a helper or a component rename reaches it.                                                                                                                                                                                           |
| Tier         | medium                                                                                                                                                                                                                                                                                                        |
| Requirements | `REQ-pkg-e2e-05`                                                                                                                                                                                                                                                                                              |
| Red if       | Committing a typed colour leaves the popover open, or the typed value does not reach the picked model.                                                                                                                                                                                                        |
| Mutation     | Drop the Enter press in `commitColorPicker` (`packages/e2e-support/src/picker.ts:69`), so the popover never closes on the commit the helper names. Second: leave the hex field stale at `packages/e2e-support/src/picker.ts:79` (drop the `fill(value)`), so the typed colour never reaches the picked model. |
| Verified     | read, 2026-12-09                                                                                                                                                                                                                                                                                              |
| Status       | tested                                                                                                                                                                                                                                                                                                        |

**Tests**

- gui — `apps/test-pyramid/tests/e2e/color-picker.spec.ts` — "colour picker > a preset swatch
  applies that colour and marks the layer custom"
- gui — `apps/shift-left-right/tests/e2e/toolbar-presets.spec.ts` — "RISK-app-slr-13 toolbar,
  presets and history > reapplying a preset after an edit returns the shipped model"

### RISK-pkg-e2e-09 — Toolbar controls are found by position, not name

| Field        | Value                                                                                                                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                      |
| Failure      | `presetPicker` / `applyPreset` locate the preset dropdown by a positional `select` index or ignore the requested name, so adding a toolbar control silently targets the wrong dropdown and a preset is not applied. |
| Impact       | 3 (Moderate): preset coverage goes vacuous or reds on an unrelated toolbar change; the model a spec thinks it loaded is not the one asserted.                                                                       |
| Likelihood   | 2 (Unlikely): the helper is shared by every suite; only its own edit or a new toolbar select reaches it.                                                                                                            |
| Tier         | medium                                                                                                                                                                                                              |
| Requirements | `REQ-pkg-e2e-08`                                                                                                                                                                                                    |
| Red if       | Applying a named preset leaves the model and the selection unchanged.                                                                                                                                               |
| Mutation     | Remove the `selectOption` call in `applyPreset` (`packages/e2e-support/src/toolbar.ts:23`), so the helper is a no-op.                                                                                               |
| Verified     | read, 2026-12-09                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                              |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/toolbar-presets.spec.ts` — "RISK-app-slr-13 toolbar,
  presets and history > applying a preset clears the selection"

### RISK-pkg-e2e-10 — An app's `src/` imports the Playwright package

| Field        | Value                                                                                                                                                                                                                                                |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                       |
| Failure      | A module under an app's or package's `src/` imports `@repo/e2e-support`, so Playwright's helper code is bundled into the shipped bundle the tests are meant to sit outside of; the import resolves because the package is a workspace devDependency. |
| Impact       | 4 (Major): a production bundle carries test plumbing, bloating it and risking behaviour that only the suites should depend on; a fresh build is needed.                                                                                              |
| Likelihood   | 2 (Unlikely): no app imports it today; a copy-paste from a spec into `src/` reaches it, and the devDependency keeps it resolvable.                                                                                                                   |
| Tier         | high                                                                                                                                                                                                                                                 |
| Requirements | `REQ-pkg-e2e-06`                                                                                                                                                                                                                                     |
| Red if       | An app or package `src/` module imports `@repo/e2e-support` and the boundaries gate reports no violation.                                                                                                                                            |
| Mutation     | Add `import '@repo/e2e-support';` to an app's `src/index.ts`, which the `no-src-into-e2e-support` rule in `.dependency-cruiser.mjs` rejects.                                                                                                         |
| Verified     | probe (depcruise apps packages --config .dependency-cruiser.mjs on a ./tmp fixture, red), 2026-12-03                                                                                                                                                 |
| Status       | tested                                                                                                                                                                                                                                               |

**Tests**

- gate — `pnpm boundaries` — "an app src importing @repo/e2e-support"

### RISK-pkg-e2e-11 — The page-only component config shape drifts from the helper

| Field        | Value                                                                                                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Kind         | test-integrity                                                                                                                                                                                                     |
| Failure      | The page-only test-config shape (`page: true`, no app boot) drifts from what `defineComponentTestConfig` returns, so a page-only spec boots an app or accepts a config the component suite was never meant to run. |
| Impact       | 3 (Moderate): A page-only proof runs against the wrong surface and its green is not evidence; a helper fix recovers.                                                                                               |
| Likelihood   | 2 (Unlikely): Only an edit to the shared test-config helper reaches it.                                                                                                                                            |
| Tier         | medium                                                                                                                                                                                                             |
| Requirements | `REQ-pkg-testcfg-02`                                                                                                                                                                                               |
| Red if       | The page-only config returned by the shared helper is not the documented shape (page-only, no app server) or the e2e-support page-only spec boots an app.                                                          |
| Mutation     | In `packages/test-config`’s `defineComponentTestConfig`, ignore the page-only flag and return the app config.                                                                                                      |
| Verified     | read, 2026-12-09                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                             |

**Tests**

- gui — `packages/e2e-support/tests/e2e/page-only.spec.ts` — "RISK-pkg-e2e-11 page-only component
  config > omits the server and baseURL and opens the page at about:blank"

### RISK-pkg-e2e-12 — The encode hold stops widening the pending window

| Field        | Value                                                                                                                                                                                                                                                    |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                           |
| Failure      | `holdNextEncode` installs the `Response.arrayBuffer` override but does not hold the first encode, or holds every encode, so the app's `data-url-state=pending` window is not widened and a spec's pending assertion is a race or the whole suite stalls. |
| Impact       | 3 (Moderate): the pending probe passes or fails against a state the helper never created, so the URL handshake's `isUrlCurrent` gate is not exercised.                                                                                                   |
| Likelihood   | 2 (Unlikely): only an edit to the shared helper reaches it; both specs that need a pending window install it through this call.                                                                                                                          |
| Tier         | medium                                                                                                                                                                                                                                                   |
| Requirements | `REQ-pkg-e2e-11`                                                                                                                                                                                                                                         |
| Red if       | With the hold installed, a second `arrayBuffer` read does not resolve before the first, or the first encode is not held at all.                                                                                                                          |
| Mutation     | Call `original` straight through without the `setTimeout` hold in `packages/e2e-support/src/encode-hold.ts`, so the first encode is never held.                                                                                                          |
| Verified     | read, 2026-12-07                                                                                                                                                                                                                                         |
| Status       | tested                                                                                                                                                                                                                                                   |

**Tests**

- gui — `packages/e2e-support/tests/e2e/encode-hold.spec.ts` — "RISK-pkg-e2e-12 the encode hold
  widens the pending window once > holds the first async encode and lets the next one through"

### RISK-pkg-e2e-13 — A shared suite factory can stop asserting

| Field        | Value                                                                                                                                                                                                                                                     |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Kind         | test-integrity                                                                                                                                                                                                                                            |
| Failure      | `assertShellFrame` returns before its assertions, or `expectSettledScreenshot` drops its baseline comparison, so every builder's shell spec and every style-baseline case stays green while a shared-chrome or render regression reaches a shipped build. |
| Impact       | 4 (Major): every builder's shell and baseline proof goes vacuous on one edit, so a shared-chrome or render regression ships and the release needs a fresh capture and repair.                                                                             |
| Likelihood   | 1 (Remote): only a developer edit to the shared helper reaches it; no user path runs it, and no other guard reads the helper's assertions.                                                                                                                |
| Tier         | medium                                                                                                                                                                                                                                                    |
| Requirements | `REQ-pkg-e2e-10`, `REQ-pkg-styles-12`                                                                                                                                                                                                                     |
| Red if       | A page that violates the frame is reported as conforming, or a capture whose committed baseline is a different picture passes.                                                                                                                            |
| Mutation     | Make `assertShellFrame` return before its assertions, or drop `expect(actual).toMatchSnapshot(name)` from `expectSettledScreenshot`; the package's page-only suite must red.                                                                              |
| Verified     | read, 2026-12-10                                                                                                                                                                                                                                          |
| Status       | gap                                                                                                                                                                                                                                                       |

**Tests**
