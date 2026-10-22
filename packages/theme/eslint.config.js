import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory (D12): browser code, no root `*.config.ts` of its own.
 */
export default strictConfig({ rootDir: import.meta.dirname });
