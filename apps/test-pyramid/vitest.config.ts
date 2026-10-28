import { defineUnitTestConfig } from '@repo/test-config';

/**
Component tier: pure logic only, in the plain `node` environment. The shared factory owns the
environment, the include pattern, the shuffle rule and the canvas stub; see `@repo/build-config`.
*/
export default defineUnitTestConfig();
