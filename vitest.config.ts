import { defineConfig } from 'vitest/config';

/**
The workspace conformance gates: they read the app tree and assert the shape that must not drift.
Separate from every package's component tier because the root is not a workspace package — `pnpm -r
test` would never reach this suite, so it runs from `verify:workspace` inside `pnpm verify`.
*/
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/workspace/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
    },
});
