import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Package contract tier: registry fallback semantics, contrast maths and the
 * parameterized validator — pure logic in the `node` environment. These tests cite the app REQs
 * they back (REQ-03 style registry, REQ-11 contrast claims); user-facing requirements stay in the
 * apps' suites.
 */
export default defineUnitTestConfig({ setupFiles: [] });
