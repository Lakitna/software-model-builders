import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Contract tier: `defineBuilder` is a pass-through, and its only promise is that it does not
 * change the object it is given (the types carry the real weight). The JSON guards are pinned here
 * too — every app's parser depends on their exact boundaries.
 */
export default defineUnitTestConfig({ setupFiles: [] });
