import { strictConfig } from '@repo/eslint-config';

/**
 * Thin wrapper over the workspace factory.
 */
export default strictConfig({ rootDir: import.meta.dirname });
