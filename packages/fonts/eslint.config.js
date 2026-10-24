import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory.
 * `vitest.config.ts` through `tsconfig.node.json`.
 */
export default strictConfig({ rootDir: import.meta.dirname, tsconfigNode: true });
