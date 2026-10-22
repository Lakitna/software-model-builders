import { defineConfig } from 'vitest/config';

/**
 * Component tier. Targets the module contracts that do not need a live browser:
 * the model, URL encoding, the style registry and its contrast maths, the geometry and
 * fill resolution in `render.ts`, and the font manifest against the files on disk.
 *
 * `src/render.ts` asks for a 2D canvas context at module load (text measurement). The
 * `node` environment has no canvas, so `tests/unit/setup.ts` installs a stub whose
 * `getContext` returns `null` — which `textWidth()` already handles by falling back to
 * `length * 8`. That keeps every geometry test deterministic without a DOM implementation.
 *
 * `globals: false` keeps each spec importing explicitly from 'vitest', matching the repo's
 * `"types": []` philosophy for `src/`.
 */
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/unit/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
        reporters: ['default'],
        setupFiles: ['tests/unit/setup.ts'],
        // Shuffle file *and* test order on every run: a test that only passes because another
        // one ran first is coupled, not isolated. Set `sequence.seed` to reproduce a run.
        sequence: { shuffle: { files: true, tests: true } },
    },
});
