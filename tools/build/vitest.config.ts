import { defineUnitTestConfig } from '@repo/test-config';

/**
 * The build tool's own unit specs: the `serve` argument branch a gate run never reaches.
 */
export default defineUnitTestConfig({ setupFiles: [] });
