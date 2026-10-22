import { strictConfig } from '@repo/eslint-config';

/**
 * Root workspace config. It lints the repo-root scripts (`scripts/*.mjs`, wired into the root
 * `lint` script in Phase 3) through the same strict factory the apps use. Site-wide boundary
 * rules (app→app bans etc.) land here in Phase 4 (PLAN.md §6.8), not before.
 *
 * `apps/**` and `packages/**` carry their own thin wrapper configs; ignoring them here keeps the
 * root pass from double-linting files their configs own.
 */
export default strictConfig({
    rootDir: import.meta.dirname,
    ignores: ['.baseline/**', 'apps/**', 'packages/**'],
});
