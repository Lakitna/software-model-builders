import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Config-contract tier: the app GUI factory's projects are read as data, so the assertions are pure
 * file/tree reads in the `node` environment.
 */
export default defineUnitTestConfig({ setupFiles: [] });
