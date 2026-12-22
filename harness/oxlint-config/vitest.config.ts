import { defineConfig } from 'vitest/config';

/**
 * Config-contract tier: asserts the portable factory is the whole base ruleset (pure file reading,
 * `node` environment).
 *
 * Deliberately self-contained rather than importing `@repo/harness-test-config`: this portable config
 * package stays free of a `@repo/harness-test-config` dependency, so the knobs mirror the unit tier by hand.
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
