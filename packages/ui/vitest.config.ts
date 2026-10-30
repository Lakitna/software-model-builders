import { defineConfig } from 'vitest/config';

/**
 * Package contract tier: the pure chrome utilities — filename normalisation,
 * snapshot history semantics, settings validation helpers. DOM-bound helpers (flashButton,
 * closeOnBackdrop, the dialogs) are covered by the apps' Playwright suites, not duplicated here.
 */
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/unit/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
        reporters: ['default'],
        // Randomise file *and* test order on every run. Set `sequence.seed` to reproduce one.
        sequence: { shuffle: { files: true, tests: true } },
    },
});
