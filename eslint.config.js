import { strictConfig } from '@repo/eslint-config';

/**
 * Root workspace config. Phase 1: it exists so editors resolve files at the repo root through the
 * same strict factory the apps use. Site-wide boundary rules (app→app bans etc.) land here in
 * Phase 4 (PLAN.md §6.8), not before.
 *
 * `apps/**` and `packages/**` carry their own thin wrapper configs; ignoring them here keeps a
 * root `eslint .` (when one is ever wired up) from double-linting files their configs own.
 */
export default strictConfig({
    rootDir: import.meta.dirname,
    ignores: ['.baseline/**', 'apps/**', 'packages/**'],
});
