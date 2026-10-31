import { defineBrowserTestConfig } from '@repo/test-config';

/**
GUI tier. Shared plumbing (engines, baseline layout, the 1x raster pin, context reuse, the
build-then-serve web server) lives in `@repo/test-config`; this file adds only what is this app's:
its port. The viewport stays the engine default — the graph is wide, not tall.
*/
export default defineBrowserTestConfig({ port: 8082 });
