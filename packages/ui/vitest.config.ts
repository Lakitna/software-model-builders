import { defineConfig } from 'vitest/config';

/**
 * Package contract tier (PLAN.md §6.9): the pure chrome utilities — filename normalisation,
 * snapshot history semantics, settings validation helpers. DOM-bound helpers (flashButton,
 * closeOnBackdrop, the dialogs) are covered by the apps' Playwright suites, not duplicated here.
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
