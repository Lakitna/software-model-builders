import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory (D12). `tsconfigNode: true` type-checks this package's
 * `vitest.config.ts` through `tsconfig.node.json`.
 */
export default strictConfig({ rootDir: import.meta.dirname, tsconfigNode: true });
