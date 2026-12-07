import { defineUnitTestConfig } from '@repo/test-config';

/**
 * Unit tier for the gate tool's own specs, run against `src/`.
 */
export default defineUnitTestConfig({ setupFiles: [] });
