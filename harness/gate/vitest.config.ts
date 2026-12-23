import type { ViteUserConfig } from 'vitest/config';

import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Unit tier for the gate member's own specs, run against `src/`. The concurrent cases in
 * `gate-tree.test.ts` each set up a throwaway repository, and their contention can push one case
 * past Vitest's 5000 ms default timeout, so the timeout is raised for this member only.
 */
const base = defineUnitTestConfig({ setupFiles: [] });

const config: ViteUserConfig = Object.assign(base, {
    test: Object.assign(base.test ?? {}, {
        testTimeout: 20_000,
    }),
});

export default config;
