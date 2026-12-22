import type { PlaywrightTestConfig } from '@playwright/test';
import { defineBrowserTestConfig } from '@repo/app-test-config';

/**
 * GUI tier: the built app served by the shared zero-dependency server on this app's own port.
 * Both engines run, baselines stay per-browser, the raster is pinned at 1x and the web server is
 * build-then-serve — all of it from the shared factory. This file only adds what is this app's:
 * its port, and a viewport only if it needs something other than the engine default.
 */
const config: PlaywrightTestConfig = defineBrowserTestConfig({ port: 8100 });
export default config;
