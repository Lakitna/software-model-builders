# Requirements → test traceability

What `@repo/e2e-support` promises: the Playwright helpers every GUI suite shares, so a fork of them
cannot rot in one app. They encode the repo's hardest-won timing facts.

**Tiers.**

| Tier | Tool                                                    | Location | Encodes                                     |
| ---- | ------------------------------------------------------- | -------- | ------------------------------------------- |
| —    | none                                                    | —        | These helpers _are_ test infrastructure.    |
| GUI  | both apps' suites, and the UI package's component suite | —        | Every helper is exercised on every GUI run. |

**Why no tests here.** A unit test of a Playwright helper would need a browser, which makes it an
e2e test of the helper — and the real suites already drive each helper far more thoroughly than a
synthetic case would. A helper that breaks fails dozens of tests at once, with the app's own context
to debug from.

**Stable ids.** `REQ-xx` ids never change; retiring a requirement deletes its entry and its tests in
one commit.

## Requirements

### REQ-01 — Booting an app is one deterministic wait

- `createGotoApp(waitForReady)` loads a URL (or a hash / stored values) and returns only once the
  app is ready: fonts loaded, model painted, and `document.documentElement.dataset.urlState` is
  `current`. A test never starts or ends mid-write.
- Storage seeding is "load, write, reload" in one call, because an app only reads its preferences at
  boot.

### REQ-02 — Reading the URL never polls blindly

- `currentHash` / `settledHash` / `waitForHash` / `waitForHashContaining` / `waitForHashChange` wait
  for a landed hash or for a predicate; none of them polls `location.hash` on a timer.

### REQ-03 — Clipboard capture

- `spyOnClipboardWrites` installs once per page and records what the app wrote, working around
  Firefox's clipboard limitation without pretending the write succeeded.

### REQ-04 — Pointer helpers use real input

- `elementCentre`, `mouseClick`, `mouseDrag`, `dragRange`, `dragElement` and `clickRevealedBadge`
  drive the real mouse: a test that synthesises events would hide exactly the defects these suites
  exist to catch.

### REQ-05 — The colour picker's entry points

- `colorTrigger`, `openColorPicker`, `pickColor`, `pickAlpha` and `commitColorPicker` name the
  picker's stable contract (the trigger's accessible label, `Enter`/`Escape` committing) so a spec
  never hardcodes a selector the component owns.

### REQ-06 — No production import

- Nothing under an app's `src/` may import this package: it is a devDependency of the suites only.

## Traceability

| REQ | Proven by                                                                          |
| --- | ---------------------------------------------------------------------------------- |
| 01  | every GUI spec's `gotoApp` (both apps)                                             |
| 02  | the URL and share specs in both apps                                               |
| 03  | the share/copy specs in both apps                                                  |
| 04  | the drag, resize and reorder specs in both apps                                    |
| 05  | both apps' `color-picker`/`fills`/`opacity` specs and `packages/ui`'s picker suite |
| 06  | `pnpm boundaries` (dependency-cruiser) and `knip`                                  |
