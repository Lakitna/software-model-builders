/**
 * The Playwright helpers every builder's GUI suite needs.
 *
 * These encode the hardest-won facts in the repo — the `data-url-state` handshake, "seed after boot
 * then reload", Firefox's clipboard limitation, why a click needs raw mouse input — so they live
 * once. Two forks of them are a correctness hazard, not just duplication: a suite that waits on
 * `location.hash` directly is intermittently red for reasons that look like app bugs.
 *
 * One concern per module, re-exported here as the package's single entry point:
 *  - `boot.ts`    — `createGotoApp`, the storage seeding and the clipboard spy
 *  - `hash.ts`    — reading the URL once the app says it is current
 *  - `encode-hold.ts` — holding the next URL encode open so `pending` is observable
 *  - `picker.ts`  — driving `@repo/ui`'s colour picker
 *  - `pointer.ts` — raw mouse input, hit points and viewport safety
 *  - `engines.ts` — the cross-engine baseline comparison
 *  - `keys.ts`    — the site-wide `model-builders:*` storage keys
 *  - `toolbar.ts` — the shared toolbar controls (`applyPreset` via the picker's accessible name)
 *  - `png.ts`    — the PNG IHDR dimensions and the dialog's promised size
 *  - `match.ts`  — the named capture group of the first regex match
 *  - `patched.ts` — the structured-clone overlay helper
 *  - `shell-suites.ts` — the shell suite every builder registers (`describeShellFrame`) *
 * App-specific locators and gestures (layer/curve handles, toolbar controls) stay in each app's own
 * `tests/e2e/helpers.ts`, which re-exports what is here.
 *
 * Nothing under any app's `src/` may import this package: it is a devDependency of the suites only.
 */

export { createGotoApp, RENDER_TIMEOUT_MS, spyOnClipboardWrites, waitForSettled } from './boot';
export type { GotoOptions } from './boot';

export { assertShellFrame } from './shell';
export { describeShellFrame } from './shell-suites';
export type { ShellSuiteConfig } from './shell-suites';

export { describeStyleBaselines, expectSettledScreenshot } from './visual-suites';
export type { StyleBaseline, StyleBaselinesConfig } from './visual-suites';

export {
    currentHash,
    settledHash,
    waitForHash,
    waitForHashChange,
    waitForHashContaining,
} from './hash';

export { holdNextEncode } from './encode-hold';
export type { HoldNextEncodeOptions } from './encode-hold';

export {
    choosePickerFill,
    colorTrigger,
    commitColorPicker,
    openColorPicker,
    openSelectedColorPicker,
    pickAlpha,
    pickColor,
} from './picker';

export {
    clickRevealedBadge,
    dragElement,
    elementCentre,
    mouseClick,
    mouseDrag,
    numberAttribute,
} from './pointer';

export { compareEngines, DEFAULT_CHANNEL_THRESHOLD, expectEnginesAgree } from './engines';
export type { CrossEngineComparison, EngineAgreementOptions, EngineComparison } from './engines';

export { capturedDownloadCount, captureDownloads, downloadTriggered } from './downloads';
export type { CapturedDownload } from './downloads';

export { parseSizeHint, pngSize } from './png';
export type { PngSize } from './png';

export { groupOf } from './match';
export { patched } from './patched';

export { STORAGE_KEYS } from './keys';

export { applyPreset, presetPicker } from './toolbar';
