import { defineConfig } from 'vitest/config';

/**
 * Config-contract tier: asserts the shared factory is the whole ruleset a member lints with (pure
 * file reading plus ESLint's config resolver, `node` environment).
 *
 * Deliberately self-contained rather than importing `@repo/test-config`: that package dev-depends on
 * this one, so the reverse dependency would close a workspace task cycle and `pnpm -r typecheck` /
 * `lint` refuse to run. The knobs below mirror its unit tier so this one behaves the same.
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
