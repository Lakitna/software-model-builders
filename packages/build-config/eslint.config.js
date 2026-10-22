import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory (D12): ignores + defaults only, no rule bent.
 */
export default strictConfig({ rootDir: import.meta.dirname });
