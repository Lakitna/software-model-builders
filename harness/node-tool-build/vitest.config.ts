import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Factory-contract tier: asserts the returned tsdown config shape and the shared output constant
 * (pure value reads, `node` environment).
 */
export default defineUnitTestConfig({ setupFiles: [] });
