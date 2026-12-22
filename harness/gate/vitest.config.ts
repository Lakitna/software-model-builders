import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Unit tier for the gate member's own specs, run against `src/`.
 */
export default defineUnitTestConfig({ setupFiles: [] });
