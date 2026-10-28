import { defineBrowserTestConfig } from '@repo/test-config';

/**
GUI tier. Shared plumbing — both engines, baseline layout, the 1x raster pin, context reuse and the
build-then-serve web server — lives in `@repo/build-config`; this file adds only what is this app's:
its port and the square viewport its tall pyramid needs.
*/
export default defineBrowserTestConfig({
    port: 8081,
    viewport: { width: 1280, height: 1280 },
});
