import type { PlaywrightTestConfig } from '@playwright/test';
import { defineBrowserTestConfig } from '@repo/app-test-config';

/**
GUI tier. Shared plumbing - both engines, baseline layout, the 1x raster pin, context reuse and the
build-then-serve web server - lives in `@repo/app-test-config`; this file adds only what is this app's:
its port and the square viewport its tall pyramid needs.
*/
const config: PlaywrightTestConfig = defineBrowserTestConfig({
    port: 8081,
    viewport: { width: 1280, height: 1280 },
    // The export specs used to be Chromium-only because they waited on Playwright's `download`
    // event, which Firefox drops. They now read the bytes the app handed the browser
    // (`captureDownloads`), so both engines can prove the produced files.
    crossEngineSpecs: ['**/visual.spec.ts', '**/downloads.spec.ts'],
});
export default config;
