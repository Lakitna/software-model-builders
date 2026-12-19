import type { ViteUserConfig } from 'vitest/config';

import { defineUnitTestConfig } from '@repo/test-config';

/**
 * Unit tier for the board tool's own specs, run against `src/`. The global setup builds the compiled
 * CLI once before any spec runs. Spec files run serially (`fileParallelism: false`), so
 * `board-script.test.ts`'s `pnpm board` launch cases, which rebuild `tools/dist/cli.js` through the
 * root `board` script, never write the entry while another spec spawns it.
 */
const base = defineUnitTestConfig({ setupFiles: [] });

const config: ViteUserConfig = Object.assign(base, {
    test: Object.assign(base.test ?? {}, {
        fileParallelism: false,
        globalSetup: ['./tests/global-setup.ts'],
    }),
});

export default config;
