import { defineUnitTestConfig } from '@repo/harness-test-config';

/**
 * Package contract tier: the pure chrome utilities — filename normalisation,
 * snapshot history semantics, settings validation helpers. DOM-bound helpers (flashButton,
 * closeOnBackdrop, the dialogs) are covered by the apps' Playwright suites, not duplicated here.
 */
export default defineUnitTestConfig({ setupFiles: [] });
