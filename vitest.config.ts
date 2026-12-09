import { defineConfig } from 'vitest/config';

/**
Workspace conformance: `tests/workspace` owns cross-member and root facts — the shape that must not
drift across the tree. A member's own fact belongs in that member's tier; the placement rule is
`agent_memory/tests.md`. Separate from every package's component tier because the root is not a
workspace package — `pnpm -r test` would never reach this suite, so it runs from `verify:workspace`
inside `pnpm verify`.
*/
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/workspace/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
    },
});
