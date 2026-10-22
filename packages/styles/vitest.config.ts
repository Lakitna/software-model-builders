import { defineConfig } from 'vitest/config';

/**
 * Package contract tier (PLAN.md §6.9): registry fallback semantics, contrast maths and the
 * parameterized validator — pure logic in the `node` environment. These tests cite the app REQs
 * they back (REQ-03 style registry, REQ-11 contrast claims); user-facing requirements stay in the
 * apps' suites.
 */
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
        reporters: ['default'],
        // Randomise file *and* test order on every run. Set `sequence.seed` to reproduce one.
        sequence: { shuffle: { files: true, tests: true } },
    },
});
