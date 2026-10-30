import { defineConfig } from 'vitest/config';

/**
 * Package contract tier: the deterministic noise core and the measured-width text
 * helpers (with a canvas-less stub so wrap assertions are exact). DOM-heavy primitives
 * (svgEl/serializeSvg/patternElement) are exercised by the apps' render unit tests and visual
 * e2e baselines instead.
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
