import { defineConfig } from 'vitest/config';

/**
 * Preset-contract tier: asserts the portable `base.json`, `browser-app.json` and `node-tooling.json`
 * presets and their inherited values (pure file reading, `node` environment, no canvas stub needed).
 *
 * Deliberately self-contained rather than importing `@repo/test-config`. Both `@repo/test-config`
 * and `@repo/harness-oxlint-config` dev-depend on this package (they extend its tsconfig presets),
 * so the reverse dev-dependency would close a workspace task cycle and `pnpm -r typecheck` refuse
 * to run. The knobs below mirror `defineUnitTestConfig` so the tier still behaves the same.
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
