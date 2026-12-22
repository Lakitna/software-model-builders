/**
 * RISK-tool-e2e-support-13 — the shared shell check keeps asserting.
 *
 * `assertShellFrame` is the only structural guard every builder's shell spec shares: it reads the
 * computed frame rather than pixels, so it is what catches a bare browser widget around a correct
 * canvas. If it returns before its assertions, every builder's `shell.spec.ts` stays green while a
 * shared-chrome regression ships. A bare `about:blank` page violates the frame (non-zero
 * body margin, no `.app-header`), so the helper must reject it — and that rejection is the proof
 * its assertions still run. This needs a page but no app, so it lives in the package's page-only
 * suite and boots nothing.
 */
import { expect, test } from '@playwright/test';

import { assertShellFrame } from '@repo/e2e-support';

test.describe('RISK-tool-e2e-support-13 the shared shell frame check asserts', () => {
    test('a bare about:blank page is rejected as not conforming', async ({ page }) => {
        await expect(assertShellFrame(page)).rejects.toThrow(/body has no reset/u);
    });
});
