import { defineConfig } from 'vitest/config';

/**
 * Package contract tier: the deterministic noise core and the measured-width text helpers (with a
 * canvas-less stub so wrap assertions are exact).
 *
 * The DOM primitives — `svgElement`, `serializeSvg`'s cross-realm narrowing, `fillDefsElement`'s
 * one-def-per-kind rule, and the frame/sparkle geometry arriving from the caller — are **not** pinned
 * here: they need a document, and this tier deliberately has none. They are pinned in the package's
 * own browser tier instead (`pnpm --filter @repo/svg test:e2e`, REQ-pkg-svg-05).
 */
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/unit/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
        reporters: ['default'],
        setupFiles: ['./tests/unit/setup.ts'],
        // Randomise file *and* test order on every run. Set `sequence.seed` to reproduce one.
        sequence: { shuffle: { files: true, tests: true } },
    },
});
