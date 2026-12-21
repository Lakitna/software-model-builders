import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
Component tier: pure logic only, in the plain `node` environment. The shared factory owns the
environment, the include pattern, the shuffle rule and the setup file; see `@repo/harness-test-config`.
*/
export default defineUnitTestConfig();
