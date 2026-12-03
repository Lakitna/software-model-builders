import { strictConfig } from '@repo/eslint-config';

/**
 * This package lints itself with its own factory - the dogfood case. `tsconfigNode: true` puts the
 * root `vitest.config.ts` in `./tsconfig.node.json`, so the factory's typed block applies to it.
 */
export default strictConfig({
    rootDir: import.meta.dirname,
    tsconfigNode: true,
});
