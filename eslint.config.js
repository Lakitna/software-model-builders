import { strictConfig } from '@repo/eslint-config';

/**
 * Root workspace config. It lints the repo-root scripts (`scripts/*.mjs`, wired into the root
 * `lint` script) through the same strict factory the apps use. Boundary rules live in
 * `.dependency-cruiser.mjs`.
 *
 * `apps/**` and `packages/**` carry their own thin wrapper configs; ignoring them here keeps the
 * root pass from double-linting files their configs own.
 */
export default strictConfig({
    rootDir: import.meta.dirname,
    ignores: ['.baseline/**', 'apps/**', 'packages/**'],
});
