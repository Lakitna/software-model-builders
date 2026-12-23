import type { ViteUserConfig } from 'vitest/config';

import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Unit tier for the board harness member's own specs, run against `src/`. The global setup builds
 * the compiled CLI once per invocation before any spec runs. The eight non-rebuild spec files run
 * in parallel; `board-script.test.ts` runs in its own serial invocation, so its `pnpm board` launch
 * cases, which rebuild `harness/dist/cli.js` through the root `board` script, never overlap another
 * spec's spawn.
 */
const base = defineUnitTestConfig({ setupFiles: [] });

const config: ViteUserConfig = Object.assign(base, {
    test: Object.assign(base.test ?? {}, {
        globalSetup: ['./tests/global-setup.ts'],
    }),
});

export default config;
