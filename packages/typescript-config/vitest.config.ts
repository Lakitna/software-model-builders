import { defineConfig } from 'vitest/config';

/**
 * Config-contract tier: asserts the builder apps consume the shared presets (pure file reading,
 * `node` environment, no canvas stub needed).
 *
 * Deliberately self-contained rather than importing `@repo/test-config`. Both `@repo/test-config`
 * and `@repo/eslint-config` dev-depend on this package (they extend its tsconfig presets), so the
 * reverse dev-dependency would close a workspace task cycle and `pnpm -r typecheck`/`lint` refuse to
 * run. The knobs below mirror `defineUnitTestConfig` so the tier still behaves the same.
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
