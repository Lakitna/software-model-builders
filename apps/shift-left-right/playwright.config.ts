import type { PlaywrightTestConfig } from '@playwright/test';
import { defineBrowserTestConfig } from '@repo/app-test-config';

/**
GUI tier. Shared plumbing (engines, baseline layout, the 1x raster pin, context reuse, the
build-then-serve web server) lives in `@repo/app-test-config`; this file adds only what is this app's:
its port. The viewport stays the engine default - the graph is wide, not tall.
*/
const config: PlaywrightTestConfig = defineBrowserTestConfig({
    port: 8082,
    // The export spec reads the bytes the app handed the browser (`captureDownloads`), so it never
    // waits on Playwright's `download` event — the one Firefox drops often enough to red a run.
    // The engine is therefore a legitimate second subject, the same reason `test-pyramid` lists its
    // downloads spec.
    crossEngineSpecs: ['**/visual.spec.ts', '**/export.spec.ts'],
});
export default config;
