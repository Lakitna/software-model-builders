import { defineConfig } from 'vitest/config';

/**
Workspace conformance: `tests/workspace` owns the product-shape checks and
`harness/conformance/tests` owns the harness-convention checks — the facts that must not drift
across the tree. A member's own fact belongs in that member's tier; the placement rule is
`agent_memory/tests.md`. Separate from every package's component tier because the root is not a
workspace package — `pnpm -r test` would never reach these suites, so they run from
`verify:workspace` inside `pnpm verify`.
*/
export default defineConfig({
    test: {
        environment: 'node',
        include: ['tests/workspace/**/*.test.ts', 'harness/conformance/tests/**/*.test.ts'],
        globals: false,
        restoreMocks: true,
    },
});
