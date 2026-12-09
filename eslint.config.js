import { strictConfig } from '@repo/eslint-config';

/**
 * Root workspace config. It lints the repo root's config files through the same strict factory the
 * apps use. Boundary rules live in `.dependency-cruiser.mjs`.
 *
 * `apps/**`, `packages/**` and `tools/**` carry their own thin wrapper configs; ignoring them here
 * keeps the root pass from double-linting files their configs own. `tmp/**` is gitignored probe
 * scratch, outside `treeFingerprint()` and the gate, so a live partner probe must not redden
 * `lint:root`.
 */
export default [
    ...strictConfig({
        rootDir: import.meta.dirname,
        ignores: [
            'apps/**',
            'packages/**',
            'tools/**',
            'tmp/**',
            '.github/**',
        ],
    }),
];
