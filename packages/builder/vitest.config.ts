import { defineConfig } from 'vitest/config';

/**
 * Contract tier: `defineBuilder` is a pass-through, and its only promise is that it does not
 * change the object it is given (the types carry the real weight).
 */
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
        reporters: ['default'],
        sequence: { shuffle: { files: true, tests: true } },
    },
});
