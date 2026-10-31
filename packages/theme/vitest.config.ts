import { defineConfig } from 'vitest/config';

/**
 * Contract tests for theme boot and toggle (REQ-pkg-theme-01, REQ-pkg-theme-02). The three globals
 * the module reads — `document`, `localStorage` and `matchMedia` — are stubbed per test, so the whole
 * thing runs in the `node` tier without a browser.
 */
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/unit/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
        reporters: ['default'],
        // Randomise file *and* test order: a test that only passes because another ran first is
        // coupled, not isolated. Set `sequence.seed` to reproduce a run.
        sequence: { shuffle: { files: true, tests: true } },
    },
});
