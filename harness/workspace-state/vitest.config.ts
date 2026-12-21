import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Package unit tier: the git/working-tree primitives, exercised against a throwaway repository
 * under the OS temp directory.
 */
export default defineUnitTestConfig({ setupFiles: [] });
