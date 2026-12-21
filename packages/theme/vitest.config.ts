import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Contract tests for theme boot and toggle (REQ-pkg-theme-01, REQ-pkg-theme-02). The three globals
 * the module reads — `document`, `localStorage` and `matchMedia` — are stubbed per test, so the whole
 * thing runs in the `node` tier without a browser.
 */
export default defineUnitTestConfig({ setupFiles: [] });
