import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory.
 * `vitest.config.ts` and the two Node programs under `scripts/` (the generator and its tsdown
 * config) type-check through `tsconfig.node.json`; `scripts/dist/` is the generator's build output,
 * not source.
 */
export default strictConfig({
    rootDir: import.meta.dirname,
    tsconfigNode: true,
    ignores: ['scripts/dist/**'],
});
