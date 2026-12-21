import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Package contract tier: the shared shell's placeholder/`values` contract (pure file reading, `node`
 * environment).
 */
export default defineUnitTestConfig({ setupFiles: [] });
