import { defineConfig } from 'vitest/config';

/**
 * Config-contract tier: asserts the portable factory is the whole base ruleset (pure file reading,
 * `node` environment).
 *
 * Deliberately self-contained rather than importing `@repo/test-config`: the ticket requires this
 * portable config package to stay free of a `@repo/test-config` dependency (the same self-contained
 * pattern as `packages/eslint-config`), so the knobs mirror the legacy unit tier by hand.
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
