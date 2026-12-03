# Risks — e2e-support (`e2e`)

The Playwright helpers every builder's GUI suite boots, waits, captures and compares through. The
package owns a page-only suite for proofs that need a page but no app, and it carries the page-only
config shape plus both file-to-file proofs: the comparator's fixed fixtures (`REQ-pkg-e2e-07`) and
the settle wait (`REQ-pkg-e2e-09`). The other helpers run inside the apps' suites too, so a `gui`
row below names the spec that carries it, in this package or an app's suite.

Medium+ totals: 4 tested · 0 partial · 0 gap · 0 stale · 0 suspect · 0 untestable.

| Risk              | Tier   | Kind           | Status |
| ----------------- | ------ | -------------- | ------ |
| `RISK-pkg-e2e-01` | high   | test-integrity | tested |
| `RISK-pkg-e2e-02` | medium | test-integrity | tested |
| `RISK-pkg-e2e-03` | high   | test-integrity | tested |
| `RISK-pkg-e2e-04` | high   | test-integrity | tested |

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
| Verified     | read, 2026-12-02                                                                                                                                                                                                          |
| Status       | tested                                                                                                                                                                                                                    |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — "REQ-app-slr-01 boot, default model and
  URL restore > restores a shared model from #p="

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
| Verified     | read, 2026-12-02                                                                                                                                                                                                                    |
| Status       | tested                                                                                                                                                                                                                              |

**Tests**

- gui — `apps/shift-left-right/tests/e2e/boot-url.spec.ts` — "REQ-app-slr-01 boot, default model and
  URL restore > REQ-pkg-e2e-01 returns only once the URL is current"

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
| Verified     | read, 2026-12-02                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                             |

**Tests**

- gui — `packages/e2e-support/tests/e2e/settle.spec.ts` — "REQ-pkg-e2e-09 the settle wait returns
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
| Verified     | read, 2026-12-02                                                                                                                                                                                                                   |
| Status       | tested                                                                                                                                                                                                                             |

**Tests**

- gui — `packages/e2e-support/tests/e2e/engines.spec.ts` — "REQ-pkg-e2e-07 engine-compare >
  different images differ, identical images agree, a size mismatch is flagged"
