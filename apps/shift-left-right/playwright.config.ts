import { defineBrowserTestConfig } from '@repo/test-config';

/**
GUI tier. Shared plumbing lives in `@repo/build-config`; this file adds only what is this app's: its
port. The viewport stays the engine default — the graph is wide, not tall.
*/
export default defineBrowserTestConfig({ port: 8082 });
