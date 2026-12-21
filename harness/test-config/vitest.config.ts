import { defineConfig } from 'vitest/config';

/**
 * Config-contract tier: the unit and component factories are read as data, so the assertions are
 * pure reads in the `node` environment.
 *
 * Kept self-contained rather than importing `@repo/harness-test-config`: this package owns the
 * factories, and a config that imported its own entry would ask the loader to evaluate the module
 * it is testing. The knobs mirror `defineUnitTestConfig` so the tier behaves the same.
 */
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/unit/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
        reporters: ['default'],
        sequence: { shuffle: { files: true, tests: true } },
    },
});
