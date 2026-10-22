import { defineConfig } from 'vitest/config';

/**
 * Package contract tier (PLAN.md §6.9): the font manifest against the files on disk — pure logic,
 * `node` environment, no DOM. The style↔manifest half of the old pyramid suite stays in the app
 * (it needs the app's style registry); this file cites the app `REQ-10` it backs.
 */
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
        reporters: ['default'],
        // Randomise file *and* test order: a test that only passes because another ran first is
        // coupled, not isolated. Set `sequence.seed` to reproduce a run.
        sequence: { shuffle: { files: true, tests: true } },
    },
});
