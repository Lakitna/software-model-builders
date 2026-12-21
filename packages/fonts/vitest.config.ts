import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Package contract tier: the font manifest against the files on disk — pure logic,
 * `node` environment, no DOM. The style↔manifest half of the old pyramid suite stays in the app
 * (it needs the app's style registry); this file cites the app `REQ-10` it backs.
 */
export default defineUnitTestConfig({ setupFiles: [] });
